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
} from 'firebase/firestore';
import {
  AdmissionRecord,
  CourseItem,
  NoteOrSuggestionItem,
  NoticeItem,
  PresentationItem,
  ProgramId,
  SavedRegistration,
} from '../data/siteData';
import { db, formatFirestoreError, OperationType } from './firebase';

export const MAX_PHOTO_BYTES = 60 * 1024; // 60 KB strict limit
export const MAX_PDF_BYTES = 700 * 1024; // 700 KB raw (~933 KB Base64, fits inside 1MB Firestore doc)

export const COLLECTIONS = {
  notices: 'notices',
  presentations: 'presentations',
  notes: 'notes',
  courses: 'courses',
  registrations: 'registrations',
  admissions: 'admissions',
  phoneIndex: 'phoneIndex',
  counters: 'counters',
  settings: 'settings',
} as const;

export interface SiteConfig {
  pinnedPresentationIds: string[];
  hiddenNoteIds: string[];
  hiddenCourseIds: string[];
  hiddenMentorIds: string[];
  hiddenExamCategoryIds?: string[];
  scholarshipExamEnabled?: boolean;
  adminSignatureBase64?: string;
  controllerSignatureBase64?: string;
  coordinatorSignatureBase64?: string;
  directorSignatureBase64?: string;
}

export function cleanBdPhone(raw: string): string {
  const compact = raw.replace(/[\s-]+/g, '');
  if (compact.startsWith('+88')) {
    return compact.slice(3);
  }
  return compact;
}

export function isValidBdPhone(raw: string): boolean {
  return /^01[3-9]\d{8}$/.test(cleanBdPhone(raw));
}

export function normalizePhone(raw: string): string {
  const cleaned = cleanBdPhone(raw);
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return digits.slice(2); // 01XXXXXXXXX
  }
  if (digits.startsWith('88') && digits.length === 12) {
    return digits.slice(2);
  }
  return digits;
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getBase64ByteSize(dataUrl: string): number {
  const base64Part = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const padding = base64Part.endsWith('==')
    ? 2
    : base64Part.endsWith('=')
    ? 1
    : 0;
  return Math.max(0, Math.floor((base64Part.length * 3) / 4) - padding);
}

/**
 * Validates and compresses any uploaded student photo to strictly <= 60 KB Base64 JPEG.
 * Automatically resizes large photos and reports whether compression occurred.
 */
export async function compressImageToMax60KB(file: File): Promise<{
  dataUrl: string;
  sizeBytes: number;
  originalBytes: number;
  wasResized: boolean;
}> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('শুধুমাত্র JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে।');
  }

  const originalBytes = file.size;

  // Read original file as Data URL
  const originalDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.readAsDataURL(file);
  });

  if (originalBytes <= MAX_PHOTO_BYTES) {
    const actualBytes = getBase64ByteSize(originalDataUrl);
    if (actualBytes <= MAX_PHOTO_BYTES) {
      return {
        dataUrl: originalDataUrl,
        sizeBytes: actualBytes,
        originalBytes,
        wasResized: false,
      };
    }
  }

  // Load image into canvas for auto-resize & iterative compression
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('সঠিক ইমেজ ফাইল নির্বাচন করুন।'));
    element.src = originalDataUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ব্রাউজার ইমেজ রিসাইজ সমর্থন করছে না।');
  }

  const maxDims = [600, 480, 400, 320, 260, 220];
  const qualities = [0.82, 0.72, 0.62, 0.52, 0.42, 0.34];

  for (const maxDim of maxDims) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;

    // White background so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const q of qualities) {
      const candidate = canvas.toDataURL('image/jpeg', q);
      const bytes = getBase64ByteSize(candidate);
      if (bytes <= MAX_PHOTO_BYTES) {
        return {
          dataUrl: candidate,
          sizeBytes: bytes,
          originalBytes,
          wasResized: true,
        };
      }
    }
  }

  throw new Error(
    'ছবিটি ৬০ কেবির নিচে আনা সম্ভব হয়নি। অনুগ্রহ করে আরও ছোট একটি পাসপোর্ট সাইজ ছবি নির্বাচন করুন।'
  );
}

/**
 * Compresses signature images while preserving full alpha transparency (PNG/WEBP).
 * Never fills the canvas with white.
 */
