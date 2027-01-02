import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  User,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_DEMO_EXAM,
  DEFAULT_EXAM_CATEGORIES,
} from '../data/examDefaults';
import {
  AcademicClass,
  CourseNoticeItem,
  ExamCategory,
  ExamItem,
  ExamSubmission,
  PaymentMethod,
  PaymentRequest,
  PaymentTargetType,
  ProtectedCourseAsset,
  ProtectedNoteAsset,
  ProgramId,
  RecordedClassItem,
  TuitionWaiverDiscount,
  TuitionWaiverRequest,
  UserEntitlement,
  UserProfile,
} from '../data/siteData';
import { auth, db, formatFirestoreError, OperationType } from './firebase';
import {
  exportRowsToCsv,
  fetchSiteConfigFromFirestore,
  isSafeHttpUrl,
  isSafePdfDataUrl,
  normalizePhone,
  updateSiteConfigInFirestore,
  verifyRegistrationFromFirestore,
} from './firebaseService';

export const ADMIN_EMAIL = 'nazmulhuda.physics@gmail.com';
const SESSION_STORAGE_KEY = 'ssp_active_session_id';

export const PLATFORM_COLLECTIONS = {
  users: 'users',
  regUserIndex: 'regUserIndex',
  payments: 'payments',
  txIndex: 'txIndex',
  entitlements: 'entitlements',
  protectedNotes: 'protectedNotes',
  examCategories: 'examCategories',
  exams: 'exams',
  examSubmissions: 'examSubmissions',
  examAttemptIndex: 'examAttemptIndex',
  protectedCourses: 'protectedCourses',
  courseNotices: 'courseNotices',
  tuitionWaiverRequests: 'tuitionWaiverRequests',
} as const;

export function isAdminUser(user: User | null): boolean {
  return Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
}

export function getLocalSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(SESSION_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setLocalSessionId(sessionId: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (sessionId) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage restrictions
  }
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Browser Device';
  const ua = navigator.userAgent;
  const device = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Mac/i.test(ua)
    ? 'Mac'
    : 'Device';
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : /Safari/i.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${device} · ${browser}`;
}

export function makeEntitlementId(
  uid: string,
  targetType: PaymentTargetType,
  targetId: string
): string {
  return `${uid}__${targetType}__${targetId}`;
}

export function normalizeTxId(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

function formatNowDisplay(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/* ==================== USER ACCOUNT, EMAIL VERIFICATION & SINGLE-DEVICE LOGIN ==================== */

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, PLATFORM_COLLECTIONS.users, uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch {
    return null;
  }
}

export async function registerStudentAccount(params: {
  regNo: string;
  studentName?: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ user: User; profile: UserProfile }> {
  const cleanedRegNo = params.regNo.trim().toUpperCase();
  const cleanedEmail = params.email.trim().toLowerCase();
  const cleanedName = (params.studentName || '').trim();

  if (!cleanedRegNo) {
    throw new Error('অ্যাকাউন্ট খুলতে অবশ্যই আপনার রেজিস্ট্রেশন নম্বর (যেমন: REG-2034567) দিতে হবে।');
  }
  if (!cleanedEmail || !cleanedEmail.includes('@')) {
    throw new Error('সঠিক ইমেইল ঠিকানা লিখুন।');
  }
  if (params.password.length < 6) {
    throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  // 1. Verify Registration Number exists in Firestore
  const regCheck = await verifyRegistrationFromFirestore(cleanedRegNo);
  if (!regCheck.found || !regCheck.registration) {
    throw new Error(
      `রেজিস্ট্রেশন নম্বর "${cleanedRegNo}" পাওয়া যায়নি। আগে হোম পেজ থেকে Register Now করে রেজিস্ট্রেশন সম্পন্ন করুন।`
    );
  }

  // 2. Create Firebase Auth user
  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, cleanedEmail, params.password);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('email-already-in-use')) {
      throw new Error('এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে Login করুন।');
    }
    if (msg.includes('weak-password')) {
      throw new Error('আরও শক্তিশালী পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)।');
    }
    throw new Error(msg);
  }

  const user = cred.user;
  const sessionId = generateSessionId();

  // Check if this student already has a Confirmed Admission Roll
  let admissionRoll = '';
  if (regCheck.existingAdmission?.status === 'Confirmed') {
    admissionRoll = regCheck.existingAdmission.rollNo;
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: cleanedEmail,
    studentName: cleanedName || regCheck.registration.studentName,
    regNo: cleanedRegNo,
    phone: normalizePhone(params.phone || regCheck.registration.phone || ''),
    admissionRoll,
    activeSessionId: sessionId,
    activeDeviceInfo: getDeviceLabel(),
    activeAtMs: Date.now(),
    createdAtMs: Date.now(),
  };

  // Store session ID BEFORE transaction so onAuthStateChanged never sees a mismatch
  setLocalSessionId(sessionId);

  try {
    await runTransaction(db, async (tx) => {
      const regIndexRef = doc(db, PLATFORM_COLLECTIONS.regUserIndex, cleanedRegNo);
      const regIndexSnap = await tx.get(regIndexRef);
      if (regIndexSnap.exists() && regIndexSnap.data().uid !== user.uid) {
        throw new Error(
          `এই রেজিস্ট্রেশন নম্বর (${cleanedRegNo}) দিয়ে ইতিমধ্যেই একটি শিক্ষার্থী অ্যাকাউন্ট তৈরি করা হয়েছে।`
        );
      }
      tx.set(regIndexRef, {
        uid: user.uid,
        regNo: cleanedRegNo,
        createdAtMs: Date.now(),
      });
      tx.set(doc(db, PLATFORM_COLLECTIONS.users, user.uid), profile);
    });
  } catch (err) {
    setLocalSessionId('');
    // Cleanup freshly created auth user if regNo was already claimed
    try {
      await user.delete();
    } catch {
      await signOut(auth).catch(() => {});
    }
    throw err instanceof Error
      ? err
      : new Error('প্রোফাইল তৈরি করা যায়নি। আবার চেষ্টা করুন।');
  }

  try {
    await sendEmailVerification(user);
  } catch {
    // Non-fatal: user can press Resend Verification Email inside User Panel
  }

  return { user, profile };
}

export async function loginStudentSingleDevice(params: {
  email: string;
  password: string;
}): Promise<{ user: User; profile: UserProfile | null; deviceBlocked?: boolean }> {
  const cleanedEmail = params.email.trim().toLowerCase();
  if (!cleanedEmail || !params.password) {
    throw new Error('ইমেইল এবং পাসওয়ার্ড লিখুন।');
  }

  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, cleanedEmail, params.password);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
      throw new Error('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।');
    }
    if (msg.includes('user-not-found')) {
      throw new Error('এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে Sign Up করুন।');
    }
    if (msg.includes('too-many-requests')) {
      throw new Error('অতিরিক্ত ভুল চেষ্টার কারণে সাময়িকভাবে লগইন বন্ধ আছে। কিছুক্ষণ পর চেষ্টা করুন।');
    }
    throw new Error('লগইন করা যায়নি। ইন্টারনেট সংযোগ ও তথ্য যাচাই করুন।');
  }

  const user = cred.user;
  const userDocRef = doc(db, PLATFORM_COLLECTIONS.users, user.uid);
  const snap = await getDoc(userDocRef);

  if (!snap.exists()) {
    // Admin account or account without student profile
    const newSession = generateSessionId();
    setLocalSessionId(newSession);
    return { user, profile: null };
  }

  const profile = snap.data() as UserProfile;
  if (profile.blocked) {
    await signOut(auth).catch(() => {});
    throw new Error('আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক ব্লক করা হয়েছে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।');
  }
  const localSess = getLocalSessionId();

  // Single Active Session with Auto-Logout on older devices:
  // Always issue a fresh sessionId so signing in here automatically kicks out any previous device via onSnapshot.
  const nextSession = generateSessionId();

  const updatedFields = {
    activeSessionId: nextSession,
    activeDeviceInfo: getDeviceLabel(),
    activeAtMs: Date.now(),
  };

  // Set sessionStorage BEFORE updating Firestore so onAuthStateChanged / onSnapshot match immediately
  setLocalSessionId(nextSession);

  try {
    await updateDoc(userDocRef, updatedFields);
  } catch (err) {
    setLocalSessionId(localSess || '');
    throw err;
  }

  return {
    user,
    profile: { ...profile, ...updatedFields },
  };
}

export async function logoutStudentReleaseDevice(uid?: string): Promise<void> {
  try {
    if (uid) {
      const userRef = doc(db, PLATFORM_COLLECTIONS.users, uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await updateDoc(userRef, {
          activeSessionId: '',
          activeDeviceInfo: '',
          activeAtMs: Date.now(),
        });
      }
    }
  } catch {
    // Proceed with sign-out even if network hiccups
  } finally {
    setLocalSessionId('');
    await signOut(auth);
  }
}

export async function sendStudentPasswordResetEmail(email: string): Promise<void> {
  const cleanedEmail = email.trim().toLowerCase();
  if (!cleanedEmail || !cleanedEmail.includes('@')) {
    throw new Error('পাসওয়ার্ড রিসেট করতে সঠিক ইমেইল ঠিকানা লিখুন।');
  }
  try {
    await sendPasswordResetEmail(auth, cleanedEmail);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('user-not-found')) {
      throw new Error('এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।');
    }
    if (msg.includes('invalid-email')) {
      throw new Error('ইমেইল ঠিকানাটি সঠিক নয়।');
    }
    if (msg.includes('too-many-requests')) {
      throw new Error('অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
    }
    throw new Error('পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি। আবার চেষ্টা করুন।');
  }
}

export async function resendStudentVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('প্রথমে লগইন করুন।');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function refreshEmailVerificationStatus(): Promise<boolean> {
  if (!auth.currentUser) return false;
  await reload(auth.currentUser);
  await auth.currentUser.getIdToken(true);
  return auth.currentUser.emailVerified;
}

export async function verifySessionMatchesDevice(user: User): Promise<{
  valid: boolean;
  profile: UserProfile | null;
}> {
  if (isAdminUser(user)) {
    return { valid: true, profile: await fetchUserProfile(user.uid) };
  }
  const profile = await fetchUserProfile(user.uid);
  if (!profile) return { valid: true, profile: null };
  if (profile.blocked) {
    await signOut(auth).catch(() => {});
    return { valid: false, profile };
  }
  const localSess = getLocalSessionId();
  if (!profile.activeSessionId || profile.activeSessionId !== localSess) {
    return { valid: false, profile };
  }
  return { valid: true, profile };
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.users),
      orderBy('createdAtMs', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.LIST, PLATFORM_COLLECTIONS.users)
    );
  }
}

export async function adminResetUserDeviceLock(uid: string): Promise<void> {
  try {
    await updateDoc(doc(db, PLATFORM_COLLECTIONS.users, uid), {
      activeSessionId: '',
      activeDeviceInfo: '',
      activeAtMs: Date.now(),
    });
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLATFORM_COLLECTIONS.users}/${uid}`
      )
    );
  }
}

