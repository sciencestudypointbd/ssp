import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CourseScholarshipWinner,
  PaymentMethod,
  SCHOLARSHIP_CLASSES,
  ScholarshipClass,
  ScholarshipClassFee,
  ScholarshipFeeConfig,
  ScholarshipNotice,
  ScholarshipPayment,
  ScholarshipSchool,
  ScholarshipSettings,
  ScholarshipStudent,
  ScholarshipWinner,
} from '../data/siteData';
import { auth, db } from './firebase';
import { cleanBdPhone } from './firebaseService';

export const SCH_COLLECTIONS = {
  config: 'scholarshipConfig',
  loginIndex: 'scholarshipLoginIndex',
  schools: 'scholarshipSchools',
  students: 'scholarshipStudents',
  payments: 'scholarshipPayments',
  notices: 'scholarshipNotices',
  winners: 'scholarshipWinners',
  courseScholarships: 'courseScholarships',
} as const;

export const DEFAULT_SCHOLARSHIP_FEES: Record<ScholarshipClass, ScholarshipClassFee> = {
  One: { institutionalFee: 100, individualFee: 150 },
  Two: { institutionalFee: 100, individualFee: 150 },
  Three: { institutionalFee: 120, individualFee: 170 },
  Four: { institutionalFee: 120, individualFee: 170 },
  Five: { institutionalFee: 150, individualFee: 200 },
  Six: { institutionalFee: 150, individualFee: 200 },
  Seven: { institutionalFee: 170, individualFee: 220 },
  Eight: { institutionalFee: 200, individualFee: 250 },
  Nine: { institutionalFee: 220, individualFee: 280 },
  Ten: { institutionalFee: 250, individualFee: 300 },
};

