import {
  AlertCircle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Loader2,
  LogOut,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CourseItem,
  CourseNoticeItem,
  EXAM_CLASSES,
  ExamCategory,
  ExamItem,
  ExamType,
  INITIAL_NOTES_AND_SUGGESTIONS,
  McqQuestion,
  CqQuestion,
  MentorDeleteRequest,
  MentorProfile,
  NoteOrSuggestionItem,
  ProgramGroup,
  SITE_INFO,
} from '../data/siteData';
import {
  mergeCoursesWithDefaults,
  mergeNotesWithDefaults,
} from '../lib/contentStore';
import {
  fetchCoursesFromFirestore,
  fetchNotesFromFirestore,
  fetchSiteConfigFromFirestore,
} from '../lib/firebaseService';
import {
  fetchMentorDeleteRequests,
  getSavedMentorSession,
  loginMentorWithCredentials,
  requestMentorItemDelete,
  saveMentorSession,
} from '../lib/mentorService';
import {
  fetchCourseNotices,
  fetchExamCategoriesWithDefaults,
  fetchExamsWithDemo,
  saveCourseNoticeByAdmin,
  saveExamByAdmin,
} from '../lib/platformService';
import { MentorCoursesTab } from './MentorCoursesTab';
import { MentorNotesTab } from './MentorNotesTab';
import { McqHtmlImportModal } from './McqHtmlImportModal';

interface MentorPanelProps {
  programs: ProgramGroup[];
  onBackHome: () => void;
  onContentChanged?: () => void;
}