export async function adminSetUserBlocked(uid: string, blocked: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, PLATFORM_COLLECTIONS.users, uid), {
      blocked,
      ...(blocked ? { activeSessionId: '', activeDeviceInfo: '' } : {}),
      activeAtMs: Date.now(),
    });
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLATFORM_COLLECTIONS.users}/${uid}`
      )
    );
  }
}

export async function adminDeleteUserAccount(user: UserProfile): Promise<void> {
  try {
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.users, user.uid));
    if (user.regNo) {
      await deleteDoc(doc(db, PLATFORM_COLLECTIONS.regUserIndex, user.regNo.trim().toUpperCase())).catch(() => {});
    }
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${PLATFORM_COLLECTIONS.users}/${user.uid}`
      )
    );
  }
}

export async function adminClearAllUserAccounts(users: UserProfile[]): Promise<void> {
  for (const u of users) {
    await adminDeleteUserAccount(u);
  }
}

/* ==================== MANUAL PAYMENTS, DUPLICATE TxID CHECK & ENTITLEMENTS ==================== */

export async function submitManualPayment(params: {
  user: User;
  profile: UserProfile;
  targetType: PaymentTargetType;
  targetId: string;
  targetTitle: string;
  studentClass?: AcademicClass;
  subject?: string;
  amount: number;
  method: PaymentMethod;
  senderPhone: string;
  txId: string;
}): Promise<PaymentRequest> {
  if (!params.user.emailVerified) {
    throw new Error('পেমেন্ট সাবমিট করার আগে ইমেইল ভেরিফিকেশন সম্পন্ন করুন।');
  }
  const cleanPhone = normalizePhone(params.senderPhone);
  const cleanTxId = normalizeTxId(params.txId);

  if (cleanPhone.length < 8) {
    throw new Error('সঠিক প্রেরক মোবাইল নম্বর (Sender Phone) লিখুন।');
  }
  if (cleanTxId.length < 4) {
    throw new Error('সঠিক Transaction ID (TxID) লিখুন।');
  }

  const txRef = doc(db, PLATFORM_COLLECTIONS.txIndex, cleanTxId);
  const paymentRef = doc(collection(db, PLATFORM_COLLECTIONS.payments));
  const nowMs = Date.now();
  const payload: PaymentRequest = {
    id: paymentRef.id,
    userId: params.user.uid,
    userEmail: params.user.email || params.profile.email,
    studentName: params.profile.studentName,
    regNo: params.profile.regNo,
    targetType: params.targetType,
    targetId: params.targetId,
    targetTitle: params.targetTitle,
    studentClass: params.studentClass || 'All',
    subject: params.subject || '',
    amount: Math.max(0, Number(params.amount || 0)),
    method: params.method,
    senderPhone: cleanPhone,
    txId: cleanTxId,
    status: 'pending',
    submittedAt: formatNowDisplay(),
    createdAtMs: nowMs,
  };

  try {
    await runTransaction(db, async (tx) => {
      const existingTx = await tx.get(txRef);
      if (existingTx.exists()) {
        throw new Error(
          `এই Transaction ID (${cleanTxId}) ইতিমধ্যেই ব্যবহার করা হয়েছে। একই TxID একাধিকবার সাবমিট করা যাবে না।`
        );
      }
      tx.set(txRef, {
        txId: cleanTxId,
        userId: params.user.uid,
        paymentId: paymentRef.id,
        createdAtMs: nowMs,
      });
      tx.set(paymentRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    });
    return payload;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('ইতিমধ্যেই ব্যবহার')) throw err;
    throw new Error(
      formatFirestoreError(err, OperationType.CREATE, PLATFORM_COLLECTIONS.payments)
    );
  }
}

