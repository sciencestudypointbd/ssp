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
} from 'firebase/firestore';
import {
  DEFAULT_MENTORS,
  INITIAL_NOTES_AND_SUGGESTIONS,
  MentorDeleteRequest,
  MentorProfile,
  PROGRAMS,
} from '../data/siteData';
import { db } from './firebase';
import {
  deleteCourseInFirestore,
  deleteNoteInFirestore,
  fetchSiteConfigFromFirestore,
  updateSiteConfigInFirestore,
} from './firebaseService';
import {
  deleteCourseNoticeByAdmin,
  deleteExamByAdmin,
  PLATFORM_COLLECTIONS,
} from './platformService';

const DEFAULT_MENTOR_IDS = new Set(DEFAULT_MENTORS.map((m) => m.id));
const DEFAULT_COURSE_IDS = new Set(
  PROGRAMS.flatMap((p) => p.courses.map((c) => c.id))
);
const DEFAULT_NOTE_IDS = new Set(INITIAL_NOTES_AND_SUGGESTIONS.map((n) => n.id));

export const MENTOR_COLLECTIONS = {
  mentors: 'mentors',
  credentials: 'mentorCredentials',
  deleteRequests: 'mentorDeleteRequests',
} as const;

const MENTOR_SESSION_KEY = 'ssp_mentor_session_v1';

function normalizeUserId(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '');
}

