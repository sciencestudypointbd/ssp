import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  GraduationCap,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  PenTool,
  Pin,
  PinOff,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdmissionRecord,
  CourseItem,
  ExamCategory,
  ExamItem,
  ExamSubmission,
  INITIAL_NOTES_AND_SUGGESTIONS,
  INITIAL_PRESENTATIONS,
  NoteCategory,
  NoteOrSuggestionItem,
  NoticeItem,
  PaymentRequest,
  PresentationItem,
  SavedRegistration,
  SITE_INFO,
  UserProfile,
} from '../data/siteData';
import { mergeNotesWithDefaults, sortNoticesPinnedFirst } from '../lib/contentStore';
import { auth } from '../lib/firebase';
import {
  compressImageToMax60KB,
  compressSignatureToMax60KB,
  confirmAdmissionWithTransaction,
  deleteAdmissionInFirestore,
  deleteNoteInFirestore,
  deleteNoticeInFirestore,
  deletePresentationInFirestore,
  deleteRegistrationInFirestore,
  exportRowsToCsv,
  fetchAllAdmissionsForAdmin,
  fetchAllRegistrationsForAdmin,
  fetchCoursesFromFirestore,
  fetchNotesFromFirestore,
  fetchNoticesFromFirestore,
  fetchPresentationsFromFirestore,
  fetchSiteConfigFromFirestore,
  fileToPdfBase64,
  isSafeHttpUrl,
  saveNoteInFirestore,
  saveNoticeInFirestore,
  savePresentationInFirestore,
  toggleNoticePinInFirestore,
  updateAdmissionResultInFirestore,
  updateSiteConfigInFirestore,
} from '../lib/firebaseService';
import {
  fetchAllExamSubmissionsForAdmin,
  fetchAllPaymentsForAdmin,
  fetchAllUsersForAdmin,
  fetchExamCategoriesWithDefaults,
  fetchExamsWithDemo,
  fetchProtectedNoteAsset,
} from '../lib/platformService';
import { AdminCoursesTab } from './AdminCoursesTab';
import { AdminExamsTab, AdminPaymentsTab, AdminUsersPanel } from './AdminExtraTabs';
import { AdminMentorTab } from './AdminMentorTab';
import { PrintableAdmissionForm, PrintableCertificate } from './AdminPrintViews';
import { AdminScholarshipTab } from './AdminScholarshipTab';
import { BUILTIN_SIM_META } from './PresentationPage';

type AdminTab =
  | 'mentor'
  | 'student_info'
  | 'scholarship'
  | 'payments'
  | 'courses'
  | 'exams'
  | 'presentations'
  | 'notes'
  | 'notices'
  | 'signature';

const NOTE_CATEGORIES: NoteCategory[] = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'ICT',
  'Undergraduate',
];

const TOPIC_LABELS: Record<PresentationItem['topic'], string> = {
  Light: 'আলো',
  Magnetism: 'চুম্বক',
  Quantum: 'কোয়ান্টাম',
  Custom: 'বিজ্ঞান',
};

function todayDisplay(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function authErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/invalid-credential') || raw.includes('wrong-password')) {
    return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'এই ইমেইলে কোনো Admin অ্যাকাউন্ট পাওয়া যায়নি।';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'অতিরিক্ত ভুল চেষ্টার কারণে সাময়িকভাবে লগইন বন্ধ আছে। কিছুক্ষণ পর চেষ্টা করুন।';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'অনুমোদিত Email/Password সাইন-ইন পদ্ধতি বর্তমানে বন্ধ আছে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।';
  }
  return 'লগইন করা যায়নি। তথ্য ও ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
}

interface AdminPanelProps {
  onBackHome: () => void;
  onContentChanged: () => void;
}