export async function resubmitRejectedPayment(params: {
  user: User;
  existingPayment: PaymentRequest;
  method: PaymentMethod;
  senderPhone: string;
  txId: string;
}): Promise<PaymentRequest> {
  if (!params.user.emailVerified) {
    throw new Error('পেমেন্ট পুনরায় সাবমিট করার আগে ইমেইল ভেরিফিকেশন সম্পন্ন করুন।');
  }
  const cleanPhone = normalizePhone(params.senderPhone);
  const cleanTxId = normalizeTxId(params.txId);

  if (cleanPhone.length < 8) {
    throw new Error('সঠিক প্রেরক মোবাইল নম্বর (Sender Phone) লিখুন।');
  }
  if (cleanTxId.length < 4) {
    throw new Error('সঠিক Transaction ID (TxID) লিখুন।');
  }

  const oldTxId = normalizeTxId(params.existingPayment.txId);
  const paymentRef = doc(db, PLATFORM_COLLECTIONS.payments, params.existingPayment.id);
  const newTxRef = doc(db, PLATFORM_COLLECTIONS.txIndex, cleanTxId);
  const nowMs = Date.now();
  const submittedAt = formatNowDisplay();

  const updatedPayment: PaymentRequest = {
    ...params.existingPayment,
    method: params.method,
    senderPhone: cleanPhone,
    txId: cleanTxId,
    status: 'pending',
    rejectReason: '',
    submittedAt,
    createdAtMs: nowMs,
  };

  try {
    await runTransaction(db, async (tx) => {
      if (cleanTxId !== oldTxId) {
        const existingTx = await tx.get(newTxRef);
        if (
          existingTx.exists() &&
          existingTx.data()?.paymentId !== params.existingPayment.id
        ) {
          throw new Error(
            `এই Transaction ID (${cleanTxId}) ইতিমধ্যেই অন্য পেমেন্টে ব্যবহার করা হয়েছে।`
          );
        }
        tx.set(newTxRef, {
          txId: cleanTxId,
          userId: params.user.uid,
          paymentId: params.existingPayment.id,
          createdAtMs: nowMs,
        });
      }

      tx.update(paymentRef, {
        method: params.method,
        senderPhone: cleanPhone,
        txId: cleanTxId,
        status: 'pending',
        rejectReason: '',
        submittedAt,
        createdAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });
    });

    return updatedPayment;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('ইতিমধ্যেই')) throw err;
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLATFORM_COLLECTIONS.payments}/${params.existingPayment.id}`
      )
    );
  }
}

export async function fetchUserPayments(uid: string): Promise<PaymentRequest[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.payments),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as PaymentRequest), id: d.id }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function fetchUserEntitlements(uid: string): Promise<UserEntitlement[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.entitlements),
      where('userId', '==', uid),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as UserEntitlement), id: d.id }));
  } catch {
    return [];
  }
}

export async function fetchProtectedNoteAsset(
  noteId: string
): Promise<ProtectedNoteAsset | null> {
  try {
    const snap = await getDoc(doc(db, PLATFORM_COLLECTIONS.protectedNotes, noteId));
    if (!snap.exists()) return null;
    return snap.data() as ProtectedNoteAsset;
  } catch {
    return null;
  }
}

/* ==================== PROTECTED COURSE RECORDINGS & BATCH NOTICES ==================== */

export async function fetchProtectedCourseAsset(
  courseId: string
): Promise<ProtectedCourseAsset | null> {
  try {
    const snap = await getDoc(doc(db, PLATFORM_COLLECTIONS.protectedCourses, courseId));
    if (!snap.exists()) return null;
    return snap.data() as ProtectedCourseAsset;
  } catch {
    return null;
  }
}

export async function saveProtectedCourseAssetByAdmin(params: {
  courseId: string;
  recordedClasses: RecordedClassItem[];
  updatedByMentorId?: string;
}): Promise<void> {
  const ordered = params.recordedClasses
    .map((item, idx) => ({
      id: item.id || `rec_${Date.now()}_${idx}`,
      order: idx + 1,
      title: item.title.trim(),
      url: item.url.trim(),
      addedAt: item.addedAt || formatNowDisplay(),
    }))
    .filter((item) => item.title && item.url);

  try {
    await setDoc(
      doc(db, PLATFORM_COLLECTIONS.protectedCourses, params.courseId),
      {
        courseId: params.courseId,
        recordedClasses: ordered,
        ...(params.updatedByMentorId
          ? { updatedByMentorId: params.updatedByMentorId }
          : {}),
        updatedAtMs: Date.now(),
      },
      { merge: true }
    );
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.WRITE,
        `${PLATFORM_COLLECTIONS.protectedCourses}/${params.courseId}`
      )
    );
  }
}

export async function fetchCourseNotices(courseIds?: string[]): Promise<CourseNoticeItem[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.courseNotices),
      orderBy('createdAtMs', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    const all = snap.docs.map((d) => ({
      ...(d.data() as CourseNoticeItem),
      id: d.id,
    }));
    if (!courseIds) return all;
    const allowed = new Set(courseIds);
    return all
      .filter((n) => allowed.has(n.courseId))
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      });
  } catch {
    return [];
  }
}

export async function saveCourseNoticeByAdmin(
  payload: Omit<CourseNoticeItem, 'id' | 'createdAtMs'>,
  existingId?: string
): Promise<CourseNoticeItem> {
  const colRef = collection(db, PLATFORM_COLLECTIONS.courseNotices);
  const targetRef = existingId ? doc(colRef, existingId) : doc(colRef);
  const docData: CourseNoticeItem = {
    id: targetRef.id,
    courseId: payload.courseId,
    courseTitle: payload.courseTitle,
    batchName: payload.batchName,
    ...(payload.subject ? { subject: payload.subject } : {}),
    title: payload.title.trim(),
    contentBn: payload.contentBn.trim(),
    date: payload.date || formatNowDisplay(),
    pinned: Boolean(payload.pinned),
    ...(payload.createdByMentorId ? { createdByMentorId: payload.createdByMentorId } : {}),
    ...(payload.createdByMentorName ? { createdByMentorName: payload.createdByMentorName } : {}),
    ...(payload.pendingDelete !== undefined ? { pendingDelete: payload.pendingDelete } : {}),
    createdAtMs: Date.now(),
  };

  try {
    await setDoc(targetRef, docData, { merge: Boolean(existingId) });
    return docData;
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        `${PLATFORM_COLLECTIONS.courseNotices}/${targetRef.id}`
      )
    );
  }
}

export async function deleteCourseNoticeByAdmin(noticeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.courseNotices, noticeId));
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${PLATFORM_COLLECTIONS.courseNotices}/${noticeId}`
      )
    );
  }
}

export async function fetchAllPaymentsForAdmin(): Promise<PaymentRequest[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.payments),
      orderBy('createdAtMs', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as PaymentRequest), id: d.id }));
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.LIST, PLATFORM_COLLECTIONS.payments)
    );
  }
}

export async function approvePaymentByAdmin(payment: PaymentRequest): Promise<void> {
  const entitlementId = makeEntitlementId(
    payment.userId,
    payment.targetType,
    payment.targetId
  );
  const reviewedAt = formatNowDisplay();

  try {
    await runTransaction(db, async (tx) => {
      tx.update(doc(db, PLATFORM_COLLECTIONS.payments, payment.id), {
        status: 'approved',
        rejectReason: '',
        reviewedAt,
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, PLATFORM_COLLECTIONS.entitlements, entitlementId), {
        id: entitlementId,
        userId: payment.userId,
        targetType: payment.targetType,
        targetId: payment.targetId,
        targetTitle: payment.targetTitle,
        studentClass: payment.studentClass || 'All',
        subject: payment.subject || '',
        paymentId: payment.id,
        unlockedAtMs: Date.now(),
      });
    });
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLATFORM_COLLECTIONS.payments}/${payment.id}`
      )
    );
  }
}

export async function rejectPaymentByAdmin(
  paymentId: string,
  reason: string
): Promise<void> {
  try {
    await updateDoc(doc(db, PLATFORM_COLLECTIONS.payments, paymentId), {
      status: 'rejected',
      rejectReason: reason.trim() || 'TxID যাচাইয়ে মেলেনি।',
      reviewedAt: formatNowDisplay(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLATFORM_COLLECTIONS.payments}/${paymentId}`
      )
    );
  }
}