export async function compressSignatureToMax60KB(file: File): Promise<{
  dataUrl: string;
  sizeBytes: number;
  originalBytes: number;
  wasResized: boolean;
}> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('শুধুমাত্র JPG, PNG অথবা WEBP স্বাক্ষর আপলোড করা যাবে।');
  }

  const originalBytes = file.size;
  const originalDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('স্বাক্ষর ফাইল পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.readAsDataURL(file);
  });

  if (originalBytes <= MAX_PHOTO_BYTES) {
    const actualBytes = getBase64ByteSize(originalDataUrl);
    if (actualBytes <= MAX_PHOTO_BYTES) {
      return {
        dataUrl: originalDataUrl,
        sizeBytes: actualBytes,
        originalBytes,
        wasResized: false,
      };
    }
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('সঠিক স্বাক্ষর ইমেজ নির্বাচন করুন।'));
    element.src = originalDataUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ব্রাউজার ইমেজ রিসাইজ সমর্থন করছে না।');
  }

  const maxDims = [600, 480, 380, 300, 240];
  const qualities = [0.9, 0.8, 0.68, 0.56, 0.44];

  for (const maxDim of maxDims) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;

    // Keep transparent background (never paint white)
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer lossless PNG first if it fits
    const pngCandidate = canvas.toDataURL('image/png');
    const pngBytes = getBase64ByteSize(pngCandidate);
    if (pngBytes <= MAX_PHOTO_BYTES) {
      return {
        dataUrl: pngCandidate,
        sizeBytes: pngBytes,
        originalBytes,
        wasResized: true,
      };
    }

    // Fallback to transparent WEBP compression
    for (const q of qualities) {
      const webpCandidate = canvas.toDataURL('image/webp', q);
      if (webpCandidate.startsWith('data:image/webp')) {
        const bytes = getBase64ByteSize(webpCandidate);
        if (bytes <= MAX_PHOTO_BYTES) {
          return {
            dataUrl: webpCandidate,
            sizeBytes: bytes,
            originalBytes,
            wasResized: true,
          };
        }
      }
    }
  }

  throw new Error(
    'স্বাক্ষরটি ৬০ কেবির নিচে আনা সম্ভব হয়নি। অনুগ্রহ করে আরও ছোট একটি স্বচ্ছ PNG স্বাক্ষর নির্বাচন করুন।'
  );
}

/* ==================== PDF HELPERS (Upload Base64 <= 700KB & Safe Links) ==================== */

export function isSafePdfDataUrl(dataUrl?: string): boolean {
  return Boolean(dataUrl && dataUrl.startsWith('data:application/pdf;base64,'));
}

export async function fileToPdfBase64(file: File): Promise<{
  dataUrl: string;
  fileName: string;
  sizeBytes: number;
}> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('শুধুমাত্র PDF (.pdf) ফাইল আপলোড করা যাবে।');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(
      `PDF ফাইলটি অনেক বড় (${(file.size / 1024).toFixed(
        0
      )} KB)। সরাসরি আপলোডের সর্বোচ্চ সীমা 700 KB। বড় PDF হলে Google Drive-এ আপলোড করে লিংক দিন।`
    );
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('PDF ফাইল পড়া যায়নি।'));
    reader.readAsDataURL(file);
  });
  if (!isSafePdfDataUrl(dataUrl)) {
    throw new Error('সঠিক PDF ফাইল নির্বাচন করুন।');
  }
  return {
    dataUrl,
    fileName: file.name,
    sizeBytes: file.size,
  };
}

/**
 * Converts Google Drive sharing links to embeddable `/preview` URLs.
 * Rejects any non-http/https scheme to prevent unsafe navigation.
 */
export function getPdfEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl || !isSafeHttpUrl(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  const driveFileMatch = trimmed.match(
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/
  );
  if (driveFileMatch) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }
  const driveOpenMatch = trimmed.match(
    /drive\.google\.com\/open\?[^#]*id=([a-zA-Z0-9_-]+)/
  );
  if (driveOpenMatch) {
    return `https://drive.google.com/file/d/${driveOpenMatch[1]}/preview`;
  }
  return trimmed;
}