export function MentorPanel({
  programs,
  onBackHome,
  onContentChanged,
}: MentorPanelProps) {
  const [mentor, setMentor] = useState<MentorProfile | null>(() =>
    getSavedMentorSession()
  );

  // Login states
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard states
  const [tab, setTab] = useState<'exams' | 'notices' | 'batches' | 'notes'>('exams');
  const [examListTab, setExamListTab] = useState<'published' | 'saved'>('published');
  const [examFilterClass, setExamFilterClass] = useState<string>('All');
  const [examFilterSubject, setExamFilterSubject] = useState<string>('All');
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [notices, setNotices] = useState<CourseNoticeItem[]>([]);
  const [subjectManagedCourses, setSubjectManagedCourses] = useState<CourseItem[]>([]);
  const [subjectNotes, setSubjectNotes] = useState<NoteOrSuggestionItem[]>([]);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  const allCourses: CourseItem[] = useMemo(
    () => programs.flatMap((p) => p.courses),
    [programs]
  );

  const subjectCourses = useMemo(() => {
    if (!mentor) return [];
    const subjLower = mentor.subject.trim().toLowerCase();
    const baseList = subjectManagedCourses.length > 0 ? subjectManagedCourses : allCourses;
    const matched = baseList.filter(
      (c) =>
        (c.subject || '').toLowerCase().includes(subjLower) ||
        c.title.toLowerCase().includes(subjLower) ||
        c.createdByMentorId === mentor.id
    );
    return matched.length > 0 ? matched : baseList;
  }, [allCourses, mentor, subjectManagedCourses]);

  const loadMentorData = useCallback(async () => {
    if (!mentor) return;
    setLoading(true);
    try {
      const [cats, allEx, allNot, remoteCourses, remoteNotes, siteConfig, delReqs] =
        await Promise.all([
          fetchExamCategoriesWithDefaults(),
          fetchExamsWithDemo(),
          fetchCourseNotices(),
          fetchCoursesFromFirestore(),
          fetchNotesFromFirestore(),
          fetchSiteConfigFromFirestore(),
          fetchMentorDeleteRequests(),
        ]);
      setCategories(cats);
      const subjLower = mentor.subject.trim().toLowerCase();
      setExams(
        allEx.filter(
          (e) =>
            e.createdByMentorId === mentor.id ||
            (e.subject || '').trim().toLowerCase() === subjLower
        )
      );
      setNotices(
        allNot.filter(
          (n) =>
            n.createdByMentorId === mentor.id ||
            (n.subject || '').trim().toLowerCase() === subjLower
        )
      );
      const mergedPrograms = mergeCoursesWithDefaults(
        remoteCourses,
        siteConfig.hiddenCourseIds || []
      );
      const flatCourses = mergedPrograms.flatMap((p) => p.courses);
      setSubjectManagedCourses(
        flatCourses.filter((c) => {
          const cSubj = (c.subject || '').trim().toLowerCase();
          return (
            c.createdByMentorId === mentor.id ||
            cSubj === subjLower ||
            cSubj.includes(subjLower) ||
            c.title.toLowerCase().includes(subjLower)
          );
        })
      );
      const mergedNotes = mergeNotesWithDefaults(
        remoteNotes,
        INITIAL_NOTES_AND_SUGGESTIONS,
        siteConfig.hiddenNoteIds || []
      );
      setSubjectNotes(
        mergedNotes.filter((n) => {
          const nCat = (n.category || '').trim().toLowerCase();
          return (
            n.createdByMentorId === mentor.id ||
            nCat === subjLower ||
            nCat.includes(subjLower) ||
            (subjLower.includes('math') && nCat.includes('math'))
          );
        })
      );
      setPendingDeleteIds(
        new Set(
          delReqs
            .filter((r) => r.status === 'pending' && r.mentorId === mentor.id)
            .map((r) => r.targetId)
        )
      );
    } finally {
      setLoading(false);
    }
  }, [mentor]);

  useEffect(() => {
    if (mentor) {
      loadMentorData();
    }
  }, [mentor, loadMentorData]);

  // Notice form
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeCourseId, setNoticeCourseId] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);

  // Exam form
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examBnTitle, setExamBnTitle] = useState('');
  const [examType, setExamType] = useState<ExamType>('MCQ');
  const [examCategoryId, setExamCategoryId] = useState('');
  const [examDuration, setExamDuration] = useState('20');
  const [examIsPaid, setExamIsPaid] = useState(false);
  const [examPrice, setExamPrice] = useState('0');
  const [mcqQuestions, setMcqQuestions] = useState<McqQuestion[]>([
    {
      id: `q-${Date.now()}`,
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      marks: 1,
      explanation: '',
    },
  ]);
  const [cqQuestions, setCqQuestions] = useState<CqQuestion[]>([
    {
      id: `cq-${Date.now()}`,
      prompt: '',
      subQuestions: '',
      marks: 10,
    },
  ]);
  const [savingExam, setSavingExam] = useState<'publish' | 'save' | null>(null);
  const [togglingExamId, setTogglingExamId] = useState<string | null>(null);
  const [htmlImportOpen, setHtmlImportOpen] = useState(false);

  useEffect(() => {
    if (subjectCourses.length > 0 && !noticeCourseId) {
      setNoticeCourseId(subjectCourses[0].id);
    }
  }, [subjectCourses, noticeCourseId]);

  useEffect(() => {
    if (categories.length > 0 && !examCategoryId) {
      setExamCategoryId(categories[0].id);
    }
  }, [categories, examCategoryId]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const m = await loginMentorWithCredentials(userId, password);
      setMentor(m);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'লগইন ব্যর্থ হয়েছে।');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    saveMentorSession(null);
    setMentor(null);
    setUserId('');
    setPassword('');
  };

  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeBody('');
    setNoticePinned(false);
  };

  const handleNoticeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!mentor) return;
    const course = allCourses.find((c) => c.id === noticeCourseId) || subjectCourses[0];
    if (!course) {
      flash('error', 'একটি ব্যাচ / কোর্স নির্বাচন করুন।');
      return;
    }
    setSavingNotice(true);
    try {
      await saveCourseNoticeByAdmin(
        {
          courseId: course.id,
          courseTitle: course.title,
          batchName: course.batchName || course.programTitle,
          subject: mentor.subject,
          title: noticeTitle,
          contentBn: noticeBody,
          date: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          pinned: noticePinned,
          createdByMentorId: mentor.id,
          createdByMentorName: mentor.name,
          pendingDelete: false,
        },
        editingNoticeId || undefined
      );
      resetNoticeForm();
      await loadMentorData();
      flash(
        'success',
        editingNoticeId ? 'নোটিশ আপডেট হয়েছে।' : 'ব্যাচ নোটিশ প্রকাশিত হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'নোটিশ সেভ হয়নি।');
    } finally {
      setSavingNotice(false);
    }
  };

  const resetExamForm = () => {
    setEditingExamId(null);
    setExamTitle('');
    setExamBnTitle('');
    setExamCategoryId(categories[0]?.id || 'cat-demo-free');
    setExamType('MCQ');
    setExamDuration('20');
    setExamIsPaid(false);
    setExamPrice('0');
    setMcqQuestions([
      {
        id: `q-${Date.now()}`,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        marks: 1,
        explanation: '',
      },
    ]);
    setCqQuestions([
      {
        id: `cq-${Date.now()}`,
        prompt: '',
        subQuestions: '',
        marks: 10,
        answerMode: 'both',
      },
    ]);
  };

  const submitMentorExam = async (publishNow: boolean) => {
    if (!mentor) return;
    if (!examTitle.trim()) {
      flash('error', 'পরীক্ষার শিরোনাম (Title) লিখুন।');
      return;
    }
    const validMcqs = mcqQuestions.filter((q) => q.question.trim());
    const validCqs = cqQuestions.filter((q) => q.prompt.trim());

    if (publishNow) {
      if (examType === 'MCQ' && validMcqs.length === 0) {
        flash('error', 'পাবলিশ করতে কমপক্ষে ১টি MCQ প্রশ্ন যোগ করুন।');
        return;
      }
      if (examType === 'CQ' && validCqs.length === 0) {
        flash('error', 'পাবলিশ করতে কমপক্ষে ১টি CQ প্রশ্ন যোগ করুন।');
        return;
      }
    }

    const mcqsToSave =
      examType === 'MCQ'
        ? publishNow
          ? validMcqs
          : validMcqs.length > 0
          ? validMcqs
          : mcqQuestions
        : [];
    const cqsToSave =
      examType === 'CQ'
        ? publishNow
          ? validCqs
          : validCqs.length > 0
          ? validCqs
          : cqQuestions
        : [];

    const selectedCat =
      categories.find((c) => c.id === examCategoryId) || categories[0];
    const totalMarks =
      examType === 'MCQ'
        ? Math.max(1, mcqsToSave.reduce((sum, q) => sum + Number(q.marks || 1), 0))
        : Math.max(1, cqsToSave.reduce((sum, q) => sum + Number(q.marks || 10), 0));

    const existingExam = editingExamId ? exams.find((item) => item.id === editingExamId) : undefined;
    const effectivePaidPrice = examIsPaid
      ? Math.max(0, Number(examPrice || selectedCat?.price || 0))
      : 0;

    setSavingExam(publishNow ? 'publish' : 'save');
    try {
      await saveExamByAdmin(
        {
          title: examTitle.trim(),
          bnTitle: examBnTitle.trim() || examTitle.trim(),
          categoryId: selectedCat?.id || examCategoryId,
          categoryName: selectedCat?.name || 'General',
          studentClass: selectedCat?.studentClass || 'All',
          subject: selectedCat?.subject || mentor.subject,
          type: examType,
          isPaid: examIsPaid,
          price: examIsPaid ? (effectivePaidPrice > 0 ? effectivePaidPrice : 150) : 0,
          durationMinutes: Number(examDuration || 20),
          totalMarks,
          published: publishNow,
          mcqQuestions: mcqsToSave,
          cqQuestions: cqsToSave,
          createdByMentorId: mentor.id,
          createdByMentorName: mentor.name,
          pendingDelete: existingExam?.pendingDelete ?? false,
          createdAtMs: existingExam?.createdAtMs || Date.now(),
        },
        editingExamId || undefined
      );
      const wasEdit = Boolean(editingExamId);
      resetExamForm();
      setExamListTab(publishNow ? 'published' : 'saved');
      await loadMentorData();
      flash(
        'success',
        publishNow
          ? wasEdit
            ? 'পরীক্ষার প্রশ্ন আপডেট ও প্রকাশিত হয়েছে।'
            : 'নতুন পরীক্ষা প্রকাশিত হয়েছে।'
          : wasEdit
          ? 'পরীক্ষা Saved Exam-এ সংরক্ষিত হয়েছে।'
          : 'পরীক্ষা Saved Exam-এ সংরক্ষিত হয়েছে! পরে Publish করতে পারবেন।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'পরীক্ষা সেভ হয়নি।');
    } finally {
      setSavingExam(null);
    }
  };

  const handleExamSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitMentorExam(true);
  };

  const handleToggleMentorExamPublish = async (ex: ExamItem, publishNow: boolean) => {
    if (!mentor || ex.createdByMentorId !== mentor.id) return;
    setTogglingExamId(ex.id);
    try {
      const { id, ...rest } = ex;
      await saveExamByAdmin({ ...rest, published: publishNow }, id);
      await loadMentorData();
      setExamListTab(publishNow ? 'published' : 'saved');
      flash(
        'success',
        publishNow
          ? `"${ex.title}" এখন Published Exam-এ যুক্ত হয়েছে।`
          : `"${ex.title}" Saved Exam-এ সরানো হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন হয়নি।');
    } finally {
      setTogglingExamId(null);
    }
  };

  const handleRequestDelete = async (
    targetType: MentorDeleteRequest['targetType'],
    targetId: string,
    targetTitle: string
  ) => {
    if (!mentor) return;
    try {
      await requestMentorItemDelete({
        mentor,
        targetType,
        targetId,
        targetTitle,
      });
      await loadMentorData();
      flash(
        'success',
        'ডিলিট রিকুয়েস্ট Admin অনুমোদনের জন্য পাঠানো হয়েছে (Pending)।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'রিকুয়েস্ট পাঠানো যায়নি।');
    }
  };

  /* ==================== MENTOR LOGIN ==================== */
  if (!mentor) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] physics-grid flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-5">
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
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#0B1220]">
                  Mentor Sign in
                </h1>
                <p className="text-xs text-[#64748B]">
                  {SITE_INFO.brandName} · Faculty Portal
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0B1220]">
                  User ID
                </label>
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter your User ID"
                  className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0B1220] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0B1220]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-[#CBD5E1] pl-3.5 pr-10 py-2.5 text-sm focus:border-[#0B1220] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 font-bn text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Submit
              </button>
            </form>

            <p className="border-t border-[#E2E6EC] pt-4 font-bn text-xs text-[#64748B]">
              মেন্টর অ্যাকাউন্ট শুধুমাত্র Admin কর্তৃক প্রদান করা হয়। User ID বা Password না থাকলে অ্যাডমিনের সাথে যোগাযোগ করুন।
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== MENTOR DASHBOARD ==================== */
  return (
    <div className="min-h-screen bg-[#F8F9FB] pb-16">
      <header className="bg-[#0B1220] text-white border-b border-white/10">
        <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {mentor.photoBase64 ? (
              <img
                src={mentor.photoBase64}
                alt={mentor.name}
                className="h-10 w-10 rounded-full object-cover object-top border border-[#D99A26]"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D99A26]/20 text-[#D99A26] font-bold">
                {mentor.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-display text-xl font-semibold">
                {mentor.name}{' '}
                <span className="text-xs font-sans font-semibold text-[#D99A26]">
                  · {mentor.subject} Mentor
                </span>
              </h1>
              <p className="text-xs text-[#94A3B8]">{mentor.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D99A26] px-3.5 py-1.5 text-xs font-bold text-[#0B1220]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8 space-y-6">
        {toast && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm font-bn flex items-center justify-between gap-2 ${
              toast.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <span className="flex items-center gap-2">
              {toast.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-700" />
              )}
              {toast.text}
            </span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E2E6EC] bg-white p-1.5">
          <button
            type="button"
            onClick={() => setTab('exams')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium ${
              tab === 'exams'
                ? 'bg-[#0B1220] text-white'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <FileText className="h-4 w-4" />
            Exams &amp; Questions ({exams.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('notices')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium ${
              tab === 'notices'
                ? 'bg-[#0B1220] text-white'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <Bell className="h-4 w-4" />
            Batch &amp; Class Notices ({notices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('batches')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium ${
              tab === 'batches'
                ? 'bg-[#0B1220] text-white'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Batches &amp; Recordings ({subjectManagedCourses.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium ${
              tab === 'notes'
                ? 'bg-[#0B1220] text-white'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <NotebookPen className="h-4 w-4" />
            Notes &amp; Suggestion ({subjectNotes.length})
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-12 text-center text-sm text-[#64748B]">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#D99A26]" />
            Loading your {mentor.subject} items...
          </div>
        ) : tab === 'exams' ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
            {/* Exam Creator (matches Admin Panel layout & controls) */}
            <form
              onSubmit={handleExamSubmit}
              className="xl:col-span-7 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                  {editingExamId ? 'Edit Exam' : 'Create New Exam (MCQ / CQ)'}
                </h2>
                {editingExamId && (
                  <button
                    type="button"
                    onClick={resetExamForm}
                    className="text-xs text-[#64748B] hover:text-[#0B1220]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Exam Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="e.g. SSC Physics Chapter 2 Test"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Bangla Subtitle
                  </label>
                  <input
                    type="text"
                    value={examBnTitle}
                    onChange={(e) => setExamBnTitle(e.target.value)}
                    placeholder="গতি অধ্যায় মডেল টেস্ট"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Category (Class &amp; Subject)
                  </label>
                  <select
                    value={examCategoryId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setExamCategoryId(id);
                      const cat = categories.find((c) => c.id === id);
                      if (cat) {
                        setExamIsPaid(cat.isPaid);
                        setExamPrice(String(cat.price || 0));
                      }
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.studentClass} · {c.isPaid ? `Paid ৳${c.price}` : 'Free'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Type
                  </label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as ExamType)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="CQ">CQ (Written)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Time (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={examDuration}
                    onChange={(e) => setExamDuration(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={examIsPaid}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setExamIsPaid(checked);
                      if (checked && Number(examPrice || 0) <= 0) {
                        const selectedCat = categories.find((c) => c.id === examCategoryId);
                        setExamPrice(String(selectedCat?.price || 150));
                      }
                    }}
                  />
                  Paid Exam (requires Subject purchase + Admission Roll)
                </label>
                {examIsPaid && (
                  <label className="inline-flex items-center gap-1.5 font-medium text-[#475569]">
                    Price (৳):
                    <input
                      type="number"
                      min={1}
                      value={examPrice}
                      onChange={(e) => setExamPrice(e.target.value)}
                      placeholder="150"
                      className="w-24 rounded border border-[#CBD5E1] px-2.5 py-1 font-mono-num text-xs text-[#0B1220]"
                    />
                  </label>
                )}
              </div>

              {/* Dynamic Question Builder */}
              {examType === 'MCQ' ? (
                <div className="space-y-3 border-t border-[#E2E6EC] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      MCQ Questions ({mcqQuestions.length})
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHtmlImportOpen(true)}
                        className="inline-flex items-center gap-1 rounded border border-[#D99A26]/60 bg-[#FDF6E7] px-2.5 py-1 text-xs font-semibold text-[#92600A] hover:bg-[#FBEAC6]"
                      >
                        <Code2 className="h-3.5 w-3.5" /> Import HTML
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setMcqQuestions((prev) => [
                            ...prev,
                            {
                              id: `q-${Date.now()}-${prev.length}`,
                              question: '',
                              options: ['', '', '', ''],
                              correctIndex: 0,
                              marks: 1,
                              explanation: '',
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-[#F8F9FB] px-2.5 py-1 text-xs font-semibold hover:bg-[#F1F5F9]"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add MCQ
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                    {mcqQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-xs font-bold text-[#A66E12]">
                            Q{idx + 1}
                          </span>
                          {mcqQuestions.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setMcqQuestions((prev) => prev.filter((item) => item.id !== q.id))
                              }
                              className="text-red-700 hover:underline text-[11px]"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) =>
                            setMcqQuestions((prev) =>
                              prev.map((item) =>
                                item.id === q.id ? { ...item, question: e.target.value } : item
                              )
                            )
                          }
                          placeholder="প্রশ্ন লিখুন..."
                          className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 font-bn text-sm"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oi) => {
                            const isCorrect = q.correctIndex === oi;
                            return (
                              <div
                                key={`${q.id}-opt-${oi}`}
                                className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs transition-colors ${
                                  isCorrect
                                    ? 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-500/30'
                                    : 'bg-white border-[#CBD5E1]'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`correct-${q.id}`}
                                  checked={isCorrect}
                                  aria-label={`Set Option ${oi + 1} as correct answer`}
                                  onChange={() =>
                                    setMcqQuestions((prev) =>
                                      prev.map((item) =>
                                        item.id === q.id
                                          ? { ...item, correctIndex: oi }
                                          : item
                                      )
                                    )
                                  }
                                  className="accent-emerald-600 h-4 w-4 shrink-0 cursor-pointer"
                                />
                                <span className="font-mono-num text-[10px] font-bold text-[#64748B] shrink-0">
                                  {String.fromCharCode(65 + oi)}.
                                </span>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) =>
                                    setMcqQuestions((prev) =>
                                      prev.map((item) => {
                                        if (item.id !== q.id) return item;
                                        const nextOpts = [...item.options] as [
                                          string,
                                          string,
                                          string,
                                          string,
                                        ];
                                        nextOpts[oi] = e.target.value;
                                        return { ...item, options: nextOpts };
                                      })
                                    )
                                  }
                                  placeholder={`Option ${oi + 1}`}
                                  className="w-full bg-transparent font-bn focus:outline-none"
                                />
                                {isCorrect && (
                                  <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                    সঠিক
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            value={q.explanation || ''}
                            onChange={(e) =>
                              setMcqQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === q.id
                                    ? { ...item, explanation: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="ব্যাখ্যা (ঐচ্ছিক)"
                            className="sm:col-span-3 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 font-bn text-xs"
                          />
                          <input
                            type="number"
                            min={1}
                            value={q.marks}
                            onChange={(e) =>
                              setMcqQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === q.id
                                    ? { ...item, marks: Number(e.target.value || 1) }
                                    : item
                                )
                              )
                            }
                            placeholder="Marks"
                            className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1 font-mono-num text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 border-t border-[#E2E6EC] pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      CQ Questions ({cqQuestions.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setCqQuestions((prev) => [
                          ...prev,
                          {
                            id: `cq-${Date.now()}-${prev.length}`,
                            prompt: '',
                            subQuestions: '',
                            marks: 10,
                            answerMode: 'both',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-[#F8F9FB] px-2.5 py-1 text-xs font-semibold hover:bg-[#F1F5F9]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add CQ
                    </button>
                  </div>
                  {cqQuestions.map((cq, ci) => (
                    <div
                      key={cq.id}
                      className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-xs font-bold text-[#A66E12]">
                          CQ #{ci + 1}
                        </span>
                        {cqQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCqQuestions((prev) => prev.filter((item) => item.id !== cq.id))
                            }
                            className="text-red-700 text-[11px]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        value={cq.prompt}
                        onChange={(e) =>
                          setCqQuestions((prev) =>
                            prev.map((item) =>
                              item.id === cq.id ? { ...item, prompt: e.target.value } : item
                            )
                          )
                        }
                        placeholder="উদ্দীপক / মূল প্রশ্ন লিখুন..."
                        className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-1.5 font-bn text-sm"
                      />
                      <textarea
                        rows={2}
                        value={cq.subQuestions || ''}
                        onChange={(e) =>
                          setCqQuestions((prev) =>
                            prev.map((item) =>
                              item.id === cq.id
                                ? { ...item, subQuestions: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="ক) ... খ) ... গ) ... ঘ) ..."
                        className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-1.5 font-bn text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-1">
                        <div className="sm:col-span-4 space-y-1">
                          <label className="block text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                            Marks
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={cq.marks}
                            onChange={(e) =>
                              setCqQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === cq.id
                                    ? { ...item, marks: Number(e.target.value || 10) }
                                    : item
                                )
                              )
                            }
                            className="w-full rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono-num text-xs"
                          />
                        </div>
                        <div className="sm:col-span-8 space-y-1">
                          <label className="block text-[10px] font-semibold uppercase tracking-wide text-[#64748B] font-bn">
                            উত্তর দেওয়ার ধরন (Answer Mode)
                          </label>
                          <select
                            value={cq.answerMode || 'both'}
                            onChange={(e) =>
                              setCqQuestions((prev) =>
                                prev.map((item) =>
                                  item.id === cq.id
                                    ? {
                                        ...item,
                                        answerMode: e.target.value as 'both' | 'text' | 'photo',
                                      }
                                    : item
                                )
                              )
                            }
                            className="w-full rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-bn text-xs text-[#0B1220]"
                          >
                            <option value="both">উভয় (লিখে অথবা ছবি আপলোড)</option>
                            <option value="photo">শুধু খাতায় লিখে ছবি আপলোড</option>
                            <option value="text">শুধু এইখানে টাইপ করে লিখবে</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="submit"
                  disabled={savingExam !== null}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                >
                  {savingExam === 'publish' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {savingExam === 'publish' ? 'Publishing...' : 'Publish'}
                </button>
                <button
                  type="button"
                  disabled={savingExam !== null}
                  onClick={() => submitMentorExam(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-60"
                >
                  {savingExam === 'save' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savingExam === 'save' ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>

            {/* Saved & Published Exam List */}
            {(() => {
              const savedExams = exams.filter((ex) => ex.published === false);
              const publishedExams = exams.filter((ex) => ex.published !== false);
              const tabExams = examListTab === 'saved' ? savedExams : publishedExams;
              const examSubjectsForFilter = Array.from(
                new Set(
                  [
                    ...tabExams
                      .filter((ex) => examFilterClass === 'All' || ex.studentClass === examFilterClass)
                      .map((ex) => (ex.subject || '').trim()),
                    ...categories
                      .filter((c) => examFilterClass === 'All' || c.studentClass === examFilterClass)
                      .map((c) => (c.subject || '').trim()),
                  ].filter(Boolean)
                )
              ).sort((a, b) => a.localeCompare(b));
              const shownExams = tabExams.filter((ex) => {
                if (examFilterClass !== 'All' && ex.studentClass !== examFilterClass) return false;
                if (
                  examFilterSubject !== 'All' &&
                  (ex.subject || '').trim().toLowerCase() !== examFilterSubject.toLowerCase()
                ) {
                  return false;
                }
                return true;
              });
              const hasExamFilter = examFilterClass !== 'All' || examFilterSubject !== 'All';
              return (
                <div className="xl:col-span-5 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                  <div className="grid grid-cols-2 border-b border-[#E2E6EC] bg-[#F8F9FB]">
                    <button
                      type="button"
                      onClick={() => setExamListTab('saved')}
                      className={`flex items-center justify-center gap-1.5 px-4 py-3.5 text-xs sm:text-sm font-semibold transition-colors border-b-2 ${
                        examListTab === 'saved'
                          ? 'border-[#D99A26] bg-white text-[#0B1220]'
                          : 'border-transparent text-[#64748B] hover:text-[#0B1220]'
                      }`}
                    >
                      <Save className="h-3.5 w-3.5" />
                      Saved Exam ({savedExams.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setExamListTab('published')}
                      className={`flex items-center justify-center gap-1.5 px-4 py-3.5 text-xs sm:text-sm font-semibold transition-colors border-b-2 ${
                        examListTab === 'published'
                          ? 'border-[#0B1220] bg-white text-[#0B1220]'
                          : 'border-transparent text-[#64748B] hover:text-[#0B1220]'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Published Exam ({publishedExams.length})
                    </button>
                  </div>
                  <div className="border-b border-[#E2E6EC] px-5 py-2.5 space-y-2.5">
                    <p className="font-bn text-[11px] text-[#64748B]">
                      {examListTab === 'saved'
                        ? 'সংরক্ষিত পরীক্ষাগুলো Exam Hub-এ দেখা যাবে না। প্রস্তুত হলে Publish বাটনে ক্লিক করুন।'
                        : 'নিজের তৈরি পরীক্ষা সরাসরি এডিট করতে পারবেন। ডিলিট করলে Admin অনুমোদনের জন্য Pending থাকবে।'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        aria-label="Filter exams by class"
                        value={examFilterClass}
                        onChange={(e) => {
                          setExamFilterClass(e.target.value);
                          setExamFilterSubject('All');
                        }}
                        className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1220]"
                      >
                        <option value="All">All Classes</option>
                        {EXAM_CLASSES.filter((c) => c !== 'All').map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter exams by subject"
                        value={examFilterSubject}
                        onChange={(e) => setExamFilterSubject(e.target.value)}
                        className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1220]"
                      >
                        <option value="All">All Subjects</option>
                        {examSubjectsForFilter.map((subj) => (
                          <option key={subj} value={subj}>
                            {subj}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {shownExams.length === 0 ? (
                    <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                      {hasExamFilter
                        ? 'নির্বাচিত ক্লাস ও বিষয়ের জন্য কোনো পরীক্ষা পাওয়া যায়নি।'
                        : examListTab === 'saved'
                        ? 'কোনো সংরক্ষিত (Saved) পরীক্ষা নেই।'
                        : 'কোনো প্রকাশিত (Published) পরীক্ষা নেই।'}
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#E2E6EC]">
                      {shownExams.map((ex) => {
                        const isMine = ex.createdByMentorId === mentor.id;
                        return (
                          <li key={ex.id} className="p-4 flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-[#0B1220]">
                                  {ex.title}
                                </span>
                                {ex.published === false && (
                                  <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                    Saved
                                  </span>
                                )}
                                <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold">
                                  {ex.studentClass} · {ex.type}
                                </span>
                                {ex.pendingDelete && (
                                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                    <Clock className="h-3 w-3" />
                                    Delete Pending
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#64748B]">
                                {ex.totalMarks} marks · {ex.durationMinutes} min ·{' '}
                                {ex.isPaid ? `Paid ৳${ex.price}` : 'Free'}
                              </p>
                            </div>
                            {isMine && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                {ex.published === false ? (
                                  <button
                                    type="button"
                                    disabled={togglingExamId === ex.id}
                                    onClick={() => handleToggleMentorExamPublish(ex, true)}
                                    className="inline-flex items-center gap-1 rounded bg-[#0B1220] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                                    title="Publish Exam"
                                  >
                                    {togglingExamId === ex.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Send className="h-3 w-3" />
                                    )}
                                    Publish
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={togglingExamId === ex.id}
                                    onClick={() => handleToggleMentorExamPublish(ex, false)}
                                    className="rounded border border-[#CBD5E1] p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220] disabled:opacity-60"
                                    title="Move to Saved Exam"
                                  >
                                    <Save className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingExamId(ex.id);
                                    setExamTitle(ex.title);
                                    setExamBnTitle(ex.bnTitle || '');
                                    setExamCategoryId(ex.categoryId);
                                    setExamType(ex.type);
                                    setExamDuration(String(ex.durationMinutes));
                                    setExamIsPaid(ex.isPaid);
                                    setExamPrice(String(ex.price || 0));
                                    if (ex.mcqQuestions?.length) setMcqQuestions(ex.mcqQuestions);
                                    if (ex.cqQuestions?.length) setCqQuestions(ex.cqQuestions);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="rounded border border-[#CBD5E1] p-1.5 hover:bg-[#F1F5F9]"
                                  title="Edit Exam"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                {!ex.pendingDelete && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRequestDelete('exam', ex.id, ex.title)
                                    }
                                    className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                                    title="Request Delete"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })()}

            {htmlImportOpen && (
              <McqHtmlImportModal
                onImport={(imported, mode) => {
                  setMcqQuestions((prev) => {
                    if (mode === 'replace') return imported;
                    const nonEmpty = prev.filter((item) => item.question.trim());
                    return [...nonEmpty, ...imported];
                  });
                  flash('success', `HTML থেকে ${imported.length}টি MCQ প্রশ্ন যোগ হয়েছে।`);
                }}
                onClose={() => setHtmlImportOpen(false)}
              />
            )}
          </div>
        ) : tab === 'batches' ? (
          <MentorCoursesTab
            mentor={mentor}
            courses={subjectManagedCourses}
            pendingDeleteIds={pendingDeleteIds}
            onRefresh={async () => {
              await loadMentorData();
              onContentChanged?.();
            }}
            flash={flash}
          />
        ) : tab === 'notes' ? (
          <MentorNotesTab
            mentor={mentor}
            notes={subjectNotes}
            pendingDeleteIds={pendingDeleteIds}
            onRefresh={async () => {
              await loadMentorData();
              onContentChanged?.();
            }}
            flash={flash}
          />
        ) : (
          /* BATCH NOTICES */
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={handleNoticeSubmit}
              className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                    {editingNoticeId ? 'Edit Batch Notice' : 'Batch Notice'}
                  </h2>
                  <p className="font-bn text-[11px] text-[#64748B]">
                    শুধুমাত্র {mentor.subject} সম্পর্কিত ব্যাচগুলোর জন্য নোটিশ প্রকাশ করুন।
                  </p>
                </div>
                {editingNoticeId && (
                  <button
                    type="button"
                    onClick={resetNoticeForm}
                    className="text-xs text-[#64748B]"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <select
                required
                value={noticeCourseId}
                onChange={(e) => setNoticeCourseId(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              >
                {subjectCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.programTitle} — {c.title}
                    {c.batchName ? ` (${c.batchName})` : ''}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="নোটিশের শিরোনাম..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
              />

              <textarea
                rows={4}
                required
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="ক্লাসের সময় ও নির্দেশনা লিখুন..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
              />

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#A66E12]">
                <input
                  type="checkbox"
                  checked={noticePinned}
                  onChange={(e) => setNoticePinned(e.target.checked)}
                  className="h-4 w-4 accent-[#D99A26]"
                />
                <Pin className="h-3.5 w-3.5" />
                Pin Notice
              </label>

              <button
                type="submit"
                disabled={savingNotice}
                className="w-full rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {savingNotice
                  ? 'Saving...'
                  : editingNoticeId
                  ? 'Update Notice'
                  : 'Publish Notice'}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4">
                <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                  Batch Notices ({notices.length})
                </h2>
              </div>
              {notices.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  এখনো কোনো নোটিশ প্রকাশ করা হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {notices.map((n) => {
                    const isMine = n.createdByMentorId === mentor.id;
                    return (
                      <li key={n.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                            {n.pinned && <Pin className="h-3 w-3 fill-[#D99A26] text-[#A66E12]" />}
                            <span className="font-semibold text-[#0B1220]">{n.courseTitle}</span>
                            <span>·</span>
                            <span className="font-mono-num">{n.date}</span>
                            {n.pendingDelete && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                <Clock className="h-3 w-3" />
                                Delete Pending
                              </span>
                            )}
                          </div>
                          <p className="font-bn text-sm font-semibold text-[#0B1220]">{n.title}</p>
                          <p className="font-bn text-xs text-[#475569] whitespace-pre-line">
                            {n.contentBn}
                          </p>
                        </div>
                        {isMine && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoticeId(n.id);
                                setNoticeCourseId(n.courseId);
                                setNoticeTitle(n.title);
                                setNoticeBody(n.contentBn);
                                setNoticePinned(Boolean(n.pinned));
                              }}
                              className="rounded border border-[#CBD5E1] p-1.5"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {!n.pendingDelete && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRequestDelete('courseNotice', n.id, n.title)
                                }
                                className="rounded border border-red-200 p-1.5 text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