export async function deletePaymentByAdmin(payment: PaymentRequest): Promise<void> {
  try {
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.payments, payment.id));
    if (payment.txId) {
      const cleanTx = normalizeTxId(payment.txId);
      if (cleanTx) {
        const txRef = doc(db, PLATFORM_COLLECTIONS.txIndex, cleanTx);
        const txSnap = await getDoc(txRef).catch(() => null);
        if (txSnap?.exists() && txSnap.data()?.paymentId === payment.id) {
          await deleteDoc(txRef).catch(() => {});
        }
      }
    }
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${PLATFORM_COLLECTIONS.payments}/${payment.id}`
      )
    );
  }
}

export async function saveProtectedNoteAssetByAdmin(params: {
  noteId: string;
  pdfUrl?: string;
  pdfData?: string;
  pdfName?: string;
}): Promise<void> {
  if (params.pdfUrl && !isSafeHttpUrl(params.pdfUrl)) {
    throw new Error('PDF লিংকের জন্য সঠিক https:// বা http:// URL দিন।');
  }
  if (params.pdfData && !isSafePdfDataUrl(params.pdfData)) {
    throw new Error('সঠিক PDF ফাইল নির্বাচন করুন।');
  }
  await setDoc(doc(db, PLATFORM_COLLECTIONS.protectedNotes, params.noteId), {
    noteId: params.noteId,
    pdfUrl: params.pdfData ? '' : (params.pdfUrl || '').trim(),
    pdfData: params.pdfData || '',
    pdfName: (params.pdfName || '').trim(),
    updatedAtMs: Date.now(),
  });
}

/* ==================== EXAM HUB: CATEGORIES, EXAMS, SUBMISSIONS & GRADING ==================== */

export async function fetchExamCategoriesWithDefaults(): Promise<ExamCategory[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.examCategories),
      orderBy('createdAtMs', 'asc'),
      limit(100)
    );
    const [snap, siteCfg] = await Promise.all([
      getDocs(q),
      fetchSiteConfigFromFirestore(),
    ]);
    const remote = snap.docs.map((d) => ({
      ...(d.data() as Omit<ExamCategory, 'id'>),
      id: d.id,
    }));
    const remoteIds = new Set(remote.map((c) => c.id));
    const hiddenIds = new Set(siteCfg.hiddenExamCategoryIds || []);
    return [
      ...DEFAULT_EXAM_CATEGORIES.filter(
        (d) => !remoteIds.has(d.id) && !hiddenIds.has(d.id)
      ),
      ...remote,
    ];
  } catch {
    return DEFAULT_EXAM_CATEGORIES;
  }
}

export async function saveExamCategory(
  cat: Omit<ExamCategory, 'id'>,
  existingId?: string
): Promise<ExamCategory> {
  const payload = {
    name: cat.name.trim(),
    bnName: (cat.bnName || cat.name).trim(),
    studentClass: cat.studentClass,
    subject: cat.subject.trim(),
    isPaid: Boolean(cat.isPaid),
    price: cat.isPaid ? Math.max(0, Number(cat.price || 0)) : 0,
    description: cat.description.trim(),
    createdAtMs: cat.createdAtMs || Date.now(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await setDoc(doc(db, PLATFORM_COLLECTIONS.examCategories, existingId), payload, {
        merge: true,
      });
      return { ...payload, id: existingId };
    }
    const ref = await addDoc(collection(db, PLATFORM_COLLECTIONS.examCategories), payload);
    return { ...payload, id: ref.id };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        PLATFORM_COLLECTIONS.examCategories
      )
    );
  }
}

export async function deleteExamCategory(catId: string): Promise<void> {
  try {
    const isDefault = DEFAULT_EXAM_CATEGORIES.some((d) => d.id === catId);
    if (isDefault) {
      const siteCfg = await fetchSiteConfigFromFirestore();
      const hidden = new Set(siteCfg.hiddenExamCategoryIds || []);
      hidden.add(catId);
      await updateSiteConfigInFirestore({
        hiddenExamCategoryIds: Array.from(hidden),
      });
      await deleteDoc(doc(db, PLATFORM_COLLECTIONS.examCategories, catId)).catch(
        () => {}
      );
      return;
    }
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.examCategories, catId));
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${PLATFORM_COLLECTIONS.examCategories}/${catId}`
      )
    );
  }
}

export async function fetchExamsWithDemo(): Promise<ExamItem[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.exams),
      orderBy('createdAtMs', 'desc'),
      limit(150)
    );
    const snap = await getDocs(q);
    const remote = snap.docs.map((d) => ({
      ...(d.data() as Omit<ExamItem, 'id'>),
      id: d.id,
    }));
    const hasDemo = remote.some((e) => e.id === DEFAULT_DEMO_EXAM.id);
    return hasDemo ? remote : [...remote, DEFAULT_DEMO_EXAM];
  } catch {
    return [DEFAULT_DEMO_EXAM];
  }
}

export async function saveExamByAdmin(
  exam: Omit<ExamItem, 'id'>,
  existingId?: string
): Promise<ExamItem> {
  const payload = {
    title: exam.title.trim(),
    bnTitle: (exam.bnTitle || exam.title).trim(),
    categoryId: exam.categoryId,
    categoryName: exam.categoryName,
    studentClass: exam.studentClass,
    subject: exam.subject.trim(),
    type: exam.type,
    isPaid: Boolean(exam.isPaid),
    price: exam.isPaid ? Math.max(0, Number(exam.price || 0)) : 0,
    durationMinutes: Math.max(1, Number(exam.durationMinutes || 20)),
    totalMarks: Math.max(1, Number(exam.totalMarks || 20)),
    published: exam.published !== false,
    isDemo: Boolean(exam.isDemo),
    ...(exam.isScholarshipExam ? { isScholarshipExam: true } : {}),
    mcqQuestions: exam.type === 'MCQ' ? exam.mcqQuestions || [] : [],
    cqQuestions: exam.type === 'CQ' ? exam.cqQuestions || [] : [],
    ...(exam.createdByMentorId ? { createdByMentorId: exam.createdByMentorId } : {}),
    ...(exam.createdByMentorName ? { createdByMentorName: exam.createdByMentorName } : {}),
    ...(exam.pendingDelete !== undefined ? { pendingDelete: exam.pendingDelete } : {}),
    createdAtMs: exam.createdAtMs || Date.now(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await setDoc(doc(db, PLATFORM_COLLECTIONS.exams, existingId), payload, {
        merge: true,
      });
      return { ...payload, id: existingId };
    }
    const ref = await addDoc(collection(db, PLATFORM_COLLECTIONS.exams), payload);
    return { ...payload, id: ref.id };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        PLATFORM_COLLECTIONS.exams
      )
    );
  }
}