export function pdfDataUrlToBlobUrl(dataUrl: string): string | null {
  if (!isSafePdfDataUrl(dataUrl)) return null;
  try {
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export function downloadPdfFile(params: {
  pdfData?: string;
  pdfUrl?: string;
  pdfName?: string;
}): void {
  const filename = params.pdfName?.trim() || 'SSP_Document.pdf';
  if (params.pdfData && isSafePdfDataUrl(params.pdfData)) {
    const blobUrl = pdfDataUrlToBlobUrl(params.pdfData);
    if (!blobUrl) return;
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    return;
  }
  if (params.pdfUrl && isSafeHttpUrl(params.pdfUrl)) {
    const link = document.createElement('a');
    link.href = params.pdfUrl.trim();
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

/* ==================== SITE CONFIG (Pins & Hidden Default Notes) ==================== */

export async function fetchSiteConfigFromFirestore(): Promise<SiteConfig> {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.settings, 'siteConfig'));
    if (!snap.exists()) {
      return {
        pinnedPresentationIds: [],
        hiddenNoteIds: [],
        hiddenCourseIds: [],
        hiddenMentorIds: [],
        hiddenExamCategoryIds: [],
        scholarshipExamEnabled: false,
        adminSignatureBase64: '',
        controllerSignatureBase64: '',
        coordinatorSignatureBase64: '',
        directorSignatureBase64: '',
      };
    }
    const data = snap.data();
    return {
      pinnedPresentationIds: Array.isArray(data.pinnedPresentationIds)
        ? data.pinnedPresentationIds.map(String)
        : [],
      hiddenNoteIds: Array.isArray(data.hiddenNoteIds)
        ? data.hiddenNoteIds.map(String)
        : [],
      hiddenCourseIds: Array.isArray(data.hiddenCourseIds)
        ? data.hiddenCourseIds.map(String)
        : [],
      hiddenMentorIds: Array.isArray(data.hiddenMentorIds)
        ? data.hiddenMentorIds.map(String)
        : [],
      hiddenExamCategoryIds: Array.isArray(data.hiddenExamCategoryIds)
        ? data.hiddenExamCategoryIds.map(String)
        : [],
      scholarshipExamEnabled: Boolean(data.scholarshipExamEnabled),
      adminSignatureBase64:
        typeof data.adminSignatureBase64 === 'string'
          ? data.adminSignatureBase64
          : '',
      controllerSignatureBase64:
        typeof data.controllerSignatureBase64 === 'string'
          ? data.controllerSignatureBase64
          : '',
      coordinatorSignatureBase64:
        typeof data.coordinatorSignatureBase64 === 'string'
          ? data.coordinatorSignatureBase64
          : '',
      directorSignatureBase64:
        typeof data.directorSignatureBase64 === 'string'
          ? data.directorSignatureBase64
          : '',
    };
  } catch {
    return {
      pinnedPresentationIds: [],
      hiddenNoteIds: [],
      hiddenCourseIds: [],
      hiddenMentorIds: [],
      hiddenExamCategoryIds: [],
      scholarshipExamEnabled: false,
      adminSignatureBase64: '',
      controllerSignatureBase64: '',
      coordinatorSignatureBase64: '',
      directorSignatureBase64: '',
    };
  }
}

export async function updateSiteConfigInFirestore(
  partial: Partial<SiteConfig>
): Promise<void> {
  try {
    await setDoc(
      doc(db, COLLECTIONS.settings, 'siteConfig'),
      { ...partial, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.WRITE,
        `${COLLECTIONS.settings}/siteConfig`
      )
    );
  }
}

/* ==================== PUBLIC READERS ==================== */

export async function fetchNoticesFromFirestore(): Promise<NoticeItem[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.notices),
      orderBy('createdAtMs', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<NoticeItem, 'id'>),
      id: d.id,
    }));
  } catch (err) {
    console.warn(formatFirestoreError(err, OperationType.LIST, COLLECTIONS.notices));
    return [];
  }
}

export async function fetchPresentationsFromFirestore(): Promise<PresentationItem[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.presentations),
      orderBy('createdAtMs', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<PresentationItem, 'id'>),
      id: d.id,
    }));
  } catch (err) {
    console.warn(
      formatFirestoreError(err, OperationType.LIST, COLLECTIONS.presentations)
    );
    return [];
  }
}

export async function fetchNotesFromFirestore(): Promise<NoteOrSuggestionItem[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.notes),
      orderBy('createdAtMs', 'desc'),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<NoteOrSuggestionItem, 'id'>),
      id: d.id,
    }));
  } catch (err) {
    console.warn(formatFirestoreError(err, OperationType.LIST, COLLECTIONS.notes));
    return [];
  }
}