function todayDisplay(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export interface MentorCredentialDoc {
  mentorId: string;
  userId: string;
  password: string;
  active: boolean;
}

export function getSavedMentorSession(): MentorProfile | null {
  try {
    const raw = sessionStorage.getItem(MENTOR_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MentorProfile;
  } catch {
    return null;
  }
}

export function saveMentorSession(mentor: MentorProfile | null): void {
  try {
    if (!mentor) {
      sessionStorage.removeItem(MENTOR_SESSION_KEY);
    } else {
      sessionStorage.setItem(MENTOR_SESSION_KEY, JSON.stringify(mentor));
    }
  } catch {
    // Ignore storage errors
  }
}

export async function fetchMentors(includeDefaults = true): Promise<MentorProfile[]> {
  try {
    const [snap, siteConfig] = await Promise.all([
      getDocs(
        query(
          collection(db, MENTOR_COLLECTIONS.mentors),
          orderBy('createdAtMs', 'asc'),
          limit(100)
        )
      ),
      fetchSiteConfigFromFirestore(),
    ]);
    const hiddenSet = new Set(siteConfig.hiddenMentorIds || []);
    const remote = snap.docs
      .map((d) => ({
        ...(d.data() as MentorProfile),
        id: d.id,
      }))
      .filter((m) => !hiddenSet.has(m.id));

    if (!includeDefaults) return remote;

    const remoteIds = new Set(remote.map((m) => m.id));
    const visibleDefaults = DEFAULT_MENTORS.filter(
      (d) => !hiddenSet.has(d.id) && !remoteIds.has(d.id)
    );
    return [...visibleDefaults, ...remote];
  } catch {
    return includeDefaults ? DEFAULT_MENTORS : [];
  }
}

export async function fetchMentorCredentialsForAdmin(): Promise<Record<string, MentorCredentialDoc>> {
  const map: Record<string, MentorCredentialDoc> = {};
  try {
    const snap = await getDocs(collection(db, MENTOR_COLLECTIONS.credentials));
    snap.docs.forEach((d) => {
      const data = d.data() as MentorCredentialDoc;
      if (data.mentorId) {
        map[data.mentorId] = data;
      }
    });
  } catch {
    // ignore
  }
  return map;
}

export async function saveMentorByAdmin(params: {
  id?: string;
  userId: string;
  password?: string;
  name: string;
  title: string;
  subject: string;
  bio: string;
  photoBase64: string;
  active: boolean;
  oldUserId?: string;
}): Promise<MentorProfile> {
  const cleanUserId = normalizeUserId(params.userId);
  if (!cleanUserId || cleanUserId.length < 3) {
    throw new Error('User ID কমপক্ষে ৩ অক্ষরের হতে হবে।');
  }
  if (!params.name.trim()) {
    throw new Error('মেন্টরের নাম লিখুন।');
  }
  if (!params.title.trim()) {
    throw new Error('মেন্টরের পদবি / টাইটেল লিখুন।');
  }
  if (!params.subject.trim()) {
    throw new Error('মেন্টরের সাবজেক্ট নির্ধারণ করুন।');
  }

  const colRef = collection(db, MENTOR_COLLECTIONS.mentors);
  const docRef = params.id ? doc(colRef, params.id) : doc(colRef);
  const isDefaultId = Boolean(params.id && DEFAULT_MENTOR_IDS.has(params.id));

  const profile: MentorProfile = {
    id: docRef.id,
    userId: cleanUserId,
    name: params.name.trim(),
    title: params.title.trim(),
    subject: params.subject.trim(),
    bio: params.bio.trim(),
    photoBase64: params.photoBase64 || '',
    active: params.active !== false,
    isDefault: isDefaultId,
    createdAtMs: Date.now(),
  };

  // Validate password when creating new mentor (optional when editing a default mentor)
  const existingCredSnap = await getDoc(
    doc(db, MENTOR_COLLECTIONS.credentials, cleanUserId)
  ).catch(() => null);
  const existingOldCredSnap = params.oldUserId
    ? await getDoc(
        doc(db, MENTOR_COLLECTIONS.credentials, normalizeUserId(params.oldUserId))
      ).catch(() => null)
    : null;

  const finalPassword = (params.password || '').trim()
    || (existingCredSnap?.data() as MentorCredentialDoc | undefined)?.password
    || (existingOldCredSnap?.data() as MentorCredentialDoc | undefined)?.password
    || '';

  if (!isDefaultId && finalPassword.length < 4) {
    throw new Error('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
  }
  if (isDefaultId && (params.password || '').trim().length > 0 && finalPassword.length < 4) {
    throw new Error('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
  }

  await setDoc(docRef, profile, { merge: Boolean(params.id) });

  // Ensure edited default mentor isn't hidden
  if (isDefaultId) {
    const siteConfig = await fetchSiteConfigFromFirestore();
    if (siteConfig.hiddenMentorIds.includes(docRef.id)) {
      await updateSiteConfigInFirestore({
        hiddenMentorIds: siteConfig.hiddenMentorIds.filter((id) => id !== docRef.id),
      });
    }
  }

  // Clean up old credential key if User ID changed
  if (params.oldUserId && normalizeUserId(params.oldUserId) !== cleanUserId) {
    await deleteDoc(
      doc(db, MENTOR_COLLECTIONS.credentials, normalizeUserId(params.oldUserId))
    ).catch(() => {});
  }

  if (finalPassword.length >= 4) {
    await setDoc(doc(db, MENTOR_COLLECTIONS.credentials, cleanUserId), {
      mentorId: docRef.id,
      userId: cleanUserId,
      password: finalPassword,
      active: profile.active,
    });
  }

  return profile;
}

export async function deleteMentorByAdmin(mentor: MentorProfile): Promise<void> {
  if (DEFAULT_MENTOR_IDS.has(mentor.id)) {
    const siteConfig = await fetchSiteConfigFromFirestore();
    if (!siteConfig.hiddenMentorIds.includes(mentor.id)) {
      await updateSiteConfigInFirestore({
        hiddenMentorIds: [...siteConfig.hiddenMentorIds, mentor.id],
      });
    }
  }
  await deleteDoc(doc(db, MENTOR_COLLECTIONS.mentors, mentor.id)).catch(() => {});
  await deleteDoc(
    doc(db, MENTOR_COLLECTIONS.credentials, normalizeUserId(mentor.userId))
  ).catch(() => {});
}

export async function loginMentorWithCredentials(
  userId: string,
  password: string
): Promise<MentorProfile> {
  const cleanId = normalizeUserId(userId);
  if (!cleanId || !password.trim()) {
    throw new Error('User ID এবং Password লিখুন।');
  }

  const credSnap = await getDoc(doc(db, MENTOR_COLLECTIONS.credentials, cleanId));
  if (!credSnap.exists()) {
    throw new Error('User ID অথবা Password সঠিক নয়।');
  }
  const cred = credSnap.data() as MentorCredentialDoc;
  if (!cred.active) {
    throw new Error('এই মেন্টর অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয় করা হয়েছে।');
  }
  if (cred.password !== password.trim()) {
    throw new Error('User ID অথবা Password সঠিক নয়।');
  }

  const mentorSnap = await getDoc(doc(db, MENTOR_COLLECTIONS.mentors, cred.mentorId));
  if (!mentorSnap.exists()) {
    throw new Error('মেন্টর প্রোফাইল পাওয়া যায়নি।');
  }
  const mentor = { ...(mentorSnap.data() as MentorProfile), id: mentorSnap.id };
  if (!mentor.active) {
    throw new Error('এই মেন্টর অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয় করা হয়েছে।');
  }
  saveMentorSession(mentor);
  return mentor;
}

function getMentorTargetCollection(targetType: MentorDeleteRequest['targetType']): string {
  switch (targetType) {
    case 'exam':
      return PLATFORM_COLLECTIONS.exams;
    case 'courseNotice':
      return PLATFORM_COLLECTIONS.courseNotices;
    case 'course':
      return 'courses';
    case 'note':
      return 'notes';
  }
}

export async function requestMentorItemDelete(params: {
  mentor: MentorProfile;
  targetType: MentorDeleteRequest['targetType'];
  targetId: string;
  targetTitle: string;
}): Promise<MentorDeleteRequest> {
  const ref = doc(collection(db, MENTOR_COLLECTIONS.deleteRequests));
  const reqDoc: MentorDeleteRequest = {
    id: ref.id,
    mentorId: params.mentor.id,
    mentorName: params.mentor.name,
    mentorSubject: params.mentor.subject,
    targetType: params.targetType,
    targetId: params.targetId,
    targetTitle: params.targetTitle,
    status: 'pending',
    requestedAt: todayDisplay(),
    createdAtMs: Date.now(),
  };

  await setDoc(ref, reqDoc);

  // Mark item as pendingDelete so Mentor immediately sees Pending Delete badge
  const targetCol = getMentorTargetCollection(params.targetType);
  await updateDoc(doc(db, targetCol, params.targetId), {
    pendingDelete: true,
    createdByMentorId: params.mentor.id,
  }).catch(() => {});

  return reqDoc;
}

export async function fetchMentorDeleteRequests(): Promise<MentorDeleteRequest[]> {
  try {
    const q = query(
      collection(db, MENTOR_COLLECTIONS.deleteRequests),
      orderBy('createdAtMs', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as MentorDeleteRequest),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function reviewMentorDeleteRequestByAdmin(
  reqItem: MentorDeleteRequest,
  decision: 'approved' | 'rejected'
): Promise<void> {
  if (decision === 'approved') {
    if (reqItem.targetType === 'exam') {
      await deleteExamByAdmin(reqItem.targetId).catch(() => {});
    } else if (reqItem.targetType === 'courseNotice') {
      await deleteCourseNoticeByAdmin(reqItem.targetId).catch(() => {});
    } else if (reqItem.targetType === 'course') {
      if (DEFAULT_COURSE_IDS.has(reqItem.targetId)) {
        const siteConfig = await fetchSiteConfigFromFirestore();
        if (!siteConfig.hiddenCourseIds.includes(reqItem.targetId)) {
          await updateSiteConfigInFirestore({
            hiddenCourseIds: [...siteConfig.hiddenCourseIds, reqItem.targetId],
          });
        }
      }
      await deleteCourseInFirestore(reqItem.targetId).catch(() => {});
    } else if (reqItem.targetType === 'note') {
      if (DEFAULT_NOTE_IDS.has(reqItem.targetId)) {
        const siteConfig = await fetchSiteConfigFromFirestore();
        if (!siteConfig.hiddenNoteIds.includes(reqItem.targetId)) {
          await updateSiteConfigInFirestore({
            hiddenNoteIds: [...siteConfig.hiddenNoteIds, reqItem.targetId],
          });
        }
      }
      await deleteNoteInFirestore(reqItem.targetId).catch(() => {});
    }
  } else {
    const targetCol = getMentorTargetCollection(reqItem.targetType);
    await updateDoc(doc(db, targetCol, reqItem.targetId), {
      pendingDelete: false,
    }).catch(() => {});
  }

  await updateDoc(doc(db, MENTOR_COLLECTIONS.deleteRequests, reqItem.id), {
    status: decision,
    reviewedAt: todayDisplay(),
  });
}