export async function deleteExamByAdmin(examId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.exams, examId));
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${PLATFORM_COLLECTIONS.exams}/${examId}`
      )
    );
  }
}

export async function verifyAdmissionRollForPaidExam(params: {
  regNo: string;
  rollNo: string;
}): Promise<{
  valid: boolean;
  studentName?: string;
  programId?: string;
  subClass?: string;
  message?: string;
}> {
  const cleanReg = params.regNo.trim().toUpperCase();
  const cleanRoll = params.rollNo.trim().toUpperCase();
  if (!cleanReg || !cleanRoll) {
    return { valid: false, message: 'Registration No এবং Admission Roll উভয়ই লিখুন।' };
  }
  try {
    const snap = await getDoc(doc(db, 'admissions', cleanReg));
    if (!snap.exists()) {
      return {
        valid: false,
        message: 'এই রেজিস্ট্রেশন নম্বরে কোনো Admission রেকর্ড পাওয়া যায়নি।',
      };
    }
    const data = snap.data();
    if (data.status !== 'Confirmed') {
      return {
        valid: false,
        message: 'আপনার Admission এখনো Pending অবস্থায় আছে। Admin Approve করলে Roll সক্রিয় হবে।',
      };
    }
    if (String(data.rollNo || '').trim().toUpperCase() !== cleanRoll) {
      return {
        valid: false,
        message: 'Admission Roll নম্বরটি আপনার রেজিস্ট্রেশনের সাথে মেলেনি।',
      };
    }
    return {
      valid: true,
      studentName: String(data.studentName || ''),
      programId: String(data.programId || ''),
      subClass: data.subClass ? String(data.subClass) : undefined,
    };
  } catch {
    return { valid: false, message: 'Admission Roll যাচাই করা যায়নি। আবার চেষ্টা করুন।' };
  }
}

export const WRONG_PROGRAM_NOTICE =
  'দুঃখিত আপনার রেজিস্ট্রেশন / রোল নম্বর এই কোর্সের জন্য নয়, অনুগ্রহ করে সঠিক কোর্সে চেষ্টা করুন।';

export const BELOW_SSC_PAID_ROLL_REQUIRED_NOTICE =
  'SSC এর নিচের পেইড পরীক্ষায় প্রবেশ করতে অবশ্যই অ্যাডমিশন রোল নম্বর (SSP-xxxxx) দিতে হবে — রেজিস্ট্রেশন নম্বর দিয়ে হবে না।';

export type NormalizedProgramKey =
  | 'class6'
  | 'class7'
  | 'class8'
  | 'below_ssc'
  | 'ssc'
  | 'hsc'
  | 'undergraduate'
  | 'all'
  | '';

export function normalizeProgramKey(value?: string | null): NormalizedProgramKey {
  const clean = (value || '').trim().toLowerCase();
  if (!clean) return '';
  if (clean === 'all') return 'all';
  if (clean === 'class 6' || clean === 'class6' || clean === 'six' || clean === '6') {
    return 'class6';
  }
  if (clean === 'class 7' || clean === 'class7' || clean === 'seven' || clean === '7') {
    return 'class7';
  }
  if (clean === 'class 8' || clean === 'class8' || clean === 'eight' || clean === '8') {
    return 'class8';
  }
  if (clean === 'below_ssc' || clean === 'below ssc' || clean.includes('below')) {
    return 'below_ssc';
  }
  if (clean === 'ssc' || clean === 'ssc program') return 'ssc';
  if (clean === 'hsc' || clean === 'hsc program') return 'hsc';
  if (clean === 'undergraduate' || clean === 'ug' || clean.includes('undergrad')) {
    return 'undergraduate';
  }
  return '';
}

export function isBelowSscClass(value?: string | null): boolean {
  const key = normalizeProgramKey(value);
  return key === 'class6' || key === 'class7' || key === 'class8';
}

export function doesStudentMatchCourse(params: {
  studentProgramId?: string | null;
  studentSubClass?: string | null;
  courseClass?: string | null;
  viaRoll?: boolean;
}): boolean {
  const courseKey = normalizeProgramKey(params.courseClass);
  if (!courseKey || courseKey === 'all') return true;

  const subKey = normalizeProgramKey(params.studentSubClass);
  const progKey = normalizeProgramKey(params.studentProgramId);

  if (courseKey === 'class6' || courseKey === 'class7' || courseKey === 'class8') {
    // If student has a specific subClass (from admission), require exact match
    if (subKey === 'class6' || subKey === 'class7' || subKey === 'class8') {
      return subKey === courseKey;
    }
    // Registered via Below SSC (no subClass chosen yet): allowed for free registration checks only
    if (!params.viaRoll && progKey === 'below_ssc') {
      return true;
    }
    // Direct class match fallback
    return progKey === courseKey;
  }

  return progKey === courseKey;
}

export interface VerifiedCourseStudent {
  regNo: string;
  admissionRoll?: string;
  studentName: string;
  programId: string;
  subClass?: string;
  programKey: NormalizedProgramKey;
  verifiedViaRoll: boolean;
}

/**
 * Verifies a student using Registration Number OR Admission Roll Number
 * (or Admission Roll ONLY when requireRollOnly is true for Below-SSC Paid courses),
 * and checks that their registered/admitted program & class match the requested course.
 */
export async function verifyStudentAccessForCourse(params: {
  idInput: string;
  courseClass: AcademicClass;
  requireRollOnly?: boolean;
}): Promise<{
  valid: boolean;
  student?: VerifiedCourseStudent;
  wrongProgram?: boolean;
  message?: string;
}> {
  const cleanId = params.idInput.trim().toUpperCase();
  if (!cleanId) {
    return {
      valid: false,
      message: params.requireRollOnly
        ? 'অনুগ্রহ করে আপনার অ্যাডমিশন রোল নম্বর (যেমন: SSP-63245) লিখুন।'
        : 'অনুগ্রহ করে আপনার রেজিস্ট্রেশন নম্বর অথবা অ্যাডমিশন রোল নম্বর লিখুন।',
    };
  }

  let matchedRegNo = '';
  let matchedRoll = '';
  let matchedName = '';
  let matchedProgramId = '';
  let matchedSubClass = '';
  let verifiedViaRoll = false;

  // 1) Try direct Registration Number lookup ONLY when Roll-only mode is NOT enforced
  if (!params.requireRollOnly) {
    try {
      const regSnap = await getDoc(doc(db, 'registrations', cleanId));
      if (regSnap.exists()) {
        const regData = regSnap.data();
        matchedRegNo = String(regData.refId || cleanId).trim().toUpperCase();
        matchedName = String(regData.studentName || '').trim();
        matchedProgramId = String(regData.programId || '').trim();

        // Opportunistically fetch confirmed admission roll & subClass if present
        try {
          const admSnap = await getDoc(doc(db, 'admissions', matchedRegNo));
          if (admSnap.exists()) {
            const admData = admSnap.data();
            if (!matchedProgramId && admData.programId) {
              matchedProgramId = String(admData.programId).trim();
            }
            if (admData.subClass) {
              matchedSubClass = String(admData.subClass).trim();
            }
            if (admData.status === 'Confirmed' && admData.rollNo) {
              matchedRoll = String(admData.rollNo).trim().toUpperCase();
            }
          }
        } catch {
          // Ignore optional admission fetch failure
        }
      }
    } catch {
      // Fall through to Roll lookup
    }
  }

  // 2) Try Admission Roll lookup via rollIndex
  if (!matchedRegNo) {
    try {
      const rollSnap = await getDoc(doc(db, 'rollIndex', cleanId));
      if (rollSnap.exists()) {
        const rollData = rollSnap.data();
        const linkedReg = String(rollData.regNo || '').trim().toUpperCase();
        if (linkedReg) {
          const admSnap = await getDoc(doc(db, 'admissions', linkedReg));
          if (admSnap.exists()) {
            const admData = admSnap.data();
            if (admData.status === 'Confirmed') {
              matchedRegNo = linkedReg;
              matchedRoll = String(admData.rollNo || cleanId).trim().toUpperCase();
              matchedName = String(admData.studentName || '').trim();
              matchedProgramId = String(admData.programId || '').trim();
              matchedSubClass = admData.subClass ? String(admData.subClass).trim() : '';
              verifiedViaRoll = true;
            }
          }
          if (matchedRegNo && !matchedProgramId) {
            try {
              const regSnap = await getDoc(doc(db, 'registrations', linkedReg));
              if (regSnap.exists()) {
                const regData = regSnap.data();
                matchedProgramId = String(regData.programId || '').trim();
                if (!matchedName) {
                  matchedName = String(regData.studentName || '').trim();
                }
              }
            } catch {
              // Ignore fallback error
            }
          }
        }
      }
    } catch {
      return {
        valid: false,
        message: 'ডাটাবেজে যাচাই করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
      };
    }
  }

  if (!matchedRegNo) {
    if (params.requireRollOnly) {
      // Check if user accidentally typed a Registration Number
      try {
        const regSnap = await getDoc(doc(db, 'registrations', cleanId));
        if (regSnap.exists()) {
          return {
            valid: false,
            message: BELOW_SSC_PAID_ROLL_REQUIRED_NOTICE,
          };
        }
      } catch {
        // ignore check failure
      }
      return {
        valid: false,
        message: `অ্যাডমিশন রোল নম্বর "${cleanId}" ডাটাবেজে পাওয়া যায়নি।`,
      };
    }
    return {
      valid: false,
      message: `রেজিস্ট্রেশন বা রোল নম্বর "${cleanId}" ডাটাবেজে পাওয়া যায়নি।`,
    };
  }

  const matched = doesStudentMatchCourse({
    studentProgramId: matchedProgramId,
    studentSubClass: matchedSubClass,
    courseClass: params.courseClass,
    viaRoll: verifiedViaRoll,
  });

  if (!matched) {
    return {
      valid: false,
      wrongProgram: true,
      message: WRONG_PROGRAM_NOTICE,
    };
  }

  const effectiveKey =
    normalizeProgramKey(matchedSubClass) || normalizeProgramKey(matchedProgramId);

  return {
    valid: true,
    student: {
      regNo: matchedRegNo,
      admissionRoll: matchedRoll || undefined,
      studentName: matchedName || matchedRegNo,
      programId: matchedProgramId,
      subClass: matchedSubClass || undefined,
      programKey: effectiveKey,
      verifiedViaRoll,
    },
  };
}

export interface ExamAttemptSummary {
  examId: string;
  regNo: string;
  admissionRoll?: string;
  examType: 'MCQ' | 'CQ';
  obtainedMarks: number;
  totalMarks: number;
  correctCount?: number;
  wrongCount?: number;
  status: 'graded' | 'pending-review';
  submittedAt: string;
  createdAtMs: number;
}

function makeAttemptRegKey(examId: string, regNo: string): string {
  return `${examId}__REG__${regNo.trim().toUpperCase()}`;
}

function makeAttemptRollKey(examId: string, rollNo: string): string {
  return `${examId}__ROLL__${rollNo.trim().toUpperCase()}`;
}

export async function checkExistingExamAttempt(params: {
  examId: string;
  regNo: string;
  rollNo?: string;
}): Promise<ExamAttemptSummary | null> {
  const cleanReg = params.regNo.trim().toUpperCase();
  const cleanRoll = (params.rollNo || '').trim().toUpperCase();

  try {
    if (cleanReg) {
      const regSnap = await getDoc(
        doc(db, PLATFORM_COLLECTIONS.examAttemptIndex, makeAttemptRegKey(params.examId, cleanReg))
      );
      if (regSnap.exists()) {
        return regSnap.data() as ExamAttemptSummary;
      }
    }
    if (cleanRoll) {
      const rollSnap = await getDoc(
        doc(db, PLATFORM_COLLECTIONS.examAttemptIndex, makeAttemptRollKey(params.examId, cleanRoll))
      );
      if (rollSnap.exists()) {
        return rollSnap.data() as ExamAttemptSummary;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function submitExamAttempt(
  submission: Omit<ExamSubmission, 'id' | 'submittedAt' | 'createdAtMs'>
): Promise<ExamSubmission> {
  const nowMs = Date.now();
  const submittedAt = formatNowDisplay();
  const cleanReg = submission.regNo.trim().toUpperCase();
  const cleanRoll = (submission.admissionRoll || '').trim().toUpperCase();

  const ref = doc(collection(db, PLATFORM_COLLECTIONS.examSubmissions));
  const regIndexRef = doc(
    db,
    PLATFORM_COLLECTIONS.examAttemptIndex,
    makeAttemptRegKey(submission.examId, cleanReg)
  );
  const rollIndexRef = cleanRoll
    ? doc(
        db,
        PLATFORM_COLLECTIONS.examAttemptIndex,
        makeAttemptRollKey(submission.examId, cleanRoll)
      )
    : null;

  const fullRecord: ExamSubmission = {
    ...submission,
    regNo: cleanReg,
    admissionRoll: cleanRoll,
    id: ref.id,
    submittedAt,
    createdAtMs: nowMs,
  };

  const summaryPayload: ExamAttemptSummary = {
    examId: submission.examId,
    regNo: cleanReg,
    admissionRoll: cleanRoll,
    examType: submission.examType,
    obtainedMarks: submission.obtainedMarks,
    totalMarks: submission.totalMarks,
    correctCount: submission.correctCount || 0,
    wrongCount: submission.wrongCount || 0,
    status: submission.status,
    submittedAt,
    createdAtMs: nowMs,
  };

  try {
    await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regIndexRef);
      if (regSnap.exists()) {
        const prev = regSnap.data() as ExamAttemptSummary;
        const scoreText =
          prev.status === 'graded'
            ? `${prev.obtainedMarks}/${prev.totalMarks}`
            : `Pending Review (পূর্ণমান: ${prev.totalMarks})`;
        throw new Error(
          `এই রেজিস্ট্রেশন নম্বর (${cleanReg}) দিয়ে এই পরীক্ষা আগেই সম্পন্ন করা হয়েছে। পূর্বের ফলাফল: ${scoreText}`
        );
      }

      if (rollIndexRef) {
        const rollSnap = await tx.get(rollIndexRef);
        if (rollSnap.exists()) {
          const prev = rollSnap.data() as ExamAttemptSummary;
          const scoreText =
            prev.status === 'graded'
              ? `${prev.obtainedMarks}/${prev.totalMarks}`
              : `Pending Review (পূর্ণমান: ${prev.totalMarks})`;
          throw new Error(
            `এই Admission Roll (${cleanRoll}) দিয়ে এই পরীক্ষা আগেই সম্পন্ন করা হয়েছে। পূর্বের ফলাফল: ${scoreText}`
          );
        }
      }

      tx.set(regIndexRef, summaryPayload);
      if (rollIndexRef) {
        tx.set(rollIndexRef, summaryPayload);
      }
      tx.set(ref, {
        ...fullRecord,
        createdAt: serverTimestamp(),
      });
    });
    return fullRecord;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('আগেই সম্পন্ন করা হয়েছে')) {
      throw err;
    }
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.CREATE,
        PLATFORM_COLLECTIONS.examSubmissions
      )
    );
  }
}

export async function fetchUserExamSubmissions(
  uid: string,
  options?: {
    regNo?: string;
    admissionRoll?: string;
    examsCatalog?: ExamItem[];
  }
): Promise<ExamSubmission[]> {
  let cleanReg = (options?.regNo || '').trim().toUpperCase();
  let cleanRoll = (options?.admissionRoll || '').trim().toUpperCase();

  // Cross-resolve Reg No <-> Admission Roll if one is missing
  if (cleanReg && !cleanRoll) {
    try {
      const admSnap = await getDoc(doc(db, 'admissions', cleanReg));
      if (admSnap.exists()) {
        const adm = admSnap.data();
        const r = String(adm.rollNo || '').trim().toUpperCase();
        if (adm.status === 'Confirmed' && r && r !== 'PENDING') {
          cleanRoll = r;
        }
      }
    } catch {
      // ignore
    }
  } else if (cleanRoll && !cleanReg) {
    try {
      const rollSnap = await getDoc(doc(db, 'rollIndex', cleanRoll));
      if (rollSnap.exists()) {
        cleanReg = String(rollSnap.data().regNo || '').trim().toUpperCase();
      }
    } catch {
      // ignore
    }
  }

  const byId = new Map<string, ExamSubmission>();
  const seenExamIds = new Set<string>();

  const runSubQuery = async (field: 'userId' | 'regNo' | 'admissionRoll', value: string) => {
    if (!value) return;
    try {
      const q = query(
        collection(db, PLATFORM_COLLECTIONS.examSubmissions),
        where(field, '==', value),
        limit(150)
      );
      const snap = await getDocs(q);
      snap.docs.forEach((d) => {
        const item = { ...(d.data() as ExamSubmission), id: d.id };
        byId.set(d.id, item);
        if (item.examId) seenExamIds.add(item.examId);
      });
    } catch {
      // Ignore permission or missing-index errors on individual fallback queries
    }
  };

  await Promise.all([
    uid ? runSubQuery('userId', uid) : Promise.resolve(),
    cleanReg ? runSubQuery('regNo', cleanReg) : Promise.resolve(),
    cleanRoll ? runSubQuery('admissionRoll', cleanRoll) : Promise.resolve(),
  ]);

  // Fallback via public examAttemptIndex (captures attempts submitted while logged out or before rules deploy)
  if (cleanReg || cleanRoll) {
    try {
      const catalog =
        options?.examsCatalog && options.examsCatalog.length > 0
          ? options.examsCatalog
          : await fetchExamsWithDemo();
      const missingExams = catalog.filter((ex) => !seenExamIds.has(ex.id));
      const indexMatches = await Promise.all(
        missingExams.map(async (ex) => {
          const attempt = await checkExistingExamAttempt({
            examId: ex.id,
            regNo: cleanReg,
            rollNo: cleanRoll,
          });
          return attempt ? { ex, attempt } : null;
        })
      );
      indexMatches.forEach((match) => {
        if (!match) return;
        const { ex, attempt } = match;
        const synthId = `idx__${ex.id}__${attempt.regNo || cleanReg || cleanRoll}`;
        byId.set(synthId, {
          id: synthId,
          examId: ex.id,
          examTitle: ex.title,
          examType: attempt.examType || ex.type,
          categoryId: ex.categoryId,
          studentClass: ex.studentClass,
          subject: ex.subject,
          isPaid: ex.isPaid,
          userId: uid || '',
          regNo: attempt.regNo || cleanReg,
          admissionRoll: attempt.admissionRoll || cleanRoll,
          studentName: '',
          obtainedMarks: attempt.obtainedMarks,
          totalMarks: attempt.totalMarks || ex.totalMarks,
          correctCount: attempt.correctCount || 0,
          wrongCount: attempt.wrongCount || 0,
          status: attempt.status,
          feedback: '',
          submittedAt: attempt.submittedAt,
          createdAtMs: attempt.createdAtMs,
        });
      });
    } catch {
      // Ignore fallback catalog lookup failures
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

export async function fetchAllExamSubmissionsForAdmin(): Promise<ExamSubmission[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.examSubmissions),
      orderBy('createdAtMs', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ExamSubmission), id: d.id }));
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.LIST,
        PLATFORM_COLLECTIONS.examSubmissions
      )
    );
  }
}

export async function gradeCqSubmissionByAdmin(params: {
  submissionId: string;
  obtainedMarks: number;
  feedback: string;
}): Promise<void> {
  const safeMarks = Math.max(0, Number(params.obtainedMarks || 0));
  const subRef = doc(db, PLATFORM_COLLECTIONS.examSubmissions, params.submissionId);
  try {
    const subSnap = await getDoc(subRef);
    await updateDoc(subRef, {
      obtainedMarks: safeMarks,
      feedback: params.feedback.trim(),
      status: 'graded',
      updatedAt: serverTimestamp(),
    });
    if (subSnap.exists()) {
      const subData = subSnap.data() as ExamSubmission;
      if (subData.examId && subData.regNo) {
        const regIdxRef = doc(
          db,
          PLATFORM_COLLECTIONS.examAttemptIndex,
          makeAttemptRegKey(subData.examId, subData.regNo)
        );
        await updateDoc(regIdxRef, {
          obtainedMarks: safeMarks,
          status: 'graded',
        }).catch(() => {});
      }
      if (subData.examId && subData.admissionRoll) {
        const rollIdxRef = doc(
          db,
          PLATFORM_COLLECTIONS.examAttemptIndex,
          makeAttemptRollKey(subData.examId, subData.admissionRoll)
        );
        await updateDoc(rollIdxRef, {
          obtainedMarks: safeMarks,
          status: 'graded',
        }).catch(() => {});
      }
    }
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${PLATFORM_COLLECTIONS.examSubmissions}/${params.submissionId}`
      )
    );
  }
}