/* ==================== ADMIN CRUD: NOTICES ==================== */

export async function saveNoticeInFirestore(
  notice: Omit<NoticeItem, 'id'>,
  existingId?: string
): Promise<NoticeItem> {
  if (notice.pdfUrl && !isSafeHttpUrl(notice.pdfUrl)) {
    throw new Error('PDF লিংকের জন্য সঠিক https:// বা http:// URL দিন।');
  }
  if (notice.pdfData && !isSafePdfDataUrl(notice.pdfData)) {
    throw new Error('সঠিক PDF ফাইল নির্বাচন করুন।');
  }

  const payload = {
    title: notice.title.trim(),
    bnTitle: notice.bnTitle.trim(),
    category: notice.category,
    date: notice.date.trim(),
    contentBn: notice.contentBn.trim(),
    author: notice.author.trim() || 'Md. Nazmul Huda',
    isIntro: Boolean(notice.isIntro),
    published: notice.published !== false,
    pinned: Boolean(notice.pinned),
    pdfUrl: (notice.pdfUrl || '').trim(),
    pdfData: notice.pdfData || '',
    pdfName: (notice.pdfName || '').trim(),
    createdAtMs: notice.createdAtMs || Date.now(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await setDoc(doc(db, COLLECTIONS.notices, existingId), payload, {
        merge: true,
      });
      return { ...notice, ...payload, id: existingId };
    }
    const docRef = await addDoc(collection(db, COLLECTIONS.notices), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { ...notice, ...payload, id: docRef.id };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        `${COLLECTIONS.notices}/${existingId || ''}`
      )
    );
  }
}

export async function toggleNoticePinInFirestore(
  id: string,
  pinned: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, COLLECTIONS.notices, id), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.UPDATE, `${COLLECTIONS.notices}/${id}`)
    );
  }
}

export async function deleteNoticeInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.notices, id));
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.notices}/${id}`)
    );
  }
}

/* ==================== ADMIN CRUD: PRESENTATIONS ==================== */

export async function savePresentationInFirestore(
  item: Omit<PresentationItem, 'id'>,
  existingId?: string
): Promise<PresentationItem> {
  if (item.source === 'link' && item.externalUrl && !isSafeHttpUrl(item.externalUrl)) {
    throw new Error('শুধুমাত্র সঠিক http:// বা https:// লিংক যুক্ত করুন।');
  }

  const payload = {
    title: item.title.trim(),
    bnTitle: (item.bnTitle || item.title).trim(),
    topic: item.topic,
    topicBn: item.topicBn,
    level: item.level.trim() || 'SSC & HSC',
    summary: item.summary.trim(),
    date: item.date.trim(),
    source: item.source,
    htmlContent: item.source === 'html-upload' ? item.htmlContent || '' : '',
    externalUrl: item.source === 'link' ? (item.externalUrl || '').trim() : '',
    pinned: Boolean(item.pinned),
    createdAtMs: item.createdAtMs || Date.now(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await setDoc(doc(db, COLLECTIONS.presentations, existingId), payload, {
        merge: true,
      });
      return { ...item, ...payload, id: existingId };
    }
    const docRef = await addDoc(collection(db, COLLECTIONS.presentations), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { ...item, ...payload, id: docRef.id };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        `${COLLECTIONS.presentations}/${existingId || ''}`
      )
    );
  }
}

export async function deletePresentationInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.presentations, id));
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${COLLECTIONS.presentations}/${id}`
      )
    );
  }
}

/* ==================== ADMIN CRUD: NOTES & SUGGESTIONS ==================== */