function todayDisplay(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function generateSchoolCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SSP-${num}`;
}

export function getAllowedClassesForRange(
  classFrom: ScholarshipClass,
  classTo: ScholarshipClass
): ScholarshipClass[] {
  const start = SCHOLARSHIP_CLASSES.indexOf(classFrom);
  const end = SCHOLARSHIP_CLASSES.indexOf(classTo);
  if (start === -1 || end === -1 || start > end) {
    return [...SCHOLARSHIP_CLASSES];
  }
  return SCHOLARSHIP_CLASSES.slice(start, end + 1);
}

/* ==================== FEE CONFIG ==================== */

export async function fetchScholarshipFeeConfig(): Promise<ScholarshipFeeConfig> {
  try {
    const snap = await getDoc(doc(db, SCH_COLLECTIONS.config, 'fees'));
    if (!snap.exists()) {
      return { fees: { ...DEFAULT_SCHOLARSHIP_FEES } };
    }
    const data = snap.data() as Partial<ScholarshipFeeConfig>;
    return {
      fees: { ...DEFAULT_SCHOLARSHIP_FEES, ...(data.fees || {}) },
      updatedAtMs: data.updatedAtMs,
    };
  } catch {
    return { fees: { ...DEFAULT_SCHOLARSHIP_FEES } };
  }
}

export async function saveScholarshipFeeConfig(
  fees: Record<ScholarshipClass, ScholarshipClassFee>
): Promise<void> {
  await setDoc(doc(db, SCH_COLLECTIONS.config, 'fees'), {
    fees,
    updatedAtMs: Date.now(),
  });
}

export async function fetchScholarshipSettings(): Promise<ScholarshipSettings> {
  try {
    const snap = await getDoc(doc(db, SCH_COLLECTIONS.config, 'settings'));
    if (!snap.exists()) {
      return { applicationOpen: true, startDate: '', endDate: '', examDate: '' };
    }
    const data = snap.data() as Partial<ScholarshipSettings>;
    return {
      applicationOpen: data.applicationOpen !== false,
      startDate: data.startDate || '',
      endDate: data.endDate || '',
      examDate: data.examDate || '',
      updatedAtMs: data.updatedAtMs,
    };
  } catch {
    return { applicationOpen: true, startDate: '', endDate: '', examDate: '' };
  }
}

export async function saveScholarshipSettings(
  settings: Omit<ScholarshipSettings, 'updatedAtMs'>
): Promise<void> {
  await setDoc(doc(db, SCH_COLLECTIONS.config, 'settings'), {
    applicationOpen: Boolean(settings.applicationOpen),
    startDate: settings.startDate || '',
    endDate: settings.endDate || '',
    examDate: settings.examDate || '',
    updatedAtMs: Date.now(),
  });
}

/* ==================== INSTITUTIONAL ACCOUNTS ==================== */

export async function registerInstitutionAccount(params: {
  schoolName: string;
  address: string;
  phone: string;
  email?: string;
  classFrom: ScholarshipClass;
  classTo: ScholarshipClass;
  password: string;
}): Promise<{ user: User; school: ScholarshipSchool }> {
  const schoolName = params.schoolName.trim();
  const address = params.address.trim();
  const cleanedPhone = cleanBdPhone(params.phone);
  const optionalEmail = (params.email || '').trim().toLowerCase();

  if (!schoolName) throw new Error('প্রতিষ্ঠানের নাম লিখুন।');
  if (!address) throw new Error('প্রতিষ্ঠানের ঠিকানা লিখুন।');
  if (!/^01[3-9]\d{8}$/.test(cleanedPhone)) {
    throw new Error('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
  }
  if (optionalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(optionalEmail)) {
    throw new Error('ইমেইল ঠিকানা সঠিক নয় (অথবা ঘরটি ফাঁকা রাখুন)।');
  }
  if (
    SCHOLARSHIP_CLASSES.indexOf(params.classFrom) >
    SCHOLARSHIP_CLASSES.indexOf(params.classTo)
  ) {
    throw new Error('সঠিক ক্লাস রেঞ্জ নির্বাচন করুন (যেমন: One থেকে Ten)।');
  }
  if (params.password.length < 6) {
    throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  // Check if mobile already registered for scholarship
  const phoneIdxRef = doc(db, SCH_COLLECTIONS.loginIndex, cleanedPhone);
  const existingPhone = await getDoc(phoneIdxRef).catch(() => null);
  if (existingPhone?.exists()) {
    throw new Error('এই মোবাইল নম্বর দিয়ে আগেই একটি প্রতিষ্ঠানের অ্যাকাউন্ট খোলা আছে।');
  }

  // If email is optional/empty, generate a clean synthetic Auth email mapped via loginIndex
  const authEmail = optionalEmail || `sch_${cleanedPhone}@ssp-scholarship.local`;

  // Generate unique 4-digit school code (SSP-XXXX)
  let schoolCode = generateSchoolCode();
  for (let i = 0; i < 6; i++) {
    const codeSnap = await getDoc(doc(db, SCH_COLLECTIONS.loginIndex, schoolCode)).catch(
      () => null
    );
    if (!codeSnap?.exists()) break;
    schoolCode = generateSchoolCode();
  }

  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, authEmail, params.password);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('email-already-in-use')) {
      throw new Error('এই ইমেইল/মোবাইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে Login করুন।');
    }
    throw new Error(msg);
  }

  const user = cred.user;
  const school: ScholarshipSchool = {
    uid: user.uid,
    authEmail,
    schoolCode,
    schoolName,
    address,
    phone: cleanedPhone,
    email: optionalEmail || '',
    classFrom: params.classFrom,
    classTo: params.classTo,
    status: 'pending',
    createdAtMs: Date.now(),
  };

  await setDoc(doc(db, SCH_COLLECTIONS.schools, user.uid), school);
  await setDoc(doc(db, SCH_COLLECTIONS.loginIndex, cleanedPhone), {
    authEmail,
    schoolCode,
    uid: user.uid,
  });
  await setDoc(doc(db, SCH_COLLECTIONS.loginIndex, schoolCode), {
    authEmail,
    schoolCode,
    uid: user.uid,
  });

  return { user, school };
}

export async function loginInstitutionAccount(params: {
  identifier: string; // Mobile number, School Code (SSP-XXXX), or Email
  password: string;
}): Promise<{ user: User; school: ScholarshipSchool }> {
  const raw = params.identifier.trim();
  if (!raw || !params.password) {
    throw new Error('মোবাইল নম্বর / স্কুল কোড / ইমেইল এবং পাসওয়ার্ড দিন।');
  }

  let authEmail = '';
  if (raw.includes('@')) {
    authEmail = raw.toLowerCase();
  } else {
    const upper = raw.toUpperCase();
    const cleanedPhone = cleanBdPhone(raw);
    const lookupKey = upper.startsWith('SSP-') ? upper : cleanedPhone;
    const idxSnap = await getDoc(doc(db, SCH_COLLECTIONS.loginIndex, lookupKey)).catch(
      () => null
    );
    if (idxSnap?.exists() && idxSnap.data()?.authEmail) {
      authEmail = String(idxSnap.data()!.authEmail);
    } else if (/^01[3-9]\d{8}$/.test(cleanedPhone)) {
      authEmail = `sch_${cleanedPhone}@ssp-scholarship.local`;
    } else {
      throw new Error('সঠিক মোবাইল নম্বর, স্কুল কোড (SSP-XXXX) অথবা ইমেইল লিখুন।');
    }
  }

  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, authEmail, params.password);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
      throw new Error('তথ্য অথবা পাসওয়ার্ড সঠিক নয়।');
    }
    if (msg.includes('user-not-found')) {
      throw new Error('এই তথ্যে কোনো প্রতিষ্ঠানের অ্যাকাউন্ট পাওয়া যায়নি। আগে Sign Up করুন।');
    }
    throw new Error('লগইন করা যায়নি। আবার চেষ্টা করুন।');
  }

  const schoolSnap = await getDoc(doc(db, SCH_COLLECTIONS.schools, cred.user.uid));
  if (!schoolSnap.exists()) {
    await signOut(auth).catch(() => {});
    throw new Error('এই অ্যাকাউন্টটি কোনো শিক্ষাবৃত্তি প্রতিষ্ঠানের নয়।');
  }

  return {
    user: cred.user,
    school: schoolSnap.data() as ScholarshipSchool,
  };
}

export async function fetchSchoolProfile(uid: string): Promise<ScholarshipSchool | null> {
  try {
    const snap = await getDoc(doc(db, SCH_COLLECTIONS.schools, uid));
    if (!snap.exists()) return null;
    return snap.data() as ScholarshipSchool;
  } catch {
    return null;
  }
}

export async function fetchAllSchoolsForAdmin(): Promise<ScholarshipSchool[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.schools),
      orderBy('createdAtMs', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ScholarshipSchool);
  } catch {
    return [];
  }
}

export async function updateSchoolByAdmin(
  uid: string,
  updates: Partial<ScholarshipSchool>,
  oldCode?: string
): Promise<void> {
  const payload: Partial<ScholarshipSchool> = { ...updates };
  if (updates.status === 'approved' && !updates.approvedAt) {
    payload.approvedAt = todayDisplay();
  }
  if (updates.schoolCode) {
    const cleanNewCode = updates.schoolCode.trim().toUpperCase();
    payload.schoolCode = cleanNewCode;
    const schoolSnap = await getDoc(doc(db, SCH_COLLECTIONS.schools, uid));
    const authEmail = schoolSnap.data()?.authEmail || '';
    await setDoc(doc(db, SCH_COLLECTIONS.loginIndex, cleanNewCode), {
      authEmail,
      schoolCode: cleanNewCode,
      uid,
    });
    if (oldCode && oldCode.toUpperCase() !== cleanNewCode) {
      await deleteDoc(doc(db, SCH_COLLECTIONS.loginIndex, oldCode.toUpperCase())).catch(
        () => {}
      );
    }
  }
  await updateDoc(doc(db, SCH_COLLECTIONS.schools, uid), payload);
}

export async function deleteSchoolByAdmin(school: ScholarshipSchool): Promise<void> {
  await deleteDoc(doc(db, SCH_COLLECTIONS.schools, school.uid));
  await deleteDoc(doc(db, SCH_COLLECTIONS.loginIndex, school.phone)).catch(() => {});
  await deleteDoc(doc(db, SCH_COLLECTIONS.loginIndex, school.schoolCode)).catch(() => {});
}

/* ==================== SCHOLARSHIP STUDENTS (INSTITUTIONAL & INDIVIDUAL) ==================== */

export async function submitInstitutionalStudent(params: {
  school: ScholarshipSchool;
  studentClass: ScholarshipClass;
  studentName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  phone: string;
  photoBase64: string;
  initialStatus?: 'draft' | 'pending';
}): Promise<ScholarshipStudent> {
  const ref = doc(collection(db, SCH_COLLECTIONS.students));
  const payload: ScholarshipStudent = {
    id: ref.id,
    type: 'institutional',
    schoolUid: params.school.uid,
    schoolCode: params.school.schoolCode,
    schoolName: params.school.schoolName,
    studentClass: params.studentClass,
    studentName: params.studentName.trim(),
    fatherName: params.fatherName.trim(),
    motherName: params.motherName.trim(),
    dateOfBirth: params.dateOfBirth,
    phone: cleanBdPhone(params.phone) || params.phone.trim(),
    photoBase64: params.photoBase64,
    rollNo: '',
    status: params.initialStatus || 'pending',
    submittedAt: todayDisplay(),
    createdAtMs: Date.now(),
  };
  await setDoc(ref, payload);
  return payload;
}

export async function updateInstitutionalStudent(
  studentId: string,
  updates: {
    studentClass: ScholarshipClass;
    studentName: string;
    fatherName: string;
    motherName: string;
    dateOfBirth: string;
    phone: string;
    photoBase64?: string;
  }
): Promise<void> {
  const payload: Record<string, unknown> = {
    studentClass: updates.studentClass,
    studentName: updates.studentName.trim(),
    fatherName: updates.fatherName.trim(),
    motherName: updates.motherName.trim(),
    dateOfBirth: updates.dateOfBirth,
    phone: cleanBdPhone(updates.phone) || updates.phone.trim(),
  };
  if (updates.photoBase64) {
    payload.photoBase64 = updates.photoBase64;
  }
  await updateDoc(doc(db, SCH_COLLECTIONS.students, studentId), payload);
}

export async function submitDraftStudentsForRegistration(
  draftIds: string[]
): Promise<void> {
  const nowStr = todayDisplay();
  for (const id of draftIds) {
    await updateDoc(doc(db, SCH_COLLECTIONS.students, id), {
      status: 'pending',
      submittedAt: nowStr,
    });
  }
}

export async function submitIndividualScholarshipApplication(params: {
  studentClass: ScholarshipClass;
  studentName: string;
  institutionName: string;
  presentAddress: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  phone: string;
  photoBase64: string;
  proofDocBase64: string;
  paymentMethod?: PaymentMethod;
  paymentSenderPhone?: string;
  paymentTxId?: string;
  feeAmount?: number;
}): Promise<ScholarshipStudent> {
  const liveSettings = await fetchScholarshipSettings();
  if (!liveSettings.applicationOpen) {
    throw new Error('বর্তমানে ব্যক্তিগত শিক্ষাবৃত্তি আবেদন বন্ধ আছে। আবেদন চালু হলে আবার চেষ্টা করুন।');
  }
  const ref = doc(collection(db, SCH_COLLECTIONS.students));
  const payload: ScholarshipStudent = {
    id: ref.id,
    type: 'individual',
    institutionName: params.institutionName.trim(),
    presentAddress: params.presentAddress.trim(),
    studentClass: params.studentClass,
    studentName: params.studentName.trim(),
    fatherName: params.fatherName.trim(),
    motherName: params.motherName.trim(),
    dateOfBirth: params.dateOfBirth,
    phone: cleanBdPhone(params.phone) || params.phone.trim(),
    photoBase64: params.photoBase64,
    proofDocBase64: params.proofDocBase64,
    ...(params.paymentMethod ? { paymentMethod: params.paymentMethod } : {}),
    ...(params.paymentSenderPhone
      ? { paymentSenderPhone: cleanBdPhone(params.paymentSenderPhone) || params.paymentSenderPhone.trim() }
      : {}),
    ...(params.paymentTxId
      ? { paymentTxId: params.paymentTxId.trim().toUpperCase().replace(/\s+/g, '') }
      : {}),
    ...(typeof params.feeAmount === 'number' ? { feeAmount: params.feeAmount } : {}),
    rollNo: '',
    status: 'pending',
    submittedAt: todayDisplay(),
    createdAtMs: Date.now(),
  };
  await setDoc(ref, payload);
  return payload;
}

export async function resubmitIndividualScholarshipApplication(
  studentId: string,
  params: {
    studentClass: ScholarshipClass;
    studentName: string;
    institutionName: string;
    presentAddress: string;
    fatherName: string;
    motherName: string;
    dateOfBirth: string;
    phone: string;
    photoBase64: string;
    proofDocBase64: string;
    paymentMethod?: PaymentMethod;
    paymentSenderPhone?: string;
    paymentTxId?: string;
    feeAmount?: number;
  }
): Promise<ScholarshipStudent> {
  const payload: Record<string, unknown> = {
    type: 'individual',
    institutionName: params.institutionName.trim(),
    presentAddress: params.presentAddress.trim(),
    studentClass: params.studentClass,
    studentName: params.studentName.trim(),
    fatherName: params.fatherName.trim(),
    motherName: params.motherName.trim(),
    dateOfBirth: params.dateOfBirth,
    phone: cleanBdPhone(params.phone) || params.phone.trim(),
    photoBase64: params.photoBase64,
    proofDocBase64: params.proofDocBase64,
    ...(params.paymentMethod ? { paymentMethod: params.paymentMethod } : {}),
    ...(params.paymentSenderPhone
      ? { paymentSenderPhone: cleanBdPhone(params.paymentSenderPhone) || params.paymentSenderPhone.trim() }
      : {}),
    ...(params.paymentTxId
      ? { paymentTxId: params.paymentTxId.trim().toUpperCase().replace(/\s+/g, '') }
      : {}),
    ...(typeof params.feeAmount === 'number' ? { feeAmount: params.feeAmount } : {}),
    rollNo: '',
    status: 'pending',
    rejectReason: '',
    submittedAt: todayDisplay(),
  };
  await updateDoc(doc(db, SCH_COLLECTIONS.students, studentId), payload);
  return {
    id: studentId,
    createdAtMs: Date.now(),
    ...(payload as Omit<ScholarshipStudent, 'id' | 'createdAtMs'>),
  };
}

export async function fetchSchoolStudents(schoolUid: string): Promise<ScholarshipStudent[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.students),
      where('schoolUid', '==', schoolUid),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ScholarshipStudent), id: d.id }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function lookupIndividualApplications(
  queryStr: string
): Promise<ScholarshipStudent[]> {
  const raw = queryStr.trim();
  if (!raw) return [];
  const cleanedPhone = cleanBdPhone(raw);
  const q = query(
    collection(db, SCH_COLLECTIONS.students),
    where('type', '==', 'individual'),
    limit(200)
  );
  const snap = await getDocs(q);
  const all = snap.docs.map((d) => ({ ...(d.data() as ScholarshipStudent), id: d.id }));
  const upper = raw.toUpperCase();
  return all.filter(
    (s) =>
      (cleanedPhone && s.phone === cleanedPhone) ||
      s.phone === raw ||
      (s.rollNo && s.rollNo.toUpperCase() === upper) ||
      s.id.toUpperCase() === upper
  );
}

export async function fetchAllScholarshipStudentsForAdmin(): Promise<ScholarshipStudent[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.students),
      orderBy('createdAtMs', 'desc'),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ScholarshipStudent), id: d.id }));
  } catch {
    return [];
  }
}

export async function updateScholarshipStudentByAdmin(
  studentId: string,
  updates: Partial<ScholarshipStudent>
): Promise<void> {
  await updateDoc(doc(db, SCH_COLLECTIONS.students, studentId), updates);
}

export async function deleteScholarshipStudentByAdmin(studentId: string): Promise<void> {
  await deleteDoc(doc(db, SCH_COLLECTIONS.students, studentId));
}

export async function batchAssignRollsAndCenterByAdmin(
  assignments: Array<{ studentId: string; rollNo: string; examCenter: string }>
): Promise<void> {
  await Promise.all(
    assignments.map((item) =>
      updateDoc(doc(db, SCH_COLLECTIONS.students, item.studentId), {
        rollNo: item.rollNo.trim().toUpperCase(),
        examCenter: item.examCenter.trim(),
      })
    )
  );
}

/* ==================== SCHOLARSHIP PAYMENTS ==================== */

export async function submitScholarshipPayment(params: {
  school: ScholarshipSchool;
  students: ScholarshipStudent[];
  feeConfig: ScholarshipFeeConfig;
  method: PaymentMethod;
  senderPhone: string;
  txId: string;
}): Promise<ScholarshipPayment> {
  const cleanTx = params.txId.trim().toUpperCase().replace(/\s+/g, '');
  const cleanSender = cleanBdPhone(params.senderPhone) || params.senderPhone.trim();
  if (cleanSender.length < 8) throw new Error('সঠিক Sender Phone লিখুন।');
  if (cleanTx.length < 4) throw new Error('সঠিক Transaction ID (TxID) লিখুন।');
  if (params.students.length === 0) {
    throw new Error('পেমেন্ট করার আগে অন্তত ১ জন শিক্ষার্থী রেজিস্ট্রেশন করুন।');
  }

  const breakdown: Record<string, { count: number; feePerStudent: number; subtotal: number }> =
    {};
  let totalAmount = 0;

  params.students.forEach((s) => {
    const fee = params.feeConfig.fees[s.studentClass]?.institutionalFee || 0;
    if (!breakdown[s.studentClass]) {
      breakdown[s.studentClass] = { count: 0, feePerStudent: fee, subtotal: 0 };
    }
    breakdown[s.studentClass].count += 1;
    breakdown[s.studentClass].subtotal += fee;
    totalAmount += fee;
  });

  const ref = doc(collection(db, SCH_COLLECTIONS.payments));
  const payload: ScholarshipPayment = {
    id: ref.id,
    schoolUid: params.school.uid,
    schoolCode: params.school.schoolCode,
    schoolName: params.school.schoolName,
    phone: params.school.phone,
    studentCount: params.students.length,
    classBreakdown: breakdown,
    totalAmount,
    method: params.method,
    senderPhone: cleanSender,
    txId: cleanTx,
    status: 'pending',
    submittedAt: todayDisplay(),
    createdAtMs: Date.now(),
  };

  await setDoc(ref, payload);
  return payload;
}

export async function resubmitScholarshipPayment(params: {
  paymentId: string;
  method: PaymentMethod;
  senderPhone: string;
  txId: string;
}): Promise<void> {
  const cleanTx = params.txId.trim().toUpperCase().replace(/\s+/g, '');
  const cleanSender = cleanBdPhone(params.senderPhone) || params.senderPhone.trim();
  if (cleanSender.length < 8) throw new Error('সঠিক Sender Phone লিখুন।');
  if (cleanTx.length < 4) throw new Error('সঠিক Transaction ID (TxID) লিখুন।');

  await updateDoc(doc(db, SCH_COLLECTIONS.payments, params.paymentId), {
    method: params.method,
    senderPhone: cleanSender,
    txId: cleanTx,
    status: 'pending',
    rejectReason: '',
    submittedAt: todayDisplay(),
  });
}

export async function fetchSchoolPayments(schoolUid: string): Promise<ScholarshipPayment[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.payments),
      where('schoolUid', '==', schoolUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ScholarshipPayment), id: d.id }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function fetchAllScholarshipPaymentsForAdmin(): Promise<ScholarshipPayment[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.payments),
      orderBy('createdAtMs', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ScholarshipPayment), id: d.id }));
  } catch {
    return [];
  }
}

export async function updateScholarshipPaymentByAdmin(
  paymentId: string,
  updates: Partial<ScholarshipPayment>
): Promise<void> {
  await updateDoc(doc(db, SCH_COLLECTIONS.payments, paymentId), {
    ...updates,
    reviewedAt: todayDisplay(),
  });
}

export async function deleteScholarshipPaymentByAdmin(paymentId: string): Promise<void> {
  await deleteDoc(doc(db, SCH_COLLECTIONS.payments, paymentId));
}

/* ==================== SCHOLARSHIP NOTICES ==================== */

export async function fetchScholarshipNotices(): Promise<ScholarshipNotice[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.notices),
      orderBy('createdAtMs', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ScholarshipNotice), id: d.id }))
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      });
  } catch {
    return [];
  }
}

export const MAX_SCHOLARSHIP_NOTICE_FILE_BYTES = 700 * 1024; // 700 KB raw (~933 KB Base64)

const ALLOWED_NOTICE_MIME_PREFIXES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
];

export function isSafeNoticeFileDataUrl(dataUrl: string): boolean {
  return (
    dataUrl.startsWith('data:application/pdf;base64,') ||
    dataUrl.startsWith('data:image/png;base64,') ||
    dataUrl.startsWith('data:image/jpeg;base64,') ||
    dataUrl.startsWith('data:image/webp;base64,')
  );
}

export function readScholarshipNoticeFile(file: File): Promise<{
  fileData: string;
  fileName: string;
  fileType: string;
}> {
  return new Promise((resolve, reject) => {
    const type = (file.type || '').toLowerCase();
    const isPdfByExt = file.name.toLowerCase().endsWith('.pdf');
    const isAllowed =
      ALLOWED_NOTICE_MIME_PREFIXES.includes(type) || isPdfByExt;

    if (!isAllowed) {
      reject(
        new Error('শুধুমাত্র PDF, PNG, JPG বা WebP ফাইল আপলোড করা যাবে।')
      );
      return;
    }
    if (file.size > MAX_SCHOLARSHIP_NOTICE_FILE_BYTES) {
      reject(
        new Error(
          `ফাইলের সাইজ সর্বোচ্চ 700 KB হতে হবে (বর্তমান: ${Math.round(
            file.size / 1024
          )} KB)। বড় ফাইল হলে Google Drive লিংক দিন।`
        )
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result || !isSafeNoticeFileDataUrl(result)) {
        reject(new Error('ফাইল ফরম্যাটটি সঠিক নয়।'));
        return;
      }
      resolve({
        fileData: result,
        fileName: file.name,
        fileType: type || (isPdfByExt ? 'application/pdf' : 'image/jpeg'),
      });
    };
    reader.readAsDataURL(file);
  });
}

export function downloadScholarshipNoticeAttachment(notice: Pick<
  ScholarshipNotice,
  'fileData' | 'fileName' | 'fileUrl'
>): void {
  if (notice.fileData && isSafeNoticeFileDataUrl(notice.fileData)) {
    const link = document.createElement('a');
    link.href = notice.fileData;
    link.download = notice.fileName || 'scholarship-notice';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }
  const url = (notice.fileUrl || '').trim();
  if (url && /^https?:\/\//i.test(url)) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export async function saveScholarshipNoticeByAdmin(
  payload: Omit<ScholarshipNotice, 'id' | 'createdAtMs'>,
  existingId?: string
): Promise<void> {
  const cleanUrl = (payload.fileUrl || '').trim();
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('ফাইল লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।');
  }
  if (payload.fileData && !isSafeNoticeFileDataUrl(payload.fileData)) {
    throw new Error('আপলোড করা ফাইলটি সঠিক নয়।');
  }

  const colRef = collection(db, SCH_COLLECTIONS.notices);
  const ref = existingId ? doc(colRef, existingId) : doc(colRef);
  await setDoc(
    ref,
    {
      id: ref.id,
      title: payload.title.trim(),
      contentBn: payload.contentBn.trim(),
      date: payload.date || todayDisplay(),
      pinned: Boolean(payload.pinned),
      fileData: payload.fileData || '',
      fileName: payload.fileName || '',
      fileType: payload.fileType || '',
      fileUrl: cleanUrl,
      createdAtMs: Date.now(),
    },
    { merge: Boolean(existingId) }
  );
}

export async function deleteScholarshipNoticeByAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, SCH_COLLECTIONS.notices, id));
}

/* ==================== SCHOLARSHIP WINNERS / RESULTS ==================== */

export async function fetchScholarshipWinners(): Promise<ScholarshipWinner[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.winners),
      orderBy('createdAtMs', 'desc'),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ScholarshipWinner), id: d.id }));
  } catch {
    return [];
  }
}

export async function lookupScholarshipResultByRoll(
  rollNo: string,
  year?: string
): Promise<ScholarshipWinner | null> {
  const cleanRoll = rollNo.trim().toUpperCase();
  if (!cleanRoll) return null;
  const all = await fetchScholarshipWinners();
  return (
    all.find((w) => {
      const matchRoll = w.rollNo.trim().toUpperCase() === cleanRoll;
      const matchYear = year ? w.year.trim() === year.trim() : true;
      return matchRoll && matchYear;
    }) || null
  );
}

export function generateScholarshipCertificateId(existingIds?: Set<string>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    const num = Math.floor(1000000 + Math.random() * 9000000); // 7-digit number
    const candidate = `SCSSP-${num}`;
    if (!existingIds || !existingIds.has(candidate)) {
      return candidate;
    }
  }
  const fallback = String(Date.now()).slice(-7).padStart(7, '0');
  return `SCSSP-${fallback}`;
}

async function collectExistingScholarshipCertIds(): Promise<Set<string>> {
  const ids = new Set<string>();
  try {
    const [wSnap, cSnap] = await Promise.all([
      getDocs(query(collection(db, SCH_COLLECTIONS.winners), limit(1000))),
      getDocs(query(collection(db, SCH_COLLECTIONS.courseScholarships), limit(1000))),
    ]);
    wSnap.docs.forEach((d) => {
      const cid = String((d.data() as ScholarshipWinner).certificateId || '').trim().toUpperCase();
      if (cid) ids.add(cid);
    });
    cSnap.docs.forEach((d) => {
      const cid = String((d.data() as CourseScholarshipWinner).certificateId || '').trim().toUpperCase();
      if (cid) ids.add(cid);
    });
  } catch {
    // Non-fatal; uniqueness check degrades gracefully
  }
  return ids;
}

export async function saveScholarshipWinnerByAdmin(
  payload: Omit<ScholarshipWinner, 'id' | 'createdAtMs'>,
  existingId?: string
): Promise<ScholarshipWinner> {
  const cleanRoll = payload.rollNo.trim().toUpperCase();
  if (!cleanRoll) throw new Error('রোল নম্বর লিখুন।');
  if (!payload.studentName.trim()) throw new Error('শিক্ষার্থীর নাম লিখুন।');
  if (!payload.year.trim()) throw new Error('পরীক্ষার সাল / ব্যাচ লিখুন।');
  if (!payload.scholarshipType.trim()) throw new Error('বৃত্তির ধরন লিখুন।');

  const requestedCertId = (payload.certificateId || '').trim().toUpperCase();
  let finalCertId = requestedCertId;
  if (!finalCertId) {
    const existingIds = await collectExistingScholarshipCertIds();
    finalCertId = generateScholarshipCertificateId(existingIds);
  }

  const colRef = collection(db, SCH_COLLECTIONS.winners);
  const ref = existingId ? doc(colRef, existingId) : doc(colRef);
  const saved: ScholarshipWinner = {
    id: ref.id,
    certificateId: finalCertId,
    rollNo: cleanRoll,
    studentName: payload.studentName.trim(),
    studentClass: payload.studentClass,
    year: payload.year.trim(),
    scholarshipType: payload.scholarshipType.trim(),
    schoolCode: (payload.schoolCode || '').trim().toUpperCase(),
    schoolName: (payload.schoolName || '').trim(),
    ...(payload.photoBase64 !== undefined ? { photoBase64: payload.photoBase64 } : {}),
    note: (payload.note || '').trim(),
    issuedAt: payload.issuedAt || todayDisplay(),
    createdAtMs: Date.now(),
  };

  await setDoc(ref, saved, { merge: Boolean(existingId) });
  return saved;
}

export async function attachScholarshipWinnerPhoto(
  id: string,
  photoBase64: string
): Promise<void> {
  if (!id || !photoBase64) return;
  await updateDoc(doc(db, SCH_COLLECTIONS.winners, id), { photoBase64 });
}

export async function deleteScholarshipWinnerByAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, SCH_COLLECTIONS.winners, id));
}

/* ==================== COURSE / BATCH SCHOLARSHIPS ==================== */

export async function fetchCourseScholarships(): Promise<CourseScholarshipWinner[]> {
  try {
    const q = query(
      collection(db, SCH_COLLECTIONS.courseScholarships),
      orderBy('createdAtMs', 'desc'),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as CourseScholarshipWinner),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function saveCourseScholarshipByAdmin(
  payload: Omit<CourseScholarshipWinner, 'id' | 'createdAtMs'>,
  existingId?: string
): Promise<CourseScholarshipWinner> {
  const cleanRoll = payload.rollNo.trim().toUpperCase();
  if (!payload.courseId) throw new Error('একটি ব্যাচ / কোর্স নির্বাচন করুন।');
  if (!cleanRoll) throw new Error('রোল নম্বর লিখুন।');
  if (!payload.studentName.trim()) throw new Error('শিক্ষার্থীর নাম লিখুন।');
  if (!payload.scholarshipType.trim()) throw new Error('বৃত্তির ধরন নির্বাচন করুন।');

  const requestedCertId = (payload.certificateId || '').trim().toUpperCase();
  let finalCertId = requestedCertId;
  if (!finalCertId) {
    const existingIds = await collectExistingScholarshipCertIds();
    finalCertId = generateScholarshipCertificateId(existingIds);
  }

  const colRef = collection(db, SCH_COLLECTIONS.courseScholarships);
  const ref = existingId ? doc(colRef, existingId) : doc(colRef);
  const saved: CourseScholarshipWinner = {
    id: ref.id,
    certificateId: finalCertId,
    ...(payload.studentClass ? { studentClass: payload.studentClass.trim() } : {}),
    courseId: payload.courseId,
    courseTitle: payload.courseTitle.trim(),
    batchName: payload.batchName.trim() || 'Batch 01',
    rollNo: cleanRoll,
    studentName: payload.studentName.trim(),
    institution: (payload.institution || '').trim(),
    phone: (payload.phone || '').trim(),
    ...(payload.photoBase64 !== undefined ? { photoBase64: payload.photoBase64 } : {}),
    year: payload.year.trim() || String(new Date().getFullYear()),
    scholarshipType: payload.scholarshipType.trim(),
    note: (payload.note || '').trim(),
    issuedAt: payload.issuedAt || todayDisplay(),
    createdAtMs: Date.now(),
  };

  await setDoc(ref, saved, { merge: Boolean(existingId) });
  return saved;
}

export async function attachCourseScholarshipPhoto(
  id: string,
  photoBase64: string
): Promise<void> {
  if (!id || !photoBase64) return;
  await updateDoc(doc(db, SCH_COLLECTIONS.courseScholarships, id), { photoBase64 });
}

export async function deleteCourseScholarshipByAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, SCH_COLLECTIONS.courseScholarships, id));
}

/* ==================== SCHOOL EMAILS & DIRECT PASSWORD RESET ==================== */

export function isSyntheticSchoolEmail(email?: string): boolean {
  return Boolean(email && email.toLowerCase().endsWith('@ssp-scholarship.local'));
}

export async function updateSchoolEmailByAdmin(
  uid: string,
  newEmail: string
): Promise<string> {
  const cleaned = newEmail.trim().toLowerCase();
  if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
    throw new Error('সঠিক ইমেইল ঠিকানা লিখুন।');
  }
  await updateDoc(doc(db, SCH_COLLECTIONS.schools, uid), {
    email: cleaned,
  });
  return cleaned;
}

export async function sendSchoolPasswordResetLink(
  identifier: string
): Promise<{ sentTo: string }> {
  const raw = identifier.trim();
  if (!raw) {
    throw new Error('নিবন্ধিত ইমেইল অথবা স্কুল কোড (SSP-XXXX) লিখুন।');
  }

  let targetEmail = '';
  if (raw.includes('@')) {
    targetEmail = raw.toLowerCase();
  } else {
    const upper = raw.toUpperCase();
    if (!upper.startsWith('SSP-')) {
      throw new Error(
        'অনুগ্রহ করে নিবন্ধিত ইমেইল অথবা স্কুল কোড (SSP-XXXX) দিন। আপনার অ্যাকাউন্ট এ ইমেইল যোগ করা না থাকলে অ্যাডমিনের সাথে যোগাযোগ করুন।'
      );
    }
    const idxSnap = await getDoc(doc(db, SCH_COLLECTIONS.loginIndex, upper)).catch(
      () => null
    );
    if (!idxSnap?.exists() || !idxSnap.data()?.authEmail) {
      throw new Error('এই স্কুল কোডে কোনো প্রতিষ্ঠানের অ্যাকাউন্ট পাওয়া যায়নি।');
    }
    targetEmail = String(idxSnap.data()!.authEmail).trim().toLowerCase();
  }

  if (!targetEmail.includes('@') || isSyntheticSchoolEmail(targetEmail)) {
    throw new Error(
      'আপনার অ্যাকাউন্ট এ ইমেইল যোগ করা না থাকলে অ্যাডমিনের সাথে যোগাযোগ করুন।'
    );
  }

  try {
    await sendPasswordResetEmail(auth, targetEmail);
    return { sentTo: targetEmail };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('user-not-found')) {
      throw new Error('এই ইমেইলে কোনো প্রতিষ্ঠানের অ্যাকাউন্ট পাওয়া যায়নি।');
    }
    if (msg.includes('invalid-email')) {
      throw new Error('ইমেইল ঠিকানাটি সঠিক নয়।');
    }
    if (msg.includes('too-many-requests')) {
      throw new Error('অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
    }
    throw new Error('পাসওয়ার্ড রিসেট লিংক পাঠানো যায়নি। আবার চেষ্টা করুন।');
  }
}