export async function deleteExamSubmissionByAdmin(
  submission: Pick<ExamSubmission, 'id' | 'examId' | 'regNo' | 'admissionRoll'>
): Promise<void> {
  try {
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.examSubmissions, submission.id));
    if (submission.examId && submission.regNo) {
      await deleteDoc(
        doc(
          db,
          PLATFORM_COLLECTIONS.examAttemptIndex,
          makeAttemptRegKey(submission.examId, submission.regNo)
        )
      ).catch(() => {});
    }
    if (submission.examId && submission.admissionRoll) {
      await deleteDoc(
        doc(
          db,
          PLATFORM_COLLECTIONS.examAttemptIndex,
          makeAttemptRollKey(submission.examId, submission.admissionRoll)
        )
      ).catch(() => {});
    }
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${PLATFORM_COLLECTIONS.examSubmissions}/${submission.id}`
      )
    );
  }
}

export async function clearExamSubmissionsByAdmin(
  submissions: Array<Pick<ExamSubmission, 'id' | 'examId' | 'regNo' | 'admissionRoll'>>
): Promise<number> {
  let deletedCount = 0;
  for (const sub of submissions) {
    await deleteExamSubmissionByAdmin(sub);
    deletedCount += 1;
  }
  return deletedCount;
}

export function exportExamResultsCsv(
  label: 'Free' | 'Paid',
  rows: ExamSubmission[],
  subjectLabel?: string
): void {
  const safeSubject =
    subjectLabel && subjectLabel !== 'All'
      ? `_${subjectLabel.replace(/[^a-zA-Z0-9_-]/g, '_')}`
      : '';
  exportRowsToCsv(
    `SSP_${label}${safeSubject}_Exam_Results_${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Exam Title',
      'Type',
      'Class',
      'Subject',
      'Reg No',
      'Admission Roll',
      'Student Name',
      'Obtained Marks',
      'Total Marks',
      'Status',
      'Feedback',
      'Submitted At',
    ],
    rows.map((r) => [
      r.examTitle,
      r.examType,
      r.studentClass,
      r.subject,
      r.regNo,
      r.admissionRoll || '',
      r.studentName,
      r.obtainedMarks,
      r.totalMarks,
      r.status === 'graded' ? 'Graded' : 'Pending Review',
      r.feedback || '',
      r.submittedAt,
    ])
  );
}