export async function saveNoteInFirestore(
  item: Omit<NoteOrSuggestionItem, 'id'>,
  existingId?: string
): Promise<NoteOrSuggestionItem> {
  if (item.pdfUrl && !isSafeHttpUrl(item.pdfUrl)) {
    throw new Error('PDF লিংকের জন্য সঠিক https:// বা http:// URL দিন।');
  }
  if (item.pdfData && !isSafePdfDataUrl(item.pdfData)) {
    throw new Error('সঠিক PDF ফাইল নির্বাচন করুন।');
  }

  const isPaid = Boolean(item.isPaid);
  const price = isPaid ? Math.max(0, Number(item.price || 0)) : 0;
  const cleanPdfUrl = (item.pdfUrl || '').trim();
  const cleanPdfData = item.pdfData || '';
  const cleanPdfName = (item.pdfName || '').trim();
  const suppliedPdf = Boolean(cleanPdfUrl || cleanPdfData);
  const hasPdf = suppliedPdf || Boolean(item.hasPdf);

  // SECURITY: Never store real PDF URL/data for Paid notes in the public `notes` collection
  const publicPayload = {
    kind: item.kind,
    category: item.category,
    title: item.title.trim(),
    bnTitle: (item.bnTitle || item.title).trim(),
    level: item.level.trim(),
    date: item.date.trim(),
    summary: item.summary.trim(),
    points: item.points.map((p) => p.trim()).filter(Boolean),
    tipBn: item.tipBn.trim(),
    pdfUrl: isPaid ? '' : cleanPdfUrl,
    pdfData: isPaid ? '' : cleanPdfData,
    pdfName: isPaid ? '' : cleanPdfName,
    hasPdf,
    isPaid,
    price,
    published: item.published !== false,
    ...(item.createdByMentorId ? { createdByMentorId: item.createdByMentorId } : {}),
    ...(item.createdByMentorName ? { createdByMentorName: item.createdByMentorName } : {}),
    ...(item.pendingDelete !== undefined ? { pendingDelete: item.pendingDelete } : {}),
    createdAtMs: item.createdAtMs || Date.now(),
    updatedAt: serverTimestamp(),
  };

  try {
    let targetId = existingId;
    if (targetId) {
      await setDoc(doc(db, COLLECTIONS.notes, targetId), publicPayload, {
        merge: true,
      });
    } else {
      const docRef = await addDoc(collection(db, COLLECTIONS.notes), {
        ...publicPayload,
        createdAt: serverTimestamp(),
      });
      targetId = docRef.id;
    }

    if (isPaid && suppliedPdf) {
      await setDoc(doc(db, 'protectedNotes', targetId), {
        noteId: targetId,
        pdfUrl: cleanPdfData ? '' : cleanPdfUrl,
        pdfData: cleanPdfData,
        pdfName: cleanPdfName,
        ...(item.createdByMentorId ? { updatedByMentorId: item.createdByMentorId } : {}),
        updatedAtMs: Date.now(),
      });
    } else if (!isPaid) {
      // Remove any stale protected asset if switched back to Free
      await deleteDoc(doc(db, 'protectedNotes', targetId)).catch(() => {});
    }

    return {
      ...item,
      ...publicPayload,
      pdfUrl: isPaid ? cleanPdfUrl : publicPayload.pdfUrl,
      pdfData: isPaid ? cleanPdfData : publicPayload.pdfData,
      pdfName: isPaid ? cleanPdfName : publicPayload.pdfName,
      id: targetId,
    };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        `${COLLECTIONS.notes}/${existingId || ''}`
      )
    );
  }
}

export async function deleteNoteInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.notes, id));
    await deleteDoc(doc(db, 'protectedNotes', id)).catch(() => {});
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.notes}/${id}`)
    );
  }
}

/* ==================== COURSES CRUD (Add / Edit Default & Custom / Delete) ==================== */

export async function fetchCoursesFromFirestore(): Promise<CourseItem[]> {
  try {
    const q = query(collection(db, COLLECTIONS.courses), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<CourseItem, 'id'>),
      id: d.id,
    }));
  } catch {
    return [];
  }
}

export async function saveCourseInFirestore(
  item: Omit<CourseItem, 'id'>,
  existingId?: string
): Promise<CourseItem> {
  const payload: Omit<CourseItem, 'id'> & { updatedAt: ReturnType<typeof serverTimestamp> } = {
    programId: item.programId,
    programTitle: item.programTitle.trim(),
    ...(item.academicClass ? { academicClass: item.academicClass } : {}),
    ...(item.subject !== undefined ? { subject: item.subject.trim() } : {}),
    ...(item.batchName !== undefined ? { batchName: item.batchName.trim() } : {}),
    title: item.title.trim(),
    bnTitle: (item.bnTitle || item.title).trim(),
    code: item.code.trim(),
    summary: item.summary.trim(),
    bnSummary: (item.bnSummary || item.summary).trim(),
    topics: Array.isArray(item.topics)
      ? item.topics.map((t) => t.trim()).filter(Boolean)
      : [],
    focus: item.focus.trim(),
    medium: item.medium.trim() || 'Bangla & English',
    isPaid: Boolean(item.isPaid),
    price: item.isPaid ? Math.max(0, Number(item.price || 0)) : 0,
    pinned: Boolean(item.pinned),
    published: item.published !== false,
    ...(item.createdByMentorId ? { createdByMentorId: item.createdByMentorId } : {}),
    ...(item.createdByMentorName ? { createdByMentorName: item.createdByMentorName } : {}),
    ...(item.pendingDelete !== undefined ? { pendingDelete: item.pendingDelete } : {}),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await setDoc(doc(db, COLLECTIONS.courses, existingId), payload, {
        merge: true,
      });
      return { ...item, ...payload, id: existingId };
    }
    const docRef = await addDoc(collection(db, COLLECTIONS.courses), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { ...item, ...payload, id: docRef.id };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        existingId ? OperationType.UPDATE : OperationType.CREATE,
        `${COLLECTIONS.courses}/${existingId || ''}`
      )
    );
  }
}

export async function deleteCourseInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.courses, id));
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.courses}/${id}`)
    );
  }
}

