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
  GraduationCap,
  Link2,
  Loader2,
  LogOut,
  Pencil,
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
  NoteCategory,
  NoteOrSuggestionItem,
  NoticeItem,
  PresentationItem,
  SavedRegistration,
  SITE_INFO,
} from '../data/siteData';
import { auth } from '../lib/firebase';
import {
  confirmAdmissionWithTransaction,
  deleteAdmissionInFirestore,
  deleteNoteInFirestore,
  deleteNoticeInFirestore,
  deletePresentationInFirestore,
  deleteRegistrationInFirestore,
  exportRowsToCsv,
  fetchAllAdmissionsForAdmin,
  fetchAllRegistrationsForAdmin,
  fetchNotesFromFirestore,
  fetchNoticesFromFirestore,
  fetchPresentationsFromFirestore,
  isSafeHttpUrl,
  saveNoteInFirestore,
  saveNoticeInFirestore,
  savePresentationInFirestore,
  updateAdmissionResultInFirestore,
} from '../lib/firebaseService';
import { PrintableAdmissionForm, PrintableCertificate } from './AdminPrintViews';

type AdminTab = 'notices' | 'presentations' | 'notes' | 'registrations' | 'admissions';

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
    return 'Firebase Console → Authentication → Sign-in method থেকে Email/Password চালু করুন।';
  }
  return 'লগইন করা যায়নি। Firebase Auth সেটিংস ও ইন্টারনেট সংযোগ পরীক্ষা করুন।';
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
  const [activeTab, setActiveTab] = useState<AdminTab>('admissions');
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

  // Inline confirm delete state (no window.confirm)
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Search / filters
  const [regSearch, setRegSearch] = useState('');
  const [admSearch, setAdmSearch] = useState('');
  const [admFilter, setAdmFilter] = useState<'All' | 'Pending' | 'Confirmed'>('All');

  // Action loading states
  const [confirmingAdmId, setConfirmingAdmId] = useState<string | null>(null);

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
      const [nList, pList, noteList, regList, admList] = await Promise.all([
        fetchNoticesFromFirestore(),
        fetchPresentationsFromFirestore(),
        fetchNotesFromFirestore(),
        fetchAllRegistrationsForAdmin().catch((err) => {
          flash('error', err instanceof Error ? err.message : String(err));
          return [] as SavedRegistration[];
        }),
        fetchAllAdmissionsForAdmin().catch((err) => {
          flash('error', err instanceof Error ? err.message : String(err));
          return [] as AdmissionRecord[];
        }),
      ]);
      setNotices(nList);
      setPresentations(pList);
      setNotes(noteList);
      setRegistrations(regList);
      setAdmissions(admList);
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
  };

  const handleNoticeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noticeBnTitle.trim() || !noticeContent.trim()) {
      flash('error', 'নোটিশের বাংলা শিরোনাম ও মূল বিবরণ আবশ্যক।');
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  /* ---------- PRESENTATION CRUD ---------- */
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
      await savePresentationInFirestore(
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
          createdAtMs: existing?.createdAtMs,
        },
        editingPresId || undefined
      );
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePres = async (id: string) => {
    try {
      await deletePresentationInFirestore(id);
      setConfirmDeleteKey(null);
      await loadAllData();
      onContentChanged();
      flash('success', 'প্রেজেন্টেশন ডিলিট করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    }
  };

  /* ---------- NOTES & SUGGESTIONS CRUD ---------- */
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
  };

  const handleNoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteSummary.trim()) {
      flash('error', 'শিরোনাম এবং সংক্ষিপ্ত বিবরণ আবশ্যক।');
      return;
    }
    setSavingNote(true);
    try {
      const existing = editingNoteId
        ? notes.find((n) => n.id === editingNoteId)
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

  const handleEditNote = (item: NoteOrSuggestionItem) => {
    setEditingNoteId(item.id);
    setNoteKind(item.kind);
    setNoteCategory(item.category);
    setNoteTitle(item.title);
    setNoteBnTitle(item.bnTitle);
    setNoteLevel(item.level);
    setNoteSummary(item.summary);
    setNotePointsText(item.points.join('\n'));
    setNoteTipBn(item.tipBn);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteNoteInFirestore(id);
      setConfirmDeleteKey(null);
      await loadAllData();
      onContentChanged();
      flash('success', 'নোট/সাজেশন ডিলিট করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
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
      if (result.emailTriggered) {
        flash(
          'success',
          `${result.record.studentName}-এর ভর্তি কনফার্ম হয়েছে! Roll No: ${result.record.rollNo} — Apps Script-এ ConfirmEmail পাঠানো হয়েছে।`
        );
      } else {
        flash(
          'error',
          `ভর্তি কনফার্ম হয়েছে (Roll: ${result.record.rollNo}), কিন্তু ইমেইল ট্রিগার যায়নি: ${result.emailError}`
        );
      }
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
                  {SITE_INFO.brandName} · Firebase Protected Panel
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
                  placeholder="sciencestudypointbd@gmail.com"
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
              শুধুমাত্র অনুমোদিত Firebase Email/Password অ্যাকাউন্ট দিয়ে লগইন করলে ড্যাশবোর্ড খুলবে।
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Pending Adm', value: pendingCount, accent: 'text-amber-700' },
            { label: 'Confirmed Adm', value: confirmedCount, accent: 'text-emerald-700' },
            { label: 'Registrations', value: registrations.length, accent: 'text-[#0B1220]' },
            { label: 'Notices', value: notices.length, accent: 'text-[#0B1220]' },
            { label: 'Presentations', value: presentations.length, accent: 'text-[#0B1220]' },
            { label: 'Notes & Sugg.', value: notes.length, accent: 'text-[#0B1220]' },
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

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E2E6EC] bg-white p-1.5">
          {(
            [
              { id: 'admissions', label: `Admissions (${pendingCount} pending)`, icon: GraduationCap },
              { id: 'registrations', label: 'Registrations', icon: ClipboardList },
              { id: 'notices', label: 'Notices', icon: Bell },
              { id: 'presentations', label: 'Presentations', icon: FileCode2 },
              { id: 'notes', label: 'Notes & Suggestion', icon: BookOpen },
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

        {/* ==================== TAB 1: ADMISSIONS ==================== */}
        {activeTab === 'admissions' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Admission Applications &amp; Approval
                </h2>
                <p className="font-bn text-xs text-[#64748B] mt-0.5">
                  Confirm বাটনে ক্লিক করলে অটোমেটিক Roll No তৈরি হবে এবং Apps Script থেকে কনফার্মেশন মেইল যাবে।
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
                                      await deleteAdmissionInFirestore(docId);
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
        )}

        {/* ==================== TAB 2: REGISTRATIONS ==================== */}
        {activeTab === 'registrations' && (
          <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Student Registrations
                </h2>
                <p className="font-bn text-xs text-[#64748B] mt-0.5">
                  Firestore Transaction দিয়ে তৈরি অটো-আইডি (SSP-REG-...) তালিকা।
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
                                      reg.phone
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
                  Notice Details (Bangla) *
                </label>
                <textarea
                  rows={4}
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  placeholder="নোটিশের বিস্তারিত লিখুন..."
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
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
                  <span>Mark as Introductory</span>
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
              <div className="border-b border-[#E2E6EC] px-5 py-4 flex items-center justify-between">
                <h3 className="font-semibold text-[#0B1220]">
                  Published Notices ({notices.length})
                </h3>
                <span className="text-xs text-[#64748B]">
                  Home shows latest 6 · /notices shows all
                </span>
              </div>
              {notices.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  Firestore-এ এখনো কোনো নোটিশ যোগ করা হয়নি। বাম পাশের ফর্ম দিয়ে প্রথম নোটিশ পোস্ট করুন।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {notices.map((n) => {
                    const delKey = `notice-${n.id}`;
                    return (
                      <li key={n.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <p className="font-bn text-sm font-semibold text-[#0B1220]">
                            {n.bnTitle}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {n.category} · <span className="font-mono-num">{n.date}</span>{' '}
                            {n.published === false && (
                              <span className="ml-1 text-amber-700 font-semibold">
                                (Draft)
                              </span>
                            )}
                          </p>
                          <p className="font-bn text-xs text-[#475569] line-clamp-2">
                            {n.contentBn}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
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

            <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4">
                <h3 className="font-semibold text-[#0B1220]">
                  Admin Presentations ({presentations.length})
                </h3>
              </div>
              {presentations.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  এখনো কোনো কাস্টম HTML বা লিংক প্রেজেন্টেশন যুক্ত করা হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {presentations.map((p) => {
                    const delKey = `pres-${p.id}`;
                    return (
                      <li key={p.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-[#0B1220]">
                            {p.title}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {p.source === 'link' ? 'External Link' : 'HTML Deck'} ·{' '}
                            {p.topicBn} · {p.level}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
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
              <div className="border-b border-[#E2E6EC] px-5 py-4">
                <h3 className="font-semibold text-[#0B1220]">
                  Saved Notes &amp; Suggestions ({notes.length})
                </h3>
              </div>
              {notes.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  এখনো Firestore-এ কোনো নোট বা সাজেশন যোগ করা হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {notes.map((item) => {
                    const delKey = `note-${item.id}`;
                    return (
                      <li key={item.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-[#0B1220]">
                            {item.title}
                          </p>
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
          onClose={() => setPrintAdmission(null)}
        />
      )}

      {/* Printable Certificate Overlay */}
      {printCertificate && (
        <PrintableCertificate
          record={printCertificate}
          onClose={() => setPrintCertificate(null)}
        />
      )}
    </div>
  );
}