/* ==================== ACCOUNT SETTINGS (EMAIL & PASSWORD CHANGE) ==================== */

export async function changeStudentPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('প্রথমে লগইন করুন।');
  }
  if (!currentPassword) {
    throw new Error('বর্তমান পাসওয়ার্ড দিন।');
  }
  if (newPassword.length < 6) {
    throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }
  try {
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
    await updatePassword(user, newPassword);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('wrong-password') || msg.includes('invalid-credential')) {
      throw new Error('বর্তমান পাসওয়ার্ডটি সঠিক নয়।');
    }
    if (msg.includes('weak-password')) {
      throw new Error('পাসওয়ার্ডটি আরও শক্তিশালী করুন (কমপক্ষে ৬ অক্ষর)।');
    }
    if (msg.includes('too-many-requests')) {
      throw new Error('অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
    }
    if (msg.includes('requires-recent-login')) {
      throw new Error('নিরাপত্তার জন্য পুনরায় লগইন করে চেষ্টা করুন।');
    }
    throw new Error('পাসওয়ার্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।');
  }
}

export async function changeStudentEmail(
  currentPassword: string,
  newEmail: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('প্রথমে লগইন করুন।');
  }
  const cleanedEmail = newEmail.trim().toLowerCase();
  if (!cleanedEmail || !cleanedEmail.includes('@')) {
    throw new Error('সঠিক নতুন ইমেইল ঠিকানা দিন।');
  }
  if (cleanedEmail === user.email.toLowerCase()) {
    throw new Error('এটি আপনার বর্তমান ইমেইল। ভিন্ন একটি নতুন ইমেইল লিখুন।');
  }
  if (!currentPassword) {
    throw new Error('ইমেইল পরিবর্তনের জন্য বর্তমান পাসওয়ার্ড দিন।');
  }
  try {
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
    await verifyBeforeUpdateEmail(user, cleanedEmail);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('wrong-password') || msg.includes('invalid-credential')) {
      throw new Error('বর্তমান পাসওয়ার্ডটি সঠিক নয়।');
    }
    if (msg.includes('email-already-in-use')) {
      throw new Error('এই ইমেইল ঠিকানাটি অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।');
    }
    if (msg.includes('invalid-email')) {
      throw new Error('নতুন ইমেইল ঠিকানাটি সঠিক নয়।');
    }
    if (msg.includes('requires-recent-login')) {
      throw new Error('নিরাপত্তার জন্য পুনরায় লগইন করে চেষ্টা করুন।');
    }
    throw new Error('ইমেইল পরিবর্তনের ভেরিফিকেশন লিংক পাঠানো যায়নি। আবার চেষ্টা করুন।');
  }
}