/* ==================== REGISTRATION TRANSACTION (Duplicate Check + Auto ID) ==================== */

export interface RegistrationTransactionResult {
  duplicate: boolean;
  existingRegNo?: string;
  record?: SavedRegistration;
}

function generateRegNoCandidate(): string {
  // 7 digits starting with 20 (e.g. REG-2034567)
  const suffix = Math.floor(Math.random() * 100000)
    .toString()
    .padStart(5, '0');
  return `REG-20${suffix}`;
}

function generateAdmissionRollCandidate(): string {
  // 5 digits strictly between 10000 and 99999 (never starts with 0 or 00, e.g. SSP-63245)
  const num = 10000 + Math.floor(Math.random() * 90000);
  return `SSP-${num}`;
}

/**
 * Checks if the normalized phone number already exists in Firestore `phoneIndex`.
 * If it exists, returns the old Registration Number without creating a duplicate.
 * Otherwise, atomically generates a unique 7-digit ID starting with 20 (`REG-20xxxxx`).
 */
export async function registerStudentWithTransaction(
  input: Omit<SavedRegistration, 'refId' | 'docId' | 'createdAtMs'>
): Promise<RegistrationTransactionResult> {
  const phoneKey = cleanBdPhone(input.phone);
  if (!/^01[3-9]\d{8}$/.test(phoneKey)) {
    throw new Error(
      'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678 অথবা +8801712345678)।'
    );
  }

  const compositePhoneKey = `${phoneKey}__${input.programId}`;
  const compositePhoneRef = doc(db, COLLECTIONS.phoneIndex, compositePhoneKey);
  const legacyPhoneRef = doc(db, COLLECTIONS.phoneIndex, phoneKey);

  try {
    return await runTransaction(db, async (tx) => {
      // 1. Check composite phone+program index
      const existingCompositeSnap = await tx.get(compositePhoneRef);
      if (existingCompositeSnap.exists()) {
        const existingData = existingCompositeSnap.data();
        return {
          duplicate: true,
          existingRegNo: String(existingData.regNo || ''),
        };
      }

      // 2. Check legacy phone-only index: block ONLY if it belongs to the SAME program
      const legacyPhoneSnap = await tx.get(legacyPhoneRef);
      if (legacyPhoneSnap.exists()) {
        const legacyRegNo = String(legacyPhoneSnap.data()?.regNo || '');
        if (legacyRegNo) {
          const legacyRegSnap = await tx.get(
            doc(db, COLLECTIONS.registrations, legacyRegNo)
          );
          if (
            legacyRegSnap.exists() &&
            legacyRegSnap.data()?.programId === input.programId
          ) {
            return {
              duplicate: true,
              existingRegNo: legacyRegNo,
            };
          }
        }
      }

      // 3. Find an unused unique REG-20xxxxx document ID atomically (no counter write required)
      let regNo = '';
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const candidate = generateRegNoCandidate();
        const candidateRef = doc(db, COLLECTIONS.registrations, candidate);
        const snap = await tx.get(candidateRef);
        if (!snap.exists()) {
          regNo = candidate;
          break;
        }
      }
      if (!regNo) {
        throw new Error('ইউনিক রেজিস্ট্রেশন নম্বর তৈরি করা যায়নি। আবার চেষ্টা করুন।');
      }

      const nowMs = Date.now();
      const regDocRef = doc(db, COLLECTIONS.registrations, regNo);
      const savedRecord: SavedRegistration = {
        ...input,
        refId: regNo,
        docId: regNo,
        phone: phoneKey,
        subjects: Array.isArray(input.subjects) ? input.subjects : [],
        createdAtMs: nowMs,
      };

      tx.set(compositePhoneRef, {
        regNo,
        programId: input.programId,
        createdAtMs: nowMs,
      });
      tx.set(regDocRef, {
        ...savedRecord,
        createdAt: serverTimestamp(),
      });

      return {
        duplicate: false,
        record: savedRecord,
      };
    });
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.WRITE, COLLECTIONS.registrations)
    );
  }
}