export function AdminPanel({ onBackHome, onContentChanged }: AdminPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('student_info');
  const [studentSubTab, setStudentSubTab] = useState<'admissions' | 'registrations' | 'users'>('admissions');
  const [loadingData, setLoadingData] = useState(false);
  const [banner, setBanner] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [presentations, setPresentations] = useState<PresentationItem[]>([]);
  const [notes, setNotes] = useState<NoteOrSuggestionItem[]>([]);
  const [registrations, setRegistrations] = useState<SavedRegistration[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>([]);
  const [examCategories, setExamCategories] = useState<ExamCategory[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [examSubmissions, setExamSubmissions] = useState<ExamSubmission[]>([]);
  const [pinnedPresentationIds, setPinnedPresentationIds] = useState<string[]>([]);
  const [hiddenNoteIds, setHiddenNoteIds] = useState<string[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [hiddenCourseIds, setHiddenCourseIds] = useState<string[]>([]);
  const [adminSignatureBase64, setAdminSignatureBase64] = useState<string>('');
  const [controllerSignatureBase64, setControllerSignatureBase64] = useState<string>('');
  const [coordinatorSignatureBase64, setCoordinatorSignatureBase64] = useState<string>('');
  const [directorSignatureBase64, setDirectorSignatureBase64] = useState<string>('');
  const [savingSignature, setSavingSignature] = useState(false);
  const [savingControllerSignature, setSavingControllerSignature] = useState(false);
  const [savingCoordSignature, setSavingCoordSignature] = useState(false);
  const [savingDirSignature, setSavingDirSignature] = useState(false);
  const [builtinPresFilter, setBuiltinPresFilter] = useState<
    'All' | 'Physics' | 'Chemistry' | 'Biology' | 'Decks'
  >('All');

  // Inline confirm delete state (no window.confirm)
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Search / filters
  const [regSearch, setRegSearch] = useState('');
  const [admSearch, setAdmSearch] = useState('');
  const [admFilter, setAdmFilter] = useState<'All' | 'Pending' | 'Confirmed'>('All');

  // Action loading states
  const [confirmingAdmId, setConfirmingAdmId] = useState<string | null>(null);
  const [togglingPinId, setTogglingPinId] = useState<string | null>(null);

  // Preview / Print / Certificate modals
  const [previewPres, setPreviewPres] = useState<PresentationItem | null>(null);
  const [printAdmission, setPrintAdmission] = useState<AdmissionRecord | null>(null);
  const [certTarget, setCertTarget] = useState<AdmissionRecord | null>(null);
  const [certGrade, setCertGrade] = useState('');
  const [certNote, setCertNote] = useState('');
  const [savingCert, setSavingCert] = useState(false);
  const [printCertificate, setPrintCertificate] = useState<AdmissionRecord | null>(null);

  // Notice form state
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBnTitle, setNoticeBnTitle] = useState('');
  const [noticeCategory, setNoticeCategory] =
    useState<NoticeItem['category']>('Announcement');
  const [noticeDate, setNoticeDate] = useState(todayDisplay());
  const [noticeAuthor, setNoticeAuthor] = useState(SITE_INFO.instructorName);
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeIntro, setNoticeIntro] = useState(false);
  const [noticePublished, setNoticePublished] = useState(true);
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticePdfUrl, setNoticePdfUrl] = useState('');
  const [noticePdfData, setNoticePdfData] = useState('');
  const [noticePdfName, setNoticePdfName] = useState('');
  const [savingNotice, setSavingNotice] = useState(false);

  // Presentation form state
  const [editingPresId, setEditingPresId] = useState<string | null>(null);
  const [presSource, setPresSource] = useState<'html-upload' | 'link'>('html-upload');
  const [presTitle, setPresTitle] = useState('');
  const [presBnTitle, setPresBnTitle] = useState('');
  const [presTopic, setPresTopic] = useState<PresentationItem['topic']>('Light');
  const [presLevel, setPresLevel] = useState('SSC & HSC Physics');
  const [presSummary, setPresSummary] = useState('');
  const [presHtml, setPresHtml] = useState('');
  const [presUrl, setPresUrl] = useState('');
  const [presPinned, setPresPinned] = useState(false);
  const [savingPres, setSavingPres] = useState(false);

  // Notes & Suggestion form state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteKind, setNoteKind] = useState<'note' | 'suggestion'>('note');
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('Physics');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBnTitle, setNoteBnTitle] = useState('');
  const [noteLevel, setNoteLevel] = useState('HSC Physics 1st Paper');
  const [noteSummary, setNoteSummary] = useState('');
  const [notePointsText, setNotePointsText] = useState('');
  const [noteTipBn, setNoteTipBn] = useState('');
  const [notePdfUrl, setNotePdfUrl] = useState('');
  const [notePdfData, setNotePdfData] = useState('');
  const [notePdfName, setNotePdfName] = useState('');
  const [noteIsPaid, setNoteIsPaid] = useState(false);
  const [notePrice, setNotePrice] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const flash = useCallback((kind: 'success' | 'error', text: string) => {
    setBanner({ kind, text });
    if (kind === 'success') {
      setTimeout(() => {
        setBanner((prev) => (prev?.text === text ? null : prev));
      }, 4500);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [
        nList,
        pList,
        noteList,
        siteConfig,
        regList,
        admList,
        payList,
        usrList,
        catList,
        exList,
        subList,
        courseList,
      ] = await Promise.all([
        fetchNoticesFromFirestore(),
        fetchPresentationsFromFirestore(),
        fetchNotesFromFirestore(),
        fetchSiteConfigFromFirestore(),
        fetchAllRegistrationsForAdmin().catch((err) => {
          flash('error', err instanceof Error ? err.message : String(err));
          return [] as SavedRegistration[];
        }),
        fetchAllAdmissionsForAdmin().catch((err) => {
          flash('error', err instanceof Error ? err.message : String(err));
          return [] as AdmissionRecord[];
        }),
        fetchAllPaymentsForAdmin().catch(() => [] as PaymentRequest[]),
        fetchAllUsersForAdmin().catch(() => [] as UserProfile[]),
        fetchExamCategoriesWithDefaults().catch(() => [] as ExamCategory[]),
        fetchExamsWithDemo().catch(() => [] as ExamItem[]),
        fetchAllExamSubmissionsForAdmin().catch(() => [] as ExamSubmission[]),
        fetchCoursesFromFirestore().catch(() => [] as CourseItem[]),
      ]);
      setNotices(nList);
      setPresentations(pList);
      setNotes(noteList);
      setCourses(courseList);
      setPinnedPresentationIds(siteConfig.pinnedPresentationIds);
      setHiddenNoteIds(siteConfig.hiddenNoteIds);
      setHiddenCourseIds(siteConfig.hiddenCourseIds || []);
      setAdminSignatureBase64(siteConfig.adminSignatureBase64 || '');
      setControllerSignatureBase64(siteConfig.controllerSignatureBase64 || '');
      setCoordinatorSignatureBase64(siteConfig.coordinatorSignatureBase64 || '');
      setDirectorSignatureBase64(siteConfig.directorSignatureBase64 || '');
      setRegistrations(regList);
      setAdmissions(admList);
      setPayments(payList);
      setUserProfiles(usrList);
      setExamCategories(catList);
      setExams(exList);
      setExamSubmissions(subList);
    } finally {
      setLoadingData(false);
    }
  }, [flash]);

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user, loadAllData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('অনুগ্রহ করে ইমেইল ও পাসওয়ার্ড লিখুন।');
      return;
    }
    setLoginError(null);
    setLoggingIn(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword('');
    } catch (err) {
      setLoginError(authErrorMessage(err));
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setNotices([]);
    setPresentations([]);
    setNotes([]);
    setPinnedPresentationIds([]);
    setHiddenNoteIds([]);
    setRegistrations([]);
    setAdmissions([]);
    setBanner(null);
  };

  /* ---------- NOTICE CRUD ---------- */
  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeBnTitle('');
    setNoticeCategory('Announcement');
    setNoticeDate(todayDisplay());
    setNoticeAuthor(SITE_INFO.instructorName);
    setNoticeContent('');
    setNoticeIntro(false);
    setNoticePublished(true);
    setNoticePinned(false);
    setNoticePdfUrl('');
    setNoticePdfData('');
    setNoticePdfName('');
  };

  const handleNoticePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const result = await fileToPdfBase64(file);
      setNoticePdfData(result.dataUrl);
      setNoticePdfName(result.fileName);
      setNoticePdfUrl('');
      if (!noticeBnTitle.trim()) {
        setNoticeBnTitle(result.fileName.replace(/\.pdf$/i, ''));
      }
      flash(
        'success',
        `"${result.fileName}" (${(result.sizeBytes / 1024).toFixed(0)} KB) সংযুক্ত হয়েছে। Publish/Update বাটনে ক্লিক করুন।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'PDF লোড করা যায়নি।');
    }
  };

  const handleNoticeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hasPdf = Boolean(noticePdfData || noticePdfUrl.trim());
    if (!noticeBnTitle.trim()) {
      flash('error', 'নোটিশের বাংলা শিরোনাম (Heading) আবশ্যক।');
      return;
    }
    if (!noticeContent.trim() && !hasPdf) {
      flash('error', 'নোটিশের বিবরণ লিখুন অথবা একটি PDF সংযুক্ত করুন।');
      return;
    }
    if (noticePdfUrl.trim() && !isSafeHttpUrl(noticePdfUrl.trim())) {
      flash('error', 'PDF লিংকের জন্য সঠিক https:// বা http:// URL দিন।');
      return;
    }
    setSavingNotice(true);
    try {
      const existing = editingNoticeId
        ? notices.find((n) => n.id === editingNoticeId)
        : undefined;
      await saveNoticeInFirestore(
        {
          title: noticeTitle.trim() || noticeBnTitle.trim(),
          bnTitle: noticeBnTitle.trim(),
          category: noticeCategory,
          date: noticeDate.trim() || todayDisplay(),
          author: noticeAuthor.trim() || SITE_INFO.instructorName,
          contentBn: noticeContent.trim(),
          isIntro: noticeIntro,
          published: noticePublished,
          pinned: noticePinned,
          pdfUrl: noticePdfData ? '' : noticePdfUrl.trim(),
          pdfData: noticePdfData,
          pdfName: noticePdfName,
          createdAtMs: existing?.createdAtMs,
        },
        editingNoticeId || undefined
      );
      resetNoticeForm();
      await loadAllData();
      onContentChanged();
      flash(
        'success',
        editingNoticeId
          ? 'নোটিশ সফলভাবে আপডেট হয়েছে।'
          : hasPdf
          ? 'নতুন PDF নোটিশ প্রকাশিত হয়েছে।'
          : 'নতুন নোটিশ প্রকাশিত হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'নোটিশ সেভ করা যায়নি।');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleEditNotice = (n: NoticeItem) => {
    setEditingNoticeId(n.id);
    setNoticeTitle(n.title);
    setNoticeBnTitle(n.bnTitle);
    setNoticeCategory(n.category);
    setNoticeDate(n.date);
    setNoticeAuthor(n.author);
    setNoticeContent(n.contentBn);
    setNoticeIntro(Boolean(n.isIntro));
    setNoticePublished(n.published !== false);
    setNoticePinned(Boolean(n.pinned));
    setNoticePdfUrl(n.pdfUrl || '');
    setNoticePdfData(n.pdfData || '');
    setNoticePdfName(n.pdfName || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleNoticePin = async (n: NoticeItem) => {
    const nextPinned = !n.pinned;
    setTogglingPinId(`notice-${n.id}`);
    try {
      await toggleNoticePinInFirestore(n.id, nextPinned);
      setNotices((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, pinned: nextPinned } : item))
      );
      onContentChanged();
      flash(
        'success',
        nextPinned ? 'নোটিশটি উপরে পিন করা হয়েছে।' : 'নোটিশের পিন সরানো হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'পিন পরিবর্তন করা যায়নি।');
    } finally {
      setTogglingPinId(null);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      await deleteNoticeInFirestore(id);
      setConfirmDeleteKey(null);
      await loadAllData();
      onContentChanged();
      flash('success', 'নোটিশ ডিলিট করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    }
  };

  /* ---------- PRESENTATION CRUD & PIN ---------- */
  const resetPresForm = () => {
    setEditingPresId(null);
    setPresSource('html-upload');
    setPresTitle('');
    setPresBnTitle('');
    setPresTopic('Light');
    setPresLevel('SSC & HSC Physics');
    setPresSummary('');
    setPresHtml('');
    setPresUrl('');
    setPresPinned(false);
  };

  const handleHtmlFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 500 * 1024) {
      flash('error', 'HTML ফাইলের আকার সর্বোচ্চ ৫০০ কেবি হতে পারবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPresHtml(String(reader.result || ''));
      if (!presTitle.trim()) {
        setPresTitle(file.name.replace(/\.html?$/i, ''));
      }
      flash('success', `"${file.name}" ফাইল লোড হয়েছে। এখন Save করুন।`);
    };
    reader.readAsText(file);
  };

  const handlePresSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!presTitle.trim()) {
      flash('error', 'প্রেজেন্টেশনের শিরোনাম (Title) লিখুন।');
      return;
    }
    if (presSource === 'html-upload' && !presHtml.trim()) {
      flash('error', 'HTML কোড পেস্ট করুন অথবা একটি .html ফাইল আপলোড করুন।');
      return;
    }
    if (presSource === 'link' && !isSafeHttpUrl(presUrl)) {
      flash('error', 'সঠিক https:// বা http:// লিংক প্রদান করুন।');
      return;
    }

    setSavingPres(true);
    try {
      const existing = editingPresId
        ? presentations.find((p) => p.id === editingPresId)
        : undefined;
      const saved = await savePresentationInFirestore(
        {
          title: presTitle.trim(),
          bnTitle: presBnTitle.trim() || presTitle.trim(),
          topic: presTopic,
          topicBn: TOPIC_LABELS[presTopic],
          level: presLevel.trim() || 'SSC & HSC',
          summary: presSummary.trim(),
          date: existing?.date || todayDisplay(),
          source: presSource,
          htmlContent: presSource === 'html-upload' ? presHtml : '',
          externalUrl: presSource === 'link' ? presUrl.trim() : '',
          pinned: presPinned,
          createdAtMs: existing?.createdAtMs,
        },
        editingPresId || undefined
      );
      const nextPinnedIds = presPinned
        ? Array.from(new Set([...pinnedPresentationIds, saved.id]))
        : pinnedPresentationIds.filter((pid) => pid !== saved.id);
      if (nextPinnedIds.length !== pinnedPresentationIds.length || nextPinnedIds.some((pid, i) => pid !== pinnedPresentationIds[i])) {
        await updateSiteConfigInFirestore({ pinnedPresentationIds: nextPinnedIds });
        setPinnedPresentationIds(nextPinnedIds);
      }
      resetPresForm();
      await loadAllData();
      onContentChanged();
      flash(
        'success',
        editingPresId
          ? 'প্রেজেন্টেশন আপডেট হয়েছে।'
          : 'নতুন প্রেজেন্টেশন যুক্ত হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সেভ করা যায়নি।');
    } finally {
      setSavingPres(false);
    }
  };

  const handleEditPres = (p: PresentationItem) => {
    setEditingPresId(p.id);
    setPresSource(p.source === 'link' ? 'link' : 'html-upload');
    setPresTitle(p.title);
    setPresBnTitle(p.bnTitle);
    setPresTopic(p.topic);
    setPresLevel(p.level);
    setPresSummary(p.summary);
    setPresHtml(p.htmlContent || '');
    setPresUrl(p.externalUrl || '');
    setPresPinned(Boolean(p.pinned || pinnedPresentationIds.includes(p.id)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePresPin = async (id: string, customDoc?: PresentationItem) => {
    const currentlyPinned = Boolean(
      customDoc?.pinned || pinnedPresentationIds.includes(id)
    );
    const nextPinned = !currentlyPinned;
    const nextIds = nextPinned
      ? Array.from(new Set([...pinnedPresentationIds, id]))
      : pinnedPresentationIds.filter((pid) => pid !== id);

    setTogglingPinId(`pres-${id}`);
    try {
      await updateSiteConfigInFirestore({ pinnedPresentationIds: nextIds });
      if (customDoc) {
        await savePresentationInFirestore({ ...customDoc, pinned: nextPinned }, customDoc.id);
        setPresentations((prev) =>
          prev.map((item) => (item.id === id ? { ...item, pinned: nextPinned } : item))
        );
      }
      setPinnedPresentationIds(nextIds);
      onContentChanged();
      flash(
        'success',
        nextPinned ? 'প্রেজেন্টেশনটি উপরে পিন করা হয়েছে।' : 'প্রেজেন্টেশনের পিন সরানো হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'পিন পরিবর্তন করা যায়নি।');
    } finally {
      setTogglingPinId(null);
    }
  };

  const handleDeletePres = async (id: string) => {
    try {
      await deletePresentationInFirestore(id);
      if (pinnedPresentationIds.includes(id)) {
        const nextIds = pinnedPresentationIds.filter((pid) => pid !== id);
        await updateSiteConfigInFirestore({ pinnedPresentationIds: nextIds });
        setPinnedPresentationIds(nextIds);
      }
      setConfirmDeleteKey(null);
      await loadAllData();
      onContentChanged();
      flash('success', 'প্রেজেন্টেশন ডিলিট করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    }
  };

  /* ---------- NOTES & SUGGESTIONS CRUD (Includes Defaults) ---------- */
  const defaultNoteIds = useMemo(
    () => new Set(INITIAL_NOTES_AND_SUGGESTIONS.map((n) => n.id)),
    []
  );
  const remoteNoteIds = useMemo(() => new Set(notes.map((n) => n.id)), [notes]);
  const mergedNotes = useMemo(
    () => mergeNotesWithDefaults(notes, INITIAL_NOTES_AND_SUGGESTIONS, hiddenNoteIds),
    [notes, hiddenNoteIds]
  );

  const resetNoteForm = () => {
    setEditingNoteId(null);
    setNoteKind('note');
    setNoteCategory('Physics');
    setNoteTitle('');
    setNoteBnTitle('');
    setNoteLevel('HSC Physics 1st Paper');
    setNoteSummary('');
    setNotePointsText('');
    setNoteTipBn('');
    setNotePdfUrl('');
    setNotePdfData('');
    setNotePdfName('');
    setNoteIsPaid(false);
    setNotePrice('');
  };

  const handleNotePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const result = await fileToPdfBase64(file);
      setNotePdfData(result.dataUrl);
      setNotePdfName(result.fileName);
      setNotePdfUrl('');
      flash(
        'success',
        `"${result.fileName}" (${(result.sizeBytes / 1024).toFixed(0)} KB) সংযুক্ত হয়েছে। Save বাটনে ক্লিক করুন।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'PDF লোড করা যায়নি।');
    }
  };

  const handleNoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteSummary.trim()) {
      flash('error', 'শিরোনাম এবং সংক্ষিপ্ত বিবরণ আবশ্যক।');
      return;
    }
    if (notePdfUrl.trim() && !isSafeHttpUrl(notePdfUrl.trim())) {
      flash('error', 'PDF লিংকের জন্য সঠিক https:// বা http:// URL দিন।');
      return;
    }
    const numericPrice = noteIsPaid ? Number(notePrice) : 0;
    if (noteIsPaid && (!Number.isFinite(numericPrice) || numericPrice <= 0)) {
      flash('error', 'Paid নোটের জন্য সঠিক মূল্য (৳) লিখুন।');
      return;
    }
    setSavingNote(true);
    try {
      const existing = editingNoteId
        ? mergedNotes.find((n) => n.id === editingNoteId)
        : undefined;
      const points = notePointsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await saveNoteInFirestore(
        {
          kind: noteKind,
          category: noteCategory,
          title: noteTitle.trim(),
          bnTitle: noteBnTitle.trim() || noteTitle.trim(),
          level: noteLevel.trim(),
          date: existing?.date || todayDisplay(),
          summary: noteSummary.trim(),
          points,
          tipBn: noteTipBn.trim(),
          pdfUrl: notePdfData ? '' : notePdfUrl.trim(),
          pdfData: notePdfData,
          pdfName: notePdfName,
          hasPdf: Boolean(notePdfData || notePdfUrl.trim() || existing?.hasPdf),
          isPaid: noteIsPaid,
          price: noteIsPaid ? Math.round(numericPrice) : 0,
          createdAtMs: existing?.createdAtMs,
        },
        editingNoteId || undefined
      );
      resetNoteForm();
      await loadAllData();
      onContentChanged();
      flash(
        'success',
        editingNoteId ? 'নোট/সাজেশন আপডেট হয়েছে।' : 'নতুন নোট/সাজেশন যুক্ত হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সেভ করা যায়নি।');
    } finally {
      setSavingNote(false);
    }
  };

  const handleEditNote = async (item: NoteOrSuggestionItem) => {
    setEditingNoteId(item.id);
    setNoteKind(item.kind);
    setNoteCategory(item.category);
    setNoteTitle(item.title);
    setNoteBnTitle(item.bnTitle);
    setNoteLevel(item.level);
    setNoteSummary(item.summary);
    setNotePointsText(item.points.join('\n'));
    setNoteTipBn(item.tipBn);
    setNotePdfUrl(item.pdfUrl || '');
    setNotePdfData(item.pdfData || '');
    setNotePdfName(item.pdfName || '');
    setNoteIsPaid(Boolean(item.isPaid));
    setNotePrice(item.isPaid && item.price ? String(item.price) : '');
    if (item.isPaid && !item.pdfUrl && !item.pdfData) {
      const protectedAsset = await fetchProtectedNoteAsset(item.id);
      if (protectedAsset) {
        setNotePdfUrl(protectedAsset.pdfUrl || '');
        setNotePdfData(protectedAsset.pdfData || '');
        setNotePdfName(protectedAsset.pdfName || '');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteNote = async (id: string) => {
    try {
      if (defaultNoteIds.has(id)) {
        const nextHidden = Array.from(new Set([...hiddenNoteIds, id]));
        await updateSiteConfigInFirestore({ hiddenNoteIds: nextHidden });
        setHiddenNoteIds(nextHidden);
      }
      if (remoteNoteIds.has(id)) {
        await deleteNoteInFirestore(id);
      }
      setConfirmDeleteKey(null);
      if (editingNoteId === id) {
        resetNoteForm();
      }
      await loadAllData();
      onContentChanged();
      flash('success', 'নোট/সাজেশন ডিলিট করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    }
  };

  const handleRestoreDefaultNotes = async () => {
    try {
      await updateSiteConfigInFirestore({ hiddenNoteIds: [] });
      setHiddenNoteIds([]);
      onContentChanged();
      flash('success', 'মুছে ফেলা সব ডিফল্ট নোট ও সাজেশন পুনরায় দেখানো হচ্ছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'রিস্টোর করা যায়নি।');
    }
  };

  /* ---------- ADMISSION APPROVE / CERTIFICATE / CSV ---------- */
  const handleConfirmAdmission = async (adm: AdmissionRecord) => {
    const docId = adm.docId || adm.regNo;
    setConfirmingAdmId(docId);
    try {
      const result = await confirmAdmissionWithTransaction(docId);
      setAdmissions((prev) =>
        prev.map((row) =>
          (row.docId || row.regNo) === docId ? result.record : row
        )
      );
      flash(
        'success',
        `${result.record.studentName}-এর ভর্তি কনফার্ম হয়েছে! Roll No: ${result.record.rollNo} — সফলভাবে সংরক্ষিত হয়েছে।`
      );
    } catch (err) {
      flash(
        'error',
        err instanceof Error ? err.message : 'ভর্তি কনফার্ম করা যায়নি।'
      );
    } finally {
      setConfirmingAdmId(null);
    }
  };

  const openCertificateEditor = (adm: AdmissionRecord) => {
    setCertTarget(adm);
    setCertGrade(adm.grade || 'A+');
    setCertNote(adm.resultNote || '');
  };

  const handleSaveAndOpenCertificate = async (e: FormEvent) => {
    e.preventDefault();
    if (!certTarget) return;
    if (!certGrade.trim()) {
      flash('error', 'অনুগ্রহ করে Grade / Result লিখুন (যেমন: A+, 92%, First Class)।');
      return;
    }
    const docId = certTarget.docId || certTarget.regNo;
    setSavingCert(true);
    try {
      const updatedFields = await updateAdmissionResultInFirestore(
        docId,
        certGrade,
        certNote
      );
      const updatedRecord: AdmissionRecord = { ...certTarget, ...updatedFields };
      setAdmissions((prev) =>
        prev.map((row) => ((row.docId || row.regNo) === docId ? updatedRecord : row))
      );
      setCertTarget(null);
      setPrintCertificate(updatedRecord);
      flash('success', 'Grade / Result সংরক্ষণ করা হয়েছে ও সার্টিফিকেট প্রস্তুত।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ফলাফল সেভ করা যায়নি।');
    } finally {
      setSavingCert(false);
    }
  };

  const handleExportRegistrationsCsv = () => {
    exportRowsToCsv(
      `SSP_Registrations_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Reg No',
        'Student Name',
        'Phone',
        'Institution',
        'Program',
        'Subjects',
        'Note',
        'Submitted At',
      ],
      registrations.map((r) => [
        r.refId,
        r.studentName,
        r.phone,
        r.institution,
        r.programTitle,
        (r.subjects || []).join(', '),
        r.goal,
        r.submittedAt,
      ])
    );
  };

  const handleExportAdmissionsCsv = () => {
    exportRowsToCsv(
      `SSP_Admissions_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Status',
        'Roll No',
        'Reg No',
        'Student Name',
        'Phone',
        'Email',
        'Date of Birth',
        'Program',
        'Subjects',
        'Institution',
        'Address',
        'Applied At',
        'Confirmed At',
        'Grade / Result',
      ],
      admissions.map((a) => [
        a.status || 'Pending',
        a.rollNo,
        a.regNo,
        a.studentName,
        a.phone,
        a.email,
        a.dateOfBirth,
        a.programTitle,
        (a.subjects || []).join(', '),
        a.institution || '',
        a.address,
        a.admittedAt,
        a.confirmedAt || '',
        a.grade || '',
      ])
    );
  };

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    if (!q) return registrations;
    return registrations.filter(
      (r) =>
        r.refId.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.programTitle.toLowerCase().includes(q)
    );
  }, [registrations, regSearch]);

  const filteredAdmissions = useMemo(() => {
    const q = admSearch.trim().toLowerCase();
    return admissions.filter((a) => {
      const status = a.status || 'Pending';
      if (admFilter !== 'All' && status !== admFilter) return false;
      if (!q) return true;
      return (
        a.regNo.toLowerCase().includes(q) ||
        a.rollNo.toLowerCase().includes(q) ||
        a.studentName.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q)
      );
    });
  }, [admissions, admFilter, admSearch]);

  const sortedNotices = useMemo(() => sortNoticesPinnedFirst(notices), [notices]);
  const pinnedPresSet = useMemo(
    () => new Set(pinnedPresentationIds),
    [pinnedPresentationIds]
  );

  const pendingCount = admissions.filter((a) => (a.status || 'Pending') === 'Pending').length;
  const confirmedCount = admissions.filter((a) => a.status === 'Confirmed').length;

  /* ==================== AUTH LOADING STATE ==================== */
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB]">
        <div className="flex items-center gap-2.5 text-sm text-[#475569]">
          <Loader2 className="h-5 w-5 animate-spin text-[#A66E12]" />
          Checking Admin Session...
        </div>
      </div>
    );
  }

  /* ==================== LOGIN VIEW ==================== */
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] physics-grid flex flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md space-y-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0B1220]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {SITE_INFO.brandName}
          </button>

          <div className="rounded-2xl border border-[#E2E6EC] bg-white p-7 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1220] text-[#D99A26]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Admin Login
                </h1>
                <p className="text-xs text-[#64748B]">
                  {SITE_INFO.brandName} · Protected Admin Panel
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-sm font-medium text-[#0B1220]"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-sm font-medium text-[#0B1220]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-[#CBD5E1] pl-3.5 pr-10 py-2.5 text-sm text-[#0B1220] focus:border-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#D99A26]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0B1220]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bn text-red-800 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In to Admin Panel'
                )}
              </button>
            </form>

            <p className="border-t border-[#E2E6EC] pt-4 font-bn text-xs leading-relaxed text-[#64748B]">
              শুধুমাত্র অনুমোদিত Email/Password অ্যাকাউন্ট দিয়ে লগইন করলে ড্যাশবোর্ড খুলবে।
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== AUTHENTICATED DASHBOARD ==================== */
  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#0F172A] pb-16">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B1220] text-white print-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/ssp_logo.png"
              alt="SSP Logo"
              className="h-9 w-9 rounded-full object-cover ring-1 ring-[#D99A26]"
            />
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold leading-tight truncate">
                SSP Admin Panel
              </p>
              <p className="text-[11px] text-[#94A3B8] truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadAllData}
              disabled={loadingData}
              title="Refresh Data"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D99A26] px-3 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#E5AA38]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 space-y-6 print-hidden">
        {/* KPI Overview Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {[
            { label: 'Pending Adm', value: pendingCount, accent: 'text-amber-700' },
            {
              label: 'Pending Pay',
              value: payments.filter((p) => p.status === 'pending').length,
              accent: 'text-amber-700',
            },
            { label: 'Confirmed Adm', value: confirmedCount, accent: 'text-emerald-700' },
            { label: 'Exams', value: exams.length, accent: 'text-[#0B1220]' },
            { label: 'Registrations', value: registrations.length, accent: 'text-[#0B1220]' },
            { label: 'Notices', value: notices.length, accent: 'text-[#0B1220]' },
            { label: 'Notes & Sugg.', value: mergedNotes.length, accent: 'text-[#0B1220]' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#E2E6EC] bg-white px-4 py-3.5"
            >
              <p className="text-[11px] font-medium text-[#64748B]">
                {stat.label}
              </p>
              <p className={`mt-1 font-mono-num text-2xl font-semibold ${stat.accent}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Status Feedback Banner */}
        {banner && (
          <div
            className={`rounded-lg border px-4 py-3 flex items-start justify-between gap-3 text-sm font-bn ${
              banner.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {banner.kind === 'success' ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4.5 w-4.5 text-red-700 shrink-0 mt-0.5" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Tabs (Exact requested order) */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E2E6EC] bg-white p-1.5">
          {(
            [
              { id: 'mentor', label: 'Mentor', icon: GraduationCap },
              {
                id: 'student_info',
                label: `Student info (${pendingCount})`,
                icon: ClipboardList,
              },
              { id: 'scholarship', label: 'Scholarship', icon: Award },
              {
                id: 'payments',
                label: `Payments (${payments.filter((p) => p.status === 'pending').length})`,
                icon: Shield,
              },
              { id: 'courses', label: 'Courses', icon: GraduationCap },
              { id: 'exams', label: 'Exam & Results', icon: FileText },
              { id: 'presentations', label: 'Presentation', icon: FileCode2 },
              { id: 'notes', label: 'Notes & Suggestion', icon: BookOpen },
              { id: 'notices', label: 'Notices', icon: Bell },
              { id: 'signature', label: 'Signature', icon: PenTool },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setConfirmDeleteKey(null);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0B1220] text-white'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ==================== TAB: MENTOR ==================== */}
        {activeTab === 'mentor' && (
          <AdminMentorTab
            onContentChanged={onContentChanged}
            flash={flash}
          />
        )}

        {/* ==================== STUDENT INFO SUB-TABS ==================== */}
        {activeTab === 'student_info' && (
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E2E6EC] bg-white p-1">
            {(
              [
                { id: 'admissions', label: `Admissions (${pendingCount})` },
                { id: 'registrations', label: `Registrations (${registrations.length})` },
                { id: 'users', label: `Users (${userProfiles.length})` },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStudentSubTab(st.id);
                  setConfirmDeleteKey(null);
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  studentSubTab === st.id
                    ? 'bg-[#0B1220] text-[#D99A26]'
                    : 'text-[#475569] hover:bg-[#F1F5F9]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}

        {/* ==================== TAB: STUDENT INFO -> ADMISSIONS ==================== */}
        {activeTab === 'student_info' && studentSubTab === 'admissions' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Admission Applications &amp; Approval
                </h2>
                <p className="font-bn text-xs text-[#64748B] mt-0.5">
                  Confirm বাটনে ক্লিক করলে অটোমেটিক ৫-সংখ্যার Roll No (যেমন SSP-63245) তৈরি হয়ে সংরক্ষিত হবে।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 text-xs">
                  {(['All', 'Pending', 'Confirmed'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setAdmFilter(status)}
                      className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                        admFilter === status
                          ? 'bg-white text-[#0B1220] shadow-xs'
                          : 'text-[#475569]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="text"
                    value={admSearch}
                    onChange={(e) => setAdmSearch(e.target.value)}
                    placeholder="Search name, reg, roll..."
                    className="rounded-md border border-[#CBD5E1] pl-8 pr-3 py-1.5 text-xs focus:border-[#0B1220] focus:outline-none w-48"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportAdmissionsCsv}
                  disabled={admissions.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5 text-[#A66E12]" />
                  Export CSV
                </button>
              </div>
            </div>

            {filteredAdmissions.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#64748B] font-bn">
                কোনো ভর্তির আবেদন পাওয়া যায়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Reg / Roll No</th>
                      <th className="px-4 py-3">Program &amp; Subjects</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Status &amp; Result</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {filteredAdmissions.map((adm) => {
                      const docId = adm.docId || adm.regNo;
                      const isConfirmed = adm.status === 'Confirmed';
                      const delKey = `adm-${docId}`;
                      return (
                        <tr key={docId} className="align-top hover:bg-[#F8F9FB]/60">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3 min-w-[180px]">
                              <div className="h-11 w-9 shrink-0 overflow-hidden rounded border border-[#CBD5E1] bg-[#F1F5F9] flex items-center justify-center">
                                {adm.photoBase64 ? (
                                  <img
                                    src={adm.photoBase64}
                                    alt={adm.studentName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span className="text-[9px] text-[#94A3B8]">
                                    No Pic
                                  </span>
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-[#0B1220]">
                                  {adm.studentName}
                                </p>
                                <p className="text-[11px] text-[#64748B] font-mono-num">
                                  DOB: {adm.dateOfBirth}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono-num text-xs whitespace-nowrap">
                            <p className="text-[#475569]">{adm.regNo}</p>
                            <p className="font-semibold text-[#0B1220] mt-0.5">
                              Roll: {adm.rollNo}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs min-w-[160px]">
                            <p className="font-semibold text-[#0B1220]">
                              {adm.programTitle}
                            </p>
                            <p className="text-[#64748B] mt-0.5">
                              {(adm.subjects || []).join(', ')}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-mono-num text-[#0B1220]">
                              {adm.phone}
                            </p>
                            <p className="text-[#475569] break-all max-w-[180px]">
                              {adm.email}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                                isConfirmed
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {isConfirmed ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <Clock className="h-3 w-3" />
                              )}
                              {isConfirmed ? 'Confirmed' : 'Pending'}
                            </span>
                            {adm.grade && (
                              <p className="mt-1 text-[11px] font-semibold text-[#A66E12]">
                                Grade: {adm.grade}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex flex-wrap justify-end gap-1.5 min-w-[210px]">
                              {!isConfirmed && (
                                <button
                                  type="button"
                                  disabled={confirmingAdmId === docId}
                                  onClick={() => handleConfirmAdmission(adm)}
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                                >
                                  {confirmingAdmId === docId ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="h-3 w-3" />
                                  )}
                                  Confirm / Approve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setPrintAdmission(adm)}
                                title="Print Admission Form PDF"
                                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#F1F5F9]"
                              >
                                <Printer className="h-3 w-3" />
                                Form
                              </button>
                              <button
                                type="button"
                                onClick={() => openCertificateEditor(adm)}
                                title="Generate Certificate PDF"
                                className="inline-flex items-center gap-1 rounded-md border border-[#D99A26]/50 bg-[#FDF6E7] px-2.5 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#FBEAC6]"
                              >
                                <Award className="h-3 w-3 text-[#A66E12]" />
                                Certificate
                              </button>
                              {confirmDeleteKey === delKey ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await deleteAdmissionInFirestore(docId, adm.rollNo);
                                      setConfirmDeleteKey(null);
                                      await loadAllData();
                                      flash('success', 'আবেদন ডিলিট হয়েছে।');
                                    } catch (err) {
                                      flash(
                                        'error',
                                        err instanceof Error ? err.message : 'ডিলিট ব্যর্থ।'
                                      );
                                    }
                                  }}
                                  className="rounded-md bg-red-700 px-2.5 py-1.5 text-xs font-medium text-white"
                                >
                                  Confirm Del
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(delKey)}
                                  aria-label="Delete admission"
                                  className="rounded-md border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            </div>
          </div>
        )}

        {/* ==================== TAB: STUDENT INFO -> REGISTRATIONS ==================== */}
        {activeTab === 'student_info' && studentSubTab === 'registrations' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Student Registrations
                </h2>
                <p className="font-bn text-xs text-[#64748B] mt-0.5">
                  স্বয়ংক্রিয়ভাবে তৈরি ইউনিক ৭-সংখ্যার রেজি নং (REG-20xxxxx) তালিকা।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="text"
                    value={regSearch}
                    onChange={(e) => setRegSearch(e.target.value)}
                    placeholder="Search reg no, name, phone..."
                    className="rounded-md border border-[#CBD5E1] pl-8 pr-3 py-1.5 text-xs focus:border-[#0B1220] focus:outline-none w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportRegistrationsCsv}
                  disabled={registrations.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5 text-[#A66E12]" />
                  Export CSV
                </button>
              </div>
            </div>

            {filteredRegistrations.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#64748B] font-bn">
                কোনো রেজিস্ট্রেশন পাওয়া যায়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Reg No</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Program &amp; Subjects</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {filteredRegistrations.map((reg) => {
                      const docId = reg.docId || reg.refId;
                      const delKey = `reg-${docId}`;
                      return (
                        <tr key={docId} className="hover:bg-[#F8F9FB]/60">
                          <td className="px-4 py-3 font-mono-num text-xs font-semibold text-[#A66E12] whitespace-nowrap">
                            {reg.refId}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0B1220]">
                              {reg.studentName}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {reg.institution || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono-num text-xs">
                            {reg.phone}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-medium text-[#0B1220]">
                              {reg.programTitle}
                            </p>
                            <p className="text-[#64748B]">
                              {(reg.subjects || []).join(', ')}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono-num text-xs text-[#64748B] whitespace-nowrap">
                            {reg.submittedAt}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {confirmDeleteKey === delKey ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deleteRegistrationInFirestore(
                                      docId,
                                      reg.phone,
                                      reg.programId
                                    );
                                    setConfirmDeleteKey(null);
                                    await loadAllData();
                                    flash('success', 'রেজিস্ট্রেশন ডিলিট হয়েছে।');
                                  } catch (err) {
                                    flash(
                                      'error',
                                      err instanceof Error ? err.message : 'ডিলিট ব্যর্থ।'
                                    );
                                  }
                                }}
                                className="rounded-md bg-red-700 px-2.5 py-1 text-xs font-medium text-white"
                              >
                                Confirm Del
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(delKey)}
                                aria-label="Delete registration"
                                className="rounded-md border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== PAYMENTS TAB ==================== */}
        {activeTab === 'payments' && (
          <AdminPaymentsTab
            payments={payments}
            onRefresh={loadAllData}
            flash={flash}
          />
        )}

        {/* ==================== EXAMS & RESULTS TAB ==================== */}
        {activeTab === 'exams' && (
          <AdminExamsTab
            categories={examCategories}
            exams={exams}
            submissions={examSubmissions}
            onRefresh={loadAllData}
            flash={flash}
          />
        )}

        {/* ==================== TAB: STUDENT INFO -> USERS ==================== */}
        {activeTab === 'student_info' && studentSubTab === 'users' && (
          <AdminUsersPanel
            users={userProfiles}
            onRefresh={loadAllData}
            flash={flash}
          />
        )}

        {/* ==================== TAB 3: NOTICES ==================== */}
        {activeTab === 'notices' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={handleNoticeSubmit}
              className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                  {editingNoticeId ? 'Edit Notice' : 'Post New Notice'}
                </h2>
                {editingNoticeId && (
                  <button
                    type="button"
                    onClick={resetNoticeForm}
                    className="text-xs text-[#64748B] hover:text-[#0B1220]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Notice Title (Bangla) *
                </label>
                <input
                  type="text"
                  value={noticeBnTitle}
                  onChange={(e) => setNoticeBnTitle(e.target.value)}
                  placeholder="যেমন: HSC নতুন ব্যাচ শুরু সংক্রান্ত নোটিশ"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  English Title (Optional)
                </label>
                <input
                  type="text"
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="e.g. HSC New Batch Starting Soon"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Category
                  </label>
                  <select
                    value={noticeCategory}
                    onChange={(e) =>
                      setNoticeCategory(e.target.value as NoticeItem['category'])
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                  >
                    <option value="Announcement">Announcement</option>
                    <option value="Batch">Batch</option>
                    <option value="Exam">Exam</option>
                    <option value="Resource">Resource</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Display Date
                  </label>
                  <input
                    type="text"
                    value={noticeDate}
                    onChange={(e) => setNoticeDate(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm focus:border-[#0B1220] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Notice Details (Bangla){' '}
                  <span className="font-normal text-[#64748B]">
                    (PDF দিলে ঐচ্ছিক)
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  placeholder="নোটিশের বিস্তারিত লিখুন..."
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none resize-none"
                />
              </div>

              {/* PDF Notice Attachment */}
              <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1220]">
                    <FileText className="h-3.5 w-3.5 text-[#A66E12]" />
                    PDF Notice Attachment (Optional)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0B1220] hover:bg-[#F1F5F9]">
                    <Upload className="h-3 w-3 text-[#A66E12]" />
                    Upload .pdf
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleNoticePdfUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {noticePdfData ? (
                  <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                    <span className="truncate font-medium">
                      {noticePdfName || 'Uploaded PDF attached'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNoticePdfData('');
                        setNoticePdfName('');
                      }}
                      className="shrink-0 text-emerald-800 hover:text-red-700"
                      title="Remove PDF"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <input
                    type="url"
                    value={noticePdfUrl}
                    onChange={(e) => setNoticePdfUrl(e.target.value)}
                    placeholder="Or paste PDF / Google Drive link (https://...)"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs focus:border-[#0B1220] focus:outline-none"
                  />
                )}
                <p className="font-bn text-[11px] text-[#64748B]">
                  সরাসরি আপলোড সর্বোচ্চ 700 KB। বড় PDF হলে Google Drive লিংক দিন (ক্লিক করলে সরাসরি ওপেন হবে)।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#0B1220]">
                  <input
                    type="checkbox"
                    checked={noticePinned}
                    onChange={(e) => setNoticePinned(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span className="inline-flex items-center gap-1">
                    <Pin className="h-3.5 w-3.5 text-[#A66E12]" />
                    Pin to top
                  </span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticePublished}
                    onChange={(e) => setNoticePublished(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>Published</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticeIntro}
                    onChange={(e) => setNoticeIntro(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>Introductory</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingNotice}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {savingNotice
                  ? 'Saving...'
                  : editingNoticeId
                  ? 'Update Notice'
                  : 'Publish Notice'}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-[#0B1220]">
                  Published Notices ({sortedNotices.length})
                </h3>
                <span className="text-xs text-[#64748B]">
                  Pinned stay on top · Home shows 6
                </span>
              </div>
              {sortedNotices.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  এখনো কোনো নোটিশ যোগ করা হয়নি। বাম পাশের ফর্ম দিয়ে প্রথম নোটিশ পোস্ট করুন।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {sortedNotices.map((n) => {
                    const delKey = `notice-${n.id}`;
                    const hasPdf = Boolean(n.pdfData || n.pdfUrl);
                    const isPinBusy = togglingPinId === `notice-${n.id}`;
                    return (
                      <li
                        key={n.id}
                        className={`p-4 flex items-start justify-between gap-4 ${
                          n.pinned ? 'bg-[#FDF6E7]/50' : ''
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {n.pinned && (
                              <span className="inline-flex items-center gap-1 rounded border border-[#D99A26]/50 bg-[#FDF6E7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92600A]">
                                <Pin className="h-2.5 w-2.5" />
                                Pinned
                              </span>
                            )}
                            {hasPdf && (
                              <span className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#0B1220]">
                                <FileText className="h-2.5 w-2.5 text-[#A66E12]" />
                                PDF
                              </span>
                            )}
                            <p className="font-bn text-sm font-semibold text-[#0B1220]">
                              {n.bnTitle}
                            </p>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            {n.category} · <span className="font-mono-num">{n.date}</span>{' '}
                            {n.published === false && (
                              <span className="ml-1 text-amber-700 font-semibold">
                                (Draft)
                              </span>
                            )}
                          </p>
                          {n.contentBn && (
                            <p className="font-bn text-xs text-[#475569] line-clamp-2">
                              {n.contentBn}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isPinBusy}
                            onClick={() => handleToggleNoticePin(n)}
                            title={n.pinned ? 'Unpin notice' : 'Pin notice to top'}
                            aria-label={n.pinned ? 'Unpin notice' : 'Pin notice'}
                            className={`rounded-md border p-1.5 transition-colors disabled:opacity-50 ${
                              n.pinned
                                ? 'border-[#D99A26] bg-[#FDF6E7] text-[#92600A] hover:bg-[#FBEAC6]'
                                : 'border-[#E2E6EC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220]'
                            }`}
                          >
                            {n.pinned ? (
                              <PinOff className="h-3.5 w-3.5" />
                            ) : (
                              <Pin className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditNotice(n)}
                            aria-label="Edit notice"
                            className="rounded-md border border-[#E2E6EC] p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {confirmDeleteKey === delKey ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteNotice(n.id)}
                              className="rounded-md bg-red-700 px-2 py-1 text-[11px] font-medium text-white"
                            >
                              Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              aria-label="Delete notice"
                              className="rounded-md border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: PRESENTATIONS ==================== */}
        {activeTab === 'presentations' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={handlePresSubmit}
              className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                  {editingPresId ? 'Edit Presentation' : 'Add Presentation'}
                </h2>
                {editingPresId && (
                  <button
                    type="button"
                    onClick={resetPresForm}
                    className="text-xs text-[#64748B] hover:text-[#0B1220]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPresSource('html-upload')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 font-medium ${
                    presSource === 'html-upload'
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  HTML Code / File
                </button>
                <button
                  type="button"
                  onClick={() => setPresSource('link')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 font-medium ${
                    presSource === 'link'
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  External Link
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Title (English) *
                </label>
                <input
                  type="text"
                  value={presTitle}
                  onChange={(e) => setPresTitle(e.target.value)}
                  placeholder="e.g. Wave Optics Interactive Deck"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Bangla Subtitle
                </label>
                <input
                  type="text"
                  value={presBnTitle}
                  onChange={(e) => setPresBnTitle(e.target.value)}
                  placeholder="যেমন: তরঙ্গ আলোকবিজ্ঞান প্রেজেন্টেশন"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Topic
                  </label>
                  <select
                    value={presTopic}
                    onChange={(e) =>
                      setPresTopic(e.target.value as PresentationItem['topic'])
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                  >
                    <option value="Light">Light (আলো)</option>
                    <option value="Magnetism">Magnetism (চুম্বক)</option>
                    <option value="Quantum">Quantum (কোয়ান্টাম)</option>
                    <option value="Custom">Custom (বিজ্ঞান)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Level
                  </label>
                  <input
                    type="text"
                    value={presLevel}
                    onChange={(e) => setPresLevel(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Short Summary
                </label>
                <textarea
                  rows={2}
                  value={presSummary}
                  onChange={(e) => setPresSummary(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none resize-none"
                />
              </div>

              {presSource === 'html-upload' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-[#0B1220]">
                      HTML Code / Upload .html *
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#CBD5E1] bg-[#F8F9FB] px-2.5 py-1 text-[11px] font-medium text-[#0B1220] hover:bg-[#F1F5F9]">
                      <Upload className="h-3 w-3 text-[#A66E12]" />
                      Upload .html
                      <input
                        type="file"
                        accept=".html,.htm,text/html"
                        onChange={handleHtmlFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={5}
                    value={presHtml}
                    onChange={(e) => setPresHtml(e.target.value)}
                    placeholder="<!DOCTYPE html><html><body>...</body></html>"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-xs focus:border-[#0B1220] focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Presentation URL (https://...) *
                  </label>
                  <input
                    type="url"
                    value={presUrl}
                    onChange={(e) => setPresUrl(e.target.value)}
                    placeholder="https://docs.google.com/presentation/..."
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#0B1220]">
                <input
                  type="checkbox"
                  checked={presPinned}
                  onChange={(e) => setPresPinned(e.target.checked)}
                  className="rounded border-[#CBD5E1]"
                />
                <span className="inline-flex items-center gap-1">
                  <Pin className="h-3.5 w-3.5 text-[#A66E12]" />
                  Pin to top on Presentation page
                </span>
              </label>

              <button
                type="submit"
                disabled={savingPres}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {savingPres
                  ? 'Saving...'
                  : editingPresId
                  ? 'Update Presentation'
                  : 'Save Presentation'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="border-b border-[#E2E6EC] px-5 py-4 flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-[#0B1220]">
                    Custom Presentations ({presentations.length})
                  </h3>
                  <span className="text-xs text-[#64748B]">
                    Pin keeps item first on /presentation
                  </span>
                </div>
                {presentations.length === 0 ? (
                  <div className="p-8 text-center font-bn text-sm text-[#64748B]">
                    এখনো কোনো কাস্টম HTML বা লিংক প্রেজেন্টেশন যুক্ত করা হয়নি।
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E2E6EC]">
                    {[...presentations]
                      .sort(
                        (a, b) =>
                          Number(Boolean(b.pinned || pinnedPresSet.has(b.id))) -
                          Number(Boolean(a.pinned || pinnedPresSet.has(a.id)))
                      )
                      .map((p) => {
                        const delKey = `pres-${p.id}`;
                        const isPinned = Boolean(p.pinned || pinnedPresSet.has(p.id));
                        const isPinBusy = togglingPinId === `pres-${p.id}`;
                        return (
                          <li
                            key={p.id}
                            className={`p-4 flex items-start justify-between gap-4 ${
                              isPinned ? 'bg-[#FDF6E7]/50' : ''
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {isPinned && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#D99A26]/50 bg-[#FDF6E7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92600A]">
                                    <Pin className="h-2.5 w-2.5" />
                                    Pinned
                                  </span>
                                )}
                                <p className="text-sm font-semibold text-[#0B1220]">
                                  {p.title}
                                </p>
                              </div>
                              <p className="text-[11px] text-[#64748B]">
                                {p.source === 'link' ? 'External Link' : 'HTML Deck'} ·{' '}
                                {p.topicBn} · {p.level}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isPinBusy}
                                onClick={() => handleTogglePresPin(p.id, p)}
                                title={isPinned ? 'Unpin presentation' : 'Pin presentation'}
                                aria-label={isPinned ? 'Unpin presentation' : 'Pin presentation'}
                                className={`rounded-md border p-1.5 transition-colors disabled:opacity-50 ${
                                  isPinned
                                    ? 'border-[#D99A26] bg-[#FDF6E7] text-[#92600A] hover:bg-[#FBEAC6]'
                                    : 'border-[#E2E6EC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220]'
                                }`}
                              >
                                {isPinned ? (
                                  <PinOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Pin className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {p.source === 'link' && p.externalUrl && isSafeHttpUrl(p.externalUrl) ? (
                                <a
                                  href={p.externalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-md border border-[#E2E6EC] p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
                                  title="Open Link"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPreviewPres(p)}
                                  className="rounded-md border border-[#E2E6EC] p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
                                  title="Preview HTML"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleEditPres(p)}
                                className="rounded-md border border-[#E2E6EC] p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {confirmDeleteKey === delKey ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePres(p.id)}
                                  className="rounded-md bg-red-700 px-2 py-1 text-[11px] font-medium text-white"
                                >
                                  Delete
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(delKey)}
                                  className="rounded-md border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </div>

              {/* Pin/Unpin Built-in Simulations & Concept Slide Decks */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="border-b border-[#E2E6EC] px-5 py-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[#0B1220]">
                        Built-in Simulations &amp; Slide Decks (
                        {BUILTIN_SIM_META.length + INITIAL_PRESENTATIONS.length})
                      </h3>
                      <p className="font-bn text-[11px] text-[#64748B] mt-0.5">
                        পূর্বের যেকোনো সিমুলেশন বা স্লাইড ডেক পিন করলে সেটি /presentation পেজের শুরুতে থাকবে।
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#92600A] font-mono-num">
                      {pinnedPresentationIds.length} pinned
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'All', label: 'All' },
                        { id: 'Physics', label: 'Physics (10)' },
                        { id: 'Chemistry', label: 'Chemistry (5)' },
                        { id: 'Biology', label: 'Biology (6)' },
                        { id: 'Decks', label: 'Slide Decks (3)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setBuiltinPresFilter(f.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                          builtinPresFilter === f.id
                            ? 'border-[#0B1220] bg-[#0B1220] text-white'
                            : 'border-[#E2E6EC] bg-white text-[#475569] hover:bg-[#F8F9FB]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <ul className="divide-y divide-[#E2E6EC] max-h-[460px] overflow-y-auto">
                  {[
                    ...(builtinPresFilter === 'Decks'
                      ? []
                      : BUILTIN_SIM_META.filter(
                          (s) => builtinPresFilter === 'All' || s.subject === builtinPresFilter
                        ).map((s) => ({
                          id: s.id,
                          title: s.title,
                          bnTitle: s.bnTitle,
                          meta: `${s.subject} · ${s.topicBn}`,
                        }))),
                    ...(builtinPresFilter === 'All' || builtinPresFilter === 'Decks'
                      ? INITIAL_PRESENTATIONS.map((d) => ({
                          id: d.id,
                          title: d.title,
                          bnTitle: d.bnTitle,
                          meta: `Slide Deck · ${d.topicBn} · ${d.level}`,
                        }))
                      : []),
                  ]
                    .sort(
                      (a, b) =>
                        Number(pinnedPresSet.has(b.id)) - Number(pinnedPresSet.has(a.id))
                    )
                    .map((item) => {
                      const isPinned = pinnedPresSet.has(item.id);
                      const isPinBusy = togglingPinId === `pres-${item.id}`;
                      return (
                        <li
                          key={item.id}
                          className={`px-4 py-3 flex items-center justify-between gap-3 ${
                            isPinned ? 'bg-[#FDF6E7]/50' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#0B1220] truncate">
                              {item.title}
                            </p>
                            <p className="font-bn text-[11px] text-[#64748B] truncate">
                              {item.bnTitle} · {item.meta}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={isPinBusy}
                            onClick={() => handleTogglePresPin(item.id)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-medium shrink-0 transition-colors disabled:opacity-50 ${
                              isPinned
                                ? 'border-[#D99A26] bg-[#FDF6E7] text-[#92600A] hover:bg-[#FBEAC6]'
                                : 'border-[#E2E6EC] bg-white text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220]'
                            }`}
                          >
                            {isPinned ? (
                              <>
                                <PinOff className="h-3 w-3" />
                                Unpin
                              </>
                            ) : (
                              <>
                                <Pin className="h-3 w-3" />
                                Pin
                              </>
                            )}
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: NOTES & SUGGESTION ==================== */}
        {activeTab === 'notes' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={handleNoteSubmit}
              className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                  {editingNoteId ? 'Edit Note / Suggestion' : 'Add Note / Suggestion'}
                </h2>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={resetNoteForm}
                    className="text-xs text-[#64748B] hover:text-[#0B1220]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Type
                  </label>
                  <select
                    value={noteKind}
                    onChange={(e) =>
                      setNoteKind(e.target.value as 'note' | 'suggestion')
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                  >
                    <option value="note">Note (নোট)</option>
                    <option value="suggestion">Suggestion (সাজেশন)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Category
                  </label>
                  <select
                    value={noteCategory}
                    onChange={(e) =>
                      setNoteCategory(e.target.value as NoteCategory)
                    }
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Title (English) *
                </label>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Bangla Subtitle
                </label>
                <input
                  type="text"
                  value={noteBnTitle}
                  onChange={(e) => setNoteBnTitle(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Level / Paper
                </label>
                <input
                  type="text"
                  value={noteLevel}
                  onChange={(e) => setNoteLevel(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Summary *
                </label>
                <textarea
                  rows={2}
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Key Points (প্রতি লাইনে একটি পয়েন্ট)
                </label>
                <textarea
                  rows={4}
                  value={notePointsText}
                  onChange={(e) => setNotePointsText(e.target.value)}
                  placeholder={'প্রথম পয়েন্ট\nদ্বিতীয় পয়েন্ট'}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Exam Tip (Bangla)
                </label>
                <input
                  type="text"
                  value={noteTipBn}
                  onChange={(e) => setNoteTipBn(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              {/* PDF Attachment */}
              <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1220]">
                    <FileText className="h-3.5 w-3.5 text-[#A66E12]" />
                    PDF File / Link (Optional)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0B1220] hover:bg-[#F1F5F9]">
                    <Upload className="h-3 w-3 text-[#A66E12]" />
                    Upload .pdf
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleNotePdfUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {notePdfData ? (
                  <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                    <span className="truncate font-medium">
                      {notePdfName || 'Uploaded PDF attached'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotePdfData('');
                        setNotePdfName('');
                      }}
                      className="shrink-0 text-emerald-800 hover:text-red-700"
                      title="Remove PDF"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <input
                    type="url"
                    value={notePdfUrl}
                    onChange={(e) => setNotePdfUrl(e.target.value)}
                    placeholder="Or paste PDF / Google Drive link (https://...)"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs focus:border-[#0B1220] focus:outline-none"
                  />
                )}
                <p className="font-bn text-[11px] text-[#64748B]">
                  সর্বোচ্চ 700 KB সরাসরি আপলোড। বড় PDF হলে Google Drive লিংক দিন।
                </p>
              </div>

              {/* Pricing: Free / Paid */}
              <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5">
                <label className="block text-xs font-semibold text-[#0B1220]">
                  Pricing (ফ্রি / পেইড)
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-md bg-[#E2E8F0] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setNoteIsPaid(false)}
                    className={`rounded py-1.5 font-medium transition-colors ${
                      !noteIsPaid
                        ? 'bg-white text-[#0B1220] shadow-xs'
                        : 'text-[#475569]'
                    }`}
                  >
                    Free (ফ্রি)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteIsPaid(true)}
                    className={`rounded py-1.5 font-medium transition-colors inline-flex items-center justify-center gap-1 ${
                      noteIsPaid
                        ? 'bg-white text-[#92600A] shadow-xs'
                        : 'text-[#475569]'
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    Paid (মূল্য নির্ধারণ)
                  </button>
                </div>
                {noteIsPaid && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                      Price in BDT (৳) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={notePrice}
                      onChange={(e) => setNotePrice(e.target.value)}
                      placeholder="e.g. 120"
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-num text-sm focus:border-[#0B1220] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingNote}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {savingNote
                  ? 'Saving...'
                  : editingNoteId
                  ? 'Update Item'
                  : 'Save Item'}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-[#0B1220]">
                    All Notes &amp; Suggestions ({mergedNotes.length})
                  </h3>
                  <p className="font-bn text-[11px] text-[#64748B]">
                    ডিফল্ট এবং নতুন — সবগুলোই এখান থেকে Edit বা Delete করা যাবে।
                  </p>
                </div>
                {hiddenNoteIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreDefaultNotes}
                    className="rounded-md border border-[#D99A26]/60 bg-[#FDF6E7] px-2.5 py-1 text-[11px] font-medium text-[#92600A] hover:bg-[#FBEAC6]"
                  >
                    Restore hidden defaults ({hiddenNoteIds.length})
                  </button>
                )}
              </div>
              {mergedNotes.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  কোনো নোট বা সাজেশন নেই। বাম পাশের ফর্ম দিয়ে নতুন নোট যোগ করুন।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {mergedNotes.map((item) => {
                    const delKey = `note-${item.id}`;
                    const isDefault = defaultNoteIds.has(item.id);
                    const hasPdf = Boolean(item.hasPdf || item.pdfData || item.pdfUrl);
                    return (
                      <li key={item.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-[#0B1220]">
                              {item.title}
                            </p>
                            {item.isPaid && item.price ? (
                              <span className="inline-flex items-center gap-1 rounded border border-[#D99A26]/50 bg-[#FDF6E7] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#92600A]">
                                <Lock className="h-2.5 w-2.5" />
                                ৳{item.price}
                              </span>
                            ) : (
                              <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                Free
                              </span>
                            )}
                            {hasPdf && (
                              <span className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#0B1220]">
                                <FileText className="h-2.5 w-2.5 text-[#A66E12]" />
                                PDF
                              </span>
                            )}
                            {isDefault && (
                              <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                                {remoteNoteIds.has(item.id) ? 'Default (Edited)' : 'Default'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            <span className="font-semibold text-[#A66E12] uppercase">
                              {item.kind}
                            </span>{' '}
                            · {item.category} · {item.level}
                          </p>
                          <p className="font-bn text-xs text-[#475569] line-clamp-2">
                            {item.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditNote(item)}
                            title="Edit item"
                            aria-label="Edit item"
                            className="rounded-md border border-[#E2E6EC] p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {confirmDeleteKey === delKey ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(item.id)}
                              className="rounded-md bg-red-700 px-2 py-1 text-[11px] font-medium text-white"
                            >
                              Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              title="Delete item"
                              aria-label="Delete item"
                              className="rounded-md border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: COURSES (ADD / EDIT DEFAULT & CUSTOM / DELETE) ==================== */}
        {activeTab === 'courses' && (
          <AdminCoursesTab
            remoteCourses={courses}
            hiddenCourseIds={hiddenCourseIds}
            admissions={admissions}
            signatureUrl=""
            officialSignatureUrl={adminSignatureBase64}
            coordinatorSignatureUrl={coordinatorSignatureBase64}
            directorSignatureUrl={directorSignatureBase64}
            onRefresh={loadAllData}
            onContentChanged={onContentChanged}
            flash={flash}
          />
        )}

        {/* ==================== TAB: SCHOLARSHIP (STANDALONE) ==================== */}
        {activeTab === 'scholarship' && (
          <AdminScholarshipTab
            officialSignatureUrl={adminSignatureBase64}
            controllerSignatureUrl={controllerSignatureBase64}
            coordinatorSignatureUrl={coordinatorSignatureBase64}
            directorSignatureUrl={directorSignatureBase64}
            flash={flash}
          />
        )}

        {/* ==================== TAB: SIGNATURE (DEDICATED) ==================== */}
        {activeTab === 'signature' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
              <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                Signature Management
              </h2>
              <p className="font-bn text-xs text-[#64748B] mt-0.5">
                পরিষ্কার স্বাক্ষরের ছবি (PNG/JPG/WEBP, সর্বোচ্চ ৬০ KB) আপলোড করুন। প্রতিটি স্বাক্ষর কেবল তার নির্ধারিত ডকুমেন্টে ব্যবহৃত হবে।
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* 1. Official Signature */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-36 shrink-0 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8F9FB] flex items-center justify-center overflow-hidden px-2">
                    {adminSignatureBase64 ? (
                      <img
                        src={adminSignatureBase64}
                        alt="Official signature preview"
                        className="max-h-14 max-w-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">No signature</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#0B1220]">
                      Official Signature
                    </h3>
                    <p className="font-bn text-xs text-[#64748B]">
                      নোটিশসহ অন্যান্য অফিশিয়াল ডকুমেন্টে ব্যবহৃত হবে।
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]">
                    {savingSignature ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#D99A26]" />
                    )}
                    {adminSignatureBase64 ? 'Change' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={savingSignature}
                      onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setSavingSignature(true);
                        try {
                          const result = await compressSignatureToMax60KB(file);
                          await updateSiteConfigInFirestore({
                            adminSignatureBase64: result.dataUrl,
                          });
                          setAdminSignatureBase64(result.dataUrl);
                          flash('success', 'Official Signature সফলভাবে সংরক্ষণ করা হয়েছে!');
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর আপলোড করা যায়নি।'
                          );
                        } finally {
                          setSavingSignature(false);
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  {adminSignatureBase64 && (
                    <button
                      type="button"
                      disabled={savingSignature}
                      onClick={async () => {
                        setSavingSignature(true);
                        try {
                          await updateSiteConfigInFirestore({
                            adminSignatureBase64: '',
                          });
                          setAdminSignatureBase64('');
                          flash('success', 'Official Signature মুছে ফেলা হয়েছে।');
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর মোছা যায়নি।'
                          );
                        } finally {
                          setSavingSignature(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* 2. Controller of Examinations · SSP */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-36 shrink-0 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8F9FB] flex items-center justify-center overflow-hidden px-2">
                    {controllerSignatureBase64 ? (
                      <img
                        src={controllerSignatureBase64}
                        alt="Controller of Examinations signature preview"
                        className="max-h-14 max-w-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">No signature</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#0B1220]">
                      Controller of Examinations · SSP
                    </h3>
                    <p className="font-bn text-xs text-[#64748B]">
                      Admission Form ও Admit Card-এ ব্যবহৃত হবে।
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]">
                    {savingControllerSignature ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#D99A26]" />
                    )}
                    {controllerSignatureBase64 ? 'Change' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={savingControllerSignature}
                      onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setSavingControllerSignature(true);
                        try {
                          const result = await compressSignatureToMax60KB(file);
                          await updateSiteConfigInFirestore({
                            controllerSignatureBase64: result.dataUrl,
                          });
                          setControllerSignatureBase64(result.dataUrl);
                          flash(
                            'success',
                            'Controller of Examinations · SSP স্বাক্ষর সফলভাবে সংরক্ষণ করা হয়েছে!'
                          );
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর আপলোড করা যায়নি।'
                          );
                        } finally {
                          setSavingControllerSignature(false);
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  {controllerSignatureBase64 && (
                    <button
                      type="button"
                      disabled={savingControllerSignature}
                      onClick={async () => {
                        setSavingControllerSignature(true);
                        try {
                          await updateSiteConfigInFirestore({
                            controllerSignatureBase64: '',
                          });
                          setControllerSignatureBase64('');
                          flash(
                            'success',
                            'Controller of Examinations · SSP স্বাক্ষর মুছে ফেলা হয়েছে।'
                          );
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর মোছা যায়নি।'
                          );
                        } finally {
                          setSavingControllerSignature(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* 3. Academic Coordinator Signature */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-36 shrink-0 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8F9FB] flex items-center justify-center overflow-hidden px-2">
                    {coordinatorSignatureBase64 ? (
                      <img
                        src={coordinatorSignatureBase64}
                        alt="Academic Coordinator signature preview"
                        className="max-h-14 max-w-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">No signature</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#0B1220]">
                      Academic Coordinator
                    </h3>
                    <p className="font-bn text-xs text-[#64748B]">
                      সার্টিফিকেটের বাম পাশের স্বাক্ষর।
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]">
                    {savingCoordSignature ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#D99A26]" />
                    )}
                    {coordinatorSignatureBase64 ? 'Change' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={savingCoordSignature}
                      onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setSavingCoordSignature(true);
                        try {
                          const result = await compressSignatureToMax60KB(file);
                          await updateSiteConfigInFirestore({
                            coordinatorSignatureBase64: result.dataUrl,
                          });
                          setCoordinatorSignatureBase64(result.dataUrl);
                          flash(
                            'success',
                            'Academic Coordinator স্বাক্ষর সফলভাবে সংরক্ষণ করা হয়েছে!'
                          );
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর আপলোড করা যায়নি।'
                          );
                        } finally {
                          setSavingCoordSignature(false);
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  {coordinatorSignatureBase64 && (
                    <button
                      type="button"
                      disabled={savingCoordSignature}
                      onClick={async () => {
                        setSavingCoordSignature(true);
                        try {
                          await updateSiteConfigInFirestore({
                            coordinatorSignatureBase64: '',
                          });
                          setCoordinatorSignatureBase64('');
                          flash('success', 'Academic Coordinator স্বাক্ষর মুছে ফেলা হয়েছে।');
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর মোছা যায়নি।'
                          );
                        } finally {
                          setSavingCoordSignature(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* 4. Director, Science Study Point Signature */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-36 shrink-0 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8F9FB] flex items-center justify-center overflow-hidden px-2">
                    {directorSignatureBase64 ? (
                      <img
                        src={directorSignatureBase64}
                        alt="Director signature preview"
                        className="max-h-14 max-w-full object-contain mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-[11px] text-[#94A3B8]">No signature</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#0B1220]">
                      Director, Science Study Point
                    </h3>
                    <p className="font-bn text-xs text-[#64748B]">
                      সার্টিফিকেটের ডান পাশের স্বাক্ষর।
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]">
                    {savingDirSignature ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#D99A26]" />
                    )}
                    {directorSignatureBase64 ? 'Change' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={savingDirSignature}
                      onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setSavingDirSignature(true);
                        try {
                          const result = await compressSignatureToMax60KB(file);
                          await updateSiteConfigInFirestore({
                            directorSignatureBase64: result.dataUrl,
                          });
                          setDirectorSignatureBase64(result.dataUrl);
                          flash(
                            'success',
                            'Director, Science Study Point স্বাক্ষর সফলভাবে সংরক্ষণ করা হয়েছে!'
                          );
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর আপলোড করা যায়নি।'
                          );
                        } finally {
                          setSavingDirSignature(false);
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  {directorSignatureBase64 && (
                    <button
                      type="button"
                      disabled={savingDirSignature}
                      onClick={async () => {
                        setSavingDirSignature(true);
                        try {
                          await updateSiteConfigInFirestore({
                            directorSignatureBase64: '',
                          });
                          setDirectorSignatureBase64('');
                          flash('success', 'Director স্বাক্ষর মুছে ফেলা হয়েছে।');
                        } catch (err) {
                          flash(
                            'error',
                            err instanceof Error ? err.message : 'স্বাক্ষর মোছা যায়নি।'
                          );
                        } finally {
                          setSavingDirSignature(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sandboxed HTML Presentation Preview Modal */}
      {previewPres && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs print-hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewPres(null);
          }}
        >
          <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl overflow-hidden border border-[#E2E6EC]">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-3.5">
              <h3 className="font-display text-lg font-semibold text-[#0B1220]">
                {previewPres.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewPres(null)}
                className="rounded-md p-1.5 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <iframe
                title={previewPres.title}
                sandbox="allow-scripts"
                srcDoc={previewPres.htmlContent || ''}
                className="w-full h-[460px] rounded-lg border border-[#E2E6EC] bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Certificate Grade / Result Input Modal */}
      {certTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs print-hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCertTarget(null);
          }}
        >
          <form
            onSubmit={handleSaveAndOpenCertificate}
            className="w-full max-w-md rounded-xl bg-white shadow-2xl overflow-hidden border border-[#E2E6EC]"
          >
            <div className="flex items-center justify-between border-b border-[#E2E6EC] px-6 py-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                  Certificate Grade / Result
                </h3>
                <p className="text-xs text-[#64748B]">
                  {certTarget.studentName} · Roll: {certTarget.rollNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCertTarget(null)}
                className="rounded-md p-1.5 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0B1220]">
                  Grade / Result *
                </label>
                <input
                  type="text"
                  required
                  value={certGrade}
                  onChange={(e) => setCertGrade(e.target.value)}
                  placeholder="e.g. A+ (GPA 5.00), 92%, Distinction"
                  className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0B1220]">
                  Optional Remark (Bangla / English)
                </label>
                <input
                  type="text"
                  value={certNote}
                  onChange={(e) => setCertNote(e.target.value)}
                  placeholder="e.g. Excellent analytical performance in Physics."
                  className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCertTarget(null)}
                  className="rounded-md border border-[#E2E6EC] px-4 py-2 text-sm text-[#475569] hover:bg-[#F8F9FB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCert}
                  className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
                >
                  <Award className="h-4 w-4 text-[#D99A26]" />
                  {savingCert ? 'Saving...' : 'Generate Certificate'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Printable Admission Form Overlay */}
      {printAdmission && (
        <PrintableAdmissionForm
          record={printAdmission}
          signatureUrl={controllerSignatureBase64}
          onClose={() => setPrintAdmission(null)}
        />
      )}

      {/* Printable Certificate Overlay */}
      {printCertificate && (
        <PrintableCertificate
          record={printCertificate}
          signatureUrl=""
          coordinatorSignatureUrl={coordinatorSignatureBase64}
          directorSignatureUrl={directorSignatureBase64}
          onClose={() => setPrintCertificate(null)}
        />
      )}
    </div>
  );
}