/* ==================== TUITION WAIVER / COURSE DISCOUNT ==================== */

function todayDisplay(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getPreviousClassLabel(
  programId?: ProgramId | string,
  subClass?: string
): string {
  const sub = (subClass || '').trim().toLowerCase();
  if (sub.includes('class 6') || sub === 'six' || sub === '6') return 'Five (পঞ্চম শ্রেণি)';
  if (sub.includes('class 7') || sub === 'seven' || sub === '7') return 'Six (ষষ্ঠ শ্রেণি)';
  if (sub.includes('class 8') || sub === 'eight' || sub === '8') return 'Seven (সপ্তম শ্রেণি)';
  if (programId === 'below_ssc') return 'Five / Previous Class';
  if (programId === 'ssc') return 'Eight (JSC / অষ্টম শ্রেণি)';
  if (programId === 'hsc') return 'SSC / Ten (এসএসসি / দশম শ্রেণি)';
  if (programId === 'undergraduate') return 'HSC (এইচএসসি)';
  return 'Previous Class';
}

export function getRegisteredClassLabel(
  programId?: ProgramId | string,
  subClass?: string
): string {
  if (subClass && subClass.trim()) return subClass.trim();
  if (programId === 'below_ssc') return 'Below SSC';
  if (programId === 'ssc') return 'SSC';
  if (programId === 'hsc') return 'HSC';
  if (programId === 'undergraduate') return 'Undergraduate';
  return 'SSC';
}

export function getDiscountedPrice(
  basePrice: number,
  waiver: TuitionWaiverRequest | null | undefined,
  courseProgramId?: ProgramId
): { applied: boolean; discountPercent: number; finalPrice: number; originalPrice: number } {
  const safeBase = Math.max(0, Number(basePrice) || 0);
  if (
    !waiver ||
    waiver.status !== 'approved' ||
    !waiver.discountPercent ||
    (courseProgramId && waiver.programId && waiver.programId !== courseProgramId)
  ) {
    return {
      applied: false,
      discountPercent: 0,
      finalPrice: safeBase,
      originalPrice: safeBase,
    };
  }
  const pct = Math.min(100, Math.max(0, Number(waiver.discountPercent)));
  const finalPrice = Math.max(0, Math.round(safeBase * (1 - pct / 100)));
  return {
    applied: pct > 0,
    discountPercent: pct,
    finalPrice,
    originalPrice: safeBase,
  };
}

const WAIVER_NOT_FOUND_MSG =
  'আপনার তথ্য খুজে পাওয়া যায় নি। অনুগ্রহ করে সঠিক তথ্য দিন অথবা অ্যাডমিনের সাথে যোগাযোগ করুন।';

async function verifyScholarshipRecordForWaiver(
  rollNo: string,
  certificateId: string
): Promise<boolean> {
  const cleanRoll = rollNo.trim().toUpperCase();
  const cleanCert = certificateId.trim().toUpperCase();
  if (!cleanRoll || !cleanCert) return false;

  const collectionsToCheck = ['scholarshipWinners', 'courseScholarships'] as const;

  for (const colName of collectionsToCheck) {
    try {
      const qByCert = query(
        collection(db, colName),
        where('certificateId', '==', cleanCert),
        limit(10)
      );
      const snap = await getDocs(qByCert);
      const hit = snap.docs.some((d) => {
        const data = d.data();
        const docRoll = String(data.rollNo || '').trim().toUpperCase();
        const docCert = String(data.certificateId || '').trim().toUpperCase();
        return docRoll === cleanRoll && docCert === cleanCert;
      });
      if (hit) return true;
    } catch {
      // Fall back to scanning collection if index/query unavailable
    }

    try {
      const allSnap = await getDocs(collection(db, colName));
      const hit = allSnap.docs.some((d) => {
        const data = d.data();
        const docRoll = String(data.rollNo || '').trim().toUpperCase();
        const docCert = String(data.certificateId || '').trim().toUpperCase();
        return docRoll === cleanRoll && docCert === cleanCert;
      });
      if (hit) return true;
    } catch {
      // Continue to next collection
    }
  }

  return false;
}

export async function submitTuitionWaiverRequest(params: {
  user: User;
  profile: UserProfile;
  programId: ProgramId;
  registeredClass: string;
  previousClass: string;
  previousRollNo: string;
  certificateId: string;
  note?: string;
}): Promise<TuitionWaiverRequest> {
  const cleanRoll = params.previousRollNo.trim();
  const cleanCert = params.certificateId.trim().toUpperCase();
  if (!cleanRoll) {
    throw new Error('পূর্বের ক্লাসের রোল নম্বর লিখুন।');
  }
  if (!cleanCert) {
    throw new Error('সার্টিফিকেট আইডি নম্বর লিখুন।');
  }

  // Auto-verify Roll No + Certificate ID against scholarship database before allowing submit
  const verified = await verifyScholarshipRecordForWaiver(cleanRoll, cleanCert);
  if (!verified) {
    throw new Error(WAIVER_NOT_FOUND_MSG);
  }

  const ref = doc(collection(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests));
  const payload: TuitionWaiverRequest = {
    id: ref.id,
    userId: params.user.uid,
    studentName: params.profile.studentName || params.user.email || 'Student',
    email: params.profile.email || params.user.email || '',
    phone: params.profile.phone || '',
    regNo: params.profile.regNo,
    programId: params.programId,
    registeredClass: params.registeredClass,
    previousClass: params.previousClass,
    previousRollNo: cleanRoll,
    certificateId: cleanCert,
    note: (params.note || '').trim(),
    status: 'pending',
    submittedAt: todayDisplay(),
    createdAtMs: Date.now(),
  };

  try {
    await setDoc(ref, payload);
    return payload;
  } catch (err) {
    const formatted = formatFirestoreError(
      err,
      OperationType.CREATE,
      `${PLATFORM_COLLECTIONS.tuitionWaiverRequests}/${ref.id}`
    );
    if (
      formatted.includes('Permission Denied') ||
      formatted.includes('অনুমতি পাওয়া যায়নি') ||
      formatted.toLowerCase().includes('permission')
    ) {
      throw new Error(WAIVER_NOT_FOUND_MSG);
    }
    throw new Error(formatted);
  }
}

export async function fetchUserTuitionWaivers(uid: string): Promise<TuitionWaiverRequest[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests),
      where('userId', '==', uid)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as TuitionWaiverRequest)
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function fetchAllTuitionWaiversForAdmin(): Promise<TuitionWaiverRequest[]> {
  try {
    const q = query(
      collection(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests),
      orderBy('createdAtMs', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TuitionWaiverRequest);
  } catch {
    try {
      const snap = await getDocs(collection(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests));
      return snap.docs
        .map((d) => d.data() as TuitionWaiverRequest)
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    } catch {
      return [];
    }
  }
}

export async function approveTuitionWaiverByAdmin(
  id: string,
  discountPercent: TuitionWaiverDiscount
): Promise<void> {
  await updateDoc(doc(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests, id), {
    status: 'approved',
    discountPercent,
    rejectReason: '',
    reviewedAt: todayDisplay(),
  });
}

export async function rejectTuitionWaiverByAdmin(
  id: string,
  rejectReason: string
): Promise<void> {
  const cleanReason = rejectReason.trim();
  if (!cleanReason) {
    throw new Error('রিজেক্টের কারণ লিখুন।');
  }
  await updateDoc(doc(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests, id), {
    status: 'rejected',
    rejectReason: cleanReason,
    discountPercent: 0,
    reviewedAt: todayDisplay(),
  });
}

export async function deleteTuitionWaiverByAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests, id));
}

export async function clearAllTuitionWaiversByAdmin(
  items: Pick<TuitionWaiverRequest, 'id'>[]
): Promise<number> {
  let count = 0;
  for (const item of items) {
    await deleteDoc(doc(db, PLATFORM_COLLECTIONS.tuitionWaiverRequests, item.id));
    count += 1;
  }
  return count;
}