/**
 * Single-document lookup by exact Registration No inside Firestore.
 */
export async function verifyRegistrationFromFirestore(regNo: string): Promise<{
  found: boolean;
  registration?: SavedRegistration;
  existingAdmission?: { status: 'Pending' | 'Confirmed'; rollNo: string; subClass?: string };
}> {
  const cleaned = regNo.trim().toUpperCase();
  if (!cleaned) return { found: false };

  try {
    const regSnap = await getDoc(doc(db, COLLECTIONS.registrations, cleaned));
    if (!regSnap.exists()) {
      return { found: false };
    }
    const data = regSnap.data() as SavedRegistration;
    const registration: SavedRegistration = {
      ...data,
      refId: data.refId || cleaned,
      docId: regSnap.id,
      programId: (data.programId || 'hsc') as ProgramId,
      subjects: Array.isArray(data.subjects) ? data.subjects : [],
    };

    let existingAdmission:
      | { status: 'Pending' | 'Confirmed'; rollNo: string; subClass?: string }
      | undefined;
    try {
      const admSnap = await getDoc(doc(db, COLLECTIONS.admissions, cleaned));
      if (admSnap.exists()) {
        const admData = admSnap.data();
        existingAdmission = {
          status: admData.status === 'Confirmed' ? 'Confirmed' : 'Pending',
          rollNo: String(admData.rollNo || 'PENDING'),
          ...(admData.subClass ? { subClass: String(admData.subClass) } : {}),
        };
      }
    } catch {
      // Ignore if admission doc is restricted from public read
    }

    return { found: true, registration, existingAdmission };
  } catch {
    return { found: false };
  }
}

/* ==================== ADMISSIONS: PENDING SUBMIT & ADMIN APPROVE ==================== */

export async function savePendingAdmissionInFirestore(
  record: AdmissionRecord
): Promise<AdmissionRecord> {
  const regKey = record.regNo.trim().toUpperCase();
  if (record.photoBase64) {
    const photoBytes = getBase64ByteSize(record.photoBase64);
    if (photoBytes > MAX_PHOTO_BYTES) {
      throw new Error('ছবির আকার অবশ্যই ৬০ কেবির মধ্যে হতে হবে।');
    }
  }

  const nowMs = Date.now();
  const payload: AdmissionRecord = {
    ...record,
    regNo: regKey,
    docId: regKey,
    rollNo: 'PENDING',
    status: 'Pending',
    createdAtMs: nowMs,
  };

  const admissionRef = doc(db, COLLECTIONS.admissions, regKey);
  try {
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(admissionRef);
      if (existing.exists()) {
        throw new Error(
          'এই রেজিস্ট্রেশন নম্বর দিয়ে ইতিমধ্যেই একটি ভর্তির আবেদন জমা আছে। অ্যাডমিন কর্তৃক ডিলিট করা না হলে পুনরায় আবেদন করা যাবে না।'
        );
      }
      tx.set(admissionRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    return payload;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('ইতিমধ্যেই একটি ভর্তির আবেদন')) {
      throw err;
    }
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.CREATE,
        `${COLLECTIONS.admissions}/${regKey}`
      )
    );
  }
}

/**
 * Atomically confirms a Pending admission in Firestore and generates a unique
 * 5-digit Admission Roll (`SSP-xxxxx`, never starting with 00).
 */
export async function confirmAdmissionWithTransaction(
  docId: string
): Promise<{
  record: AdmissionRecord;
}> {
  const admissionRef = doc(db, COLLECTIONS.admissions, docId);

  try {
    const updatedRecord = await runTransaction(db, async (tx) => {
      const admSnap = await tx.get(admissionRef);
      if (!admSnap.exists()) {
        throw new Error('ভর্তির আবেদনটি পাওয়া যায়নি।');
      }

      const current = admSnap.data() as AdmissionRecord;
      if (
        current.status === 'Confirmed' &&
        current.rollNo &&
        current.rollNo !== 'PENDING'
      ) {
        return { ...current, docId: admSnap.id };
      }

      let rollNo = '';
      for (let attempt = 0; attempt < 15; attempt += 1) {
        const candidate = generateAdmissionRollCandidate();
        const rollRef = doc(db, 'rollIndex', candidate);
        const rollSnap = await tx.get(rollRef);
        if (!rollSnap.exists()) {
          rollNo = candidate;
          tx.set(rollRef, {
            regNo: current.regNo || docId,
            rollNo: candidate,
            createdAtMs: Date.now(),
          });
          break;
        }
      }
      if (!rollNo) {
        throw new Error('ইউনিক রোল নম্বর তৈরি করা যায়নি। আবার চেষ্টা করুন।');
      }

      const confirmedAt = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      tx.update(admissionRef, {
        status: 'Confirmed',
        rollNo,
        confirmedAt,
        updatedAt: serverTimestamp(),
      });

      return {
        ...current,
        docId: admSnap.id,
        status: 'Confirmed' as const,
        rollNo,
        confirmedAt,
      };
    });
    return { record: updatedRecord };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${COLLECTIONS.admissions}/${docId}`
      )
    );
  }
}

export async function updateAdmissionResultInFirestore(
  docId: string,
  grade: string,
  resultNote: string
): Promise<{ grade: string; resultNote: string; certificateIssuedAt: string }> {
  const certificateIssuedAt = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  try {
    await updateDoc(doc(db, COLLECTIONS.admissions, docId), {
      grade: grade.trim(),
      resultNote: resultNote.trim(),
      certificateIssuedAt,
      updatedAt: serverTimestamp(),
    });
    return {
      grade: grade.trim(),
      resultNote: resultNote.trim(),
      certificateIssuedAt,
    };
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.UPDATE,
        `${COLLECTIONS.admissions}/${docId}`
      )
    );
  }
}

export async function fetchAllRegistrationsForAdmin(): Promise<SavedRegistration[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.registrations),
      orderBy('createdAtMs', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as SavedRegistration),
      docId: d.id,
      refId: (d.data() as SavedRegistration).refId || d.id,
    }));
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.LIST, COLLECTIONS.registrations)
    );
  }
}

export async function fetchAllAdmissionsForAdmin(): Promise<AdmissionRecord[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.admissions),
      orderBy('createdAtMs', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as AdmissionRecord),
      docId: d.id,
    }));
  } catch (err) {
    throw new Error(
      formatFirestoreError(err, OperationType.LIST, COLLECTIONS.admissions)
    );
  }
}

export async function deleteRegistrationInFirestore(
  docId: string,
  phone?: string,
  programId?: ProgramId
): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.registrations, docId));
    if (phone) {
      const key = cleanBdPhone(phone);
      if (key) {
        if (programId) {
          await deleteDoc(
            doc(db, COLLECTIONS.phoneIndex, `${key}__${programId}`)
          ).catch(() => {});
        }
        const legacyRef = doc(db, COLLECTIONS.phoneIndex, key);
        const legacySnap = await getDoc(legacyRef).catch(() => null);
        if (legacySnap?.exists() && legacySnap.data()?.regNo === docId) {
          await deleteDoc(legacyRef).catch(() => {});
        }
      }
    }
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${COLLECTIONS.registrations}/${docId}`
      )
    );
  }
}

export async function deleteAdmissionInFirestore(
  docId: string,
  rollNo?: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.admissions, docId));
    const cleanedRoll = (rollNo || '').trim().toUpperCase();
    if (cleanedRoll && cleanedRoll !== 'PENDING') {
      await deleteDoc(doc(db, 'rollIndex', cleanedRoll)).catch(() => {});
    }
  } catch (err) {
    throw new Error(
      formatFirestoreError(
        err,
        OperationType.DELETE,
        `${COLLECTIONS.admissions}/${docId}`
      )
    );
  }
}

/* ==================== CSV / EXCEL EXPORT (UTF-8 BOM + Formula-Safe) ==================== */

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const csvLines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  // UTF-8 BOM ensures Bengali text renders cleanly when opened in Microsoft Excel
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
