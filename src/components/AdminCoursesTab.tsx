import {
  ArrowDown,
  ArrowUp,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  Pencil,
  Pin,
  PlayCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdmissionRecord,
  CourseItem,
  CourseNoticeItem,
  CourseScholarshipWinner,
  ProgramId,
  PROGRAMS,
  RecordedClassItem,
  SCHOLARSHIP_TYPES,
  TuitionWaiverDiscount,
  TuitionWaiverRequest,
} from '../data/siteData';
import { mergeCoursesWithDefaults } from '../lib/contentStore';
import {
  deleteCourseInFirestore,
  saveCourseInFirestore,
  updateSiteConfigInFirestore,
} from '../lib/firebaseService';
import {
  approveTuitionWaiverByAdmin,
  clearAllTuitionWaiversByAdmin,
  deleteCourseNoticeByAdmin,
  deleteTuitionWaiverByAdmin,
  fetchAllTuitionWaiversForAdmin,
  fetchCourseNotices,
  fetchProtectedCourseAsset,
  rejectTuitionWaiverByAdmin,
  saveCourseNoticeByAdmin,
  saveProtectedCourseAssetByAdmin,
} from '../lib/platformService';
import {
  attachCourseScholarshipPhoto,
  deleteCourseScholarshipByAdmin,
  fetchCourseScholarships,
  generateScholarshipCertificateId,
  saveCourseScholarshipByAdmin,
} from '../lib/scholarshipService';
import {
  PrintableScholarshipCertificate,
  UnifiedScholarshipCertificateData,
} from './AdminPrintViews';
import { OfficialNoticeModal } from './OfficialNoticeDocument';

interface AdminCoursesTabProps {
  remoteCourses: CourseItem[];
  hiddenCourseIds: string[];
  admissions: AdmissionRecord[];
  signatureUrl?: string;
  officialSignatureUrl?: string;
  coordinatorSignatureUrl?: string;
  directorSignatureUrl?: string;
  onRefresh: () => Promise<void>;
  onContentChanged?: () => void;
  flash: (kind: 'success' | 'error', text: string) => void;
}

const PROGRAM_OPTIONS = PROGRAMS.map((p) => ({
  id: p.id,
  title: p.title,
}));

function todayShort(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AdminCoursesTab({
  remoteCourses,
  hiddenCourseIds,
  admissions,
  signatureUrl,
  officialSignatureUrl,
  coordinatorSignatureUrl,
  directorSignatureUrl,
  onRefresh,
  onContentChanged,
  flash,
}: AdminCoursesTabProps) {
  const [subTab, setSubTab] = useState<'courses' | 'notices' | 'scholarship' | 'waivers'>('courses');

  // Tuition Waiver Requests state
  const [waivers, setWaivers] = useState<TuitionWaiverRequest[]>([]);
  const [loadingWaivers, setLoadingWaivers] = useState(false);
  const [waiverDiscountDraft, setWaiverDiscountDraft] = useState<Record<string, TuitionWaiverDiscount>>({});
  const [rejectingWaiver, setRejectingWaiver] = useState<TuitionWaiverRequest | null>(null);
  const [waiverRejectReason, setWaiverRejectReason] = useState('');
  const [waiverBusyId, setWaiverBusyId] = useState<string | null>(null);
  const [confirmClearWaivers, setConfirmClearWaivers] = useState(false);

  const loadWaivers = async () => {
    setLoadingWaivers(true);
    try {
      const list = await fetchAllTuitionWaiversForAdmin();
      setWaivers(list);
    } finally {
      setLoadingWaivers(false);
    }
  };

  useEffect(() => {
    loadWaivers();
  }, []);

  // Courses CRUD state
  const [filterProgram, setFilterProgram] = useState<'all' | ProgramId>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [programId, setProgramId] = useState<ProgramId>('ssc');
  const [subject, setSubject] = useState('');
  const [batchName, setBatchName] = useState('Batch 01');
  const [title, setTitle] = useState('');
  const [bnTitle, setBnTitle] = useState('');
  const [code, setCode] = useState('');
  const [summary, setSummary] = useState('');
  const [bnSummary, setBnSummary] = useState('');
  const [topicsText, setTopicsText] = useState('');
  const [focus, setFocus] = useState('');
  const [medium, setMedium] = useState('Bangla & English');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState<number>(0);
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  // Recorded Classes editor modal state
  const [recordingCourse, setRecordingCourse] = useState<CourseItem | null>(null);
  const [recordings, setRecordings] = useState<RecordedClassItem[]>([]);
  const [loadingRecordings, setLoadingRecordings] = useState(false);
  const [savingRecordings, setSavingRecordings] = useState(false);
  const [newRecTitle, setNewRecTitle] = useState('');
  const [newRecUrl, setNewRecUrl] = useState('');

  // Batch Notices state (completely separate from general site Notices)
  const [batchNotices, setBatchNotices] = useState<CourseNoticeItem[]>([]);
  const [loadingNotices, setLoadingNotices] = useState(false);
  const [noticeEditingId, setNoticeEditingId] = useState<string | null>(null);
  const [noticeCourseId, setNoticeCourseId] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);
  const [confirmDeleteNoticeId, setConfirmDeleteNoticeId] = useState<string | null>(null);
  const [selectedNoticeView, setSelectedNoticeView] = useState<CourseNoticeItem | null>(null);

  const defaultCourseIds = useMemo(() => {
    const ids = new Set<string>();
    PROGRAMS.forEach((p) => p.courses.forEach((c) => ids.add(c.id)));
    return ids;
  }, []);

  const mergedPrograms = useMemo(
    () => mergeCoursesWithDefaults(remoteCourses, hiddenCourseIds),
    [remoteCourses, hiddenCourseIds]
  );

  const allCoursesFlat = useMemo(() => {
    const list: CourseItem[] = [];
    mergedPrograms.forEach((p) => p.courses.forEach((c) => list.push(c)));
    return list;
  }, [mergedPrograms]);

  const visibleCourses = useMemo(() => {
    const list: CourseItem[] = [];
    mergedPrograms.forEach((p) => {
      if (filterProgram === 'all' || p.id === filterProgram) {
        p.courses.forEach((c) => list.push(c));
      }
    });
    return list;
  }, [filterProgram, mergedPrograms]);

  const loadBatchNotices = async () => {
    setLoadingNotices(true);
    try {
      const list = await fetchCourseNotices();
      setBatchNotices(list);
    } finally {
      setLoadingNotices(false);
    }
  };

  // Course / Batch Scholarship state
  const [courseScholarships, setCourseScholarships] = useState<CourseScholarshipWinner[]>(
    []
  );
  const [loadingSchAwards, setLoadingSchAwards] = useState(false);
  const [schEditingId, setSchEditingId] = useState<string | null>(null);
  const [schCertificateId, setSchCertificateId] = useState('');
  const [schCourseId, setSchCourseId] = useState<string>('');
  const [schRoll, setSchRoll] = useState('');
  const [schStudentName, setSchStudentName] = useState('');
  const [schInstitution, setSchInstitution] = useState('');
  const [schPhone, setSchPhone] = useState('');
  const [schYear, setSchYear] = useState(String(new Date().getFullYear()));
  const [schType, setSchType] = useState<string>(SCHOLARSHIP_TYPES[0]);
  const [schCustomType, setSchCustomType] = useState('');
  const [schNote, setSchNote] = useState('');
  const [savingSchAward, setSavingSchAward] = useState(false);
  const [schFilterCourseId, setSchFilterCourseId] = useState<string>('all');
  const [certPreview, setCertPreview] = useState<UnifiedScholarshipCertificateData | null>(
    null
  );

  const loadCourseScholarships = async () => {
    setLoadingSchAwards(true);
    try {
      const list = await fetchCourseScholarships();
      setCourseScholarships(list);
    } finally {
      setLoadingSchAwards(false);
    }
  };

  useEffect(() => {
    if (subTab === 'notices') {
      loadBatchNotices();
    } else if (subTab === 'scholarship') {
      loadCourseScholarships();
    }
  }, [subTab]);

  useEffect(() => {
    if (!noticeCourseId && allCoursesFlat.length > 0) {
      setNoticeCourseId(allCoursesFlat[0].id);
    }
    if (!schCourseId && allCoursesFlat.length > 0) {
      setSchCourseId(allCoursesFlat[0].id);
    }
  }, [allCoursesFlat, noticeCourseId, schCourseId]);

  const selectedSchCourse = useMemo(
    () => allCoursesFlat.find((c) => c.id === schCourseId) || null,
    [allCoursesFlat, schCourseId]
  );

  const matchedAdmissionStudent = useMemo(() => {
    const clean = schRoll.trim().toUpperCase();
    if (!clean) return null;
    return (
      admissions.find((a) => a.rollNo && a.rollNo.trim().toUpperCase() === clean) || null
    );
  }, [admissions, schRoll]);

  // Silently sync missing student photos from admissions into existing course scholarship records
  const syncedCoursePhotoIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (admissions.length === 0 || courseScholarships.length === 0) return;
    const toBackfill = courseScholarships
      .filter((item) => !item.photoBase64 && !syncedCoursePhotoIdsRef.current.has(item.id))
      .map((item) => {
        const cleanRoll = (item.rollNo || '').trim().toUpperCase();
        if (!cleanRoll) return null;
        const match = admissions.find(
          (a) => a.rollNo && a.rollNo.trim().toUpperCase() === cleanRoll && a.photoBase64
        );
        if (!match?.photoBase64) return null;
        return { id: item.id, photoBase64: match.photoBase64 };
      })
      .filter((entry): entry is { id: string; photoBase64: string } => Boolean(entry));

    if (toBackfill.length === 0) return;
    toBackfill.forEach((entry) => syncedCoursePhotoIdsRef.current.add(entry.id));
    Promise.all(
      toBackfill.map((entry) =>
        attachCourseScholarshipPhoto(entry.id, entry.photoBase64).catch(() => null)
      )
    ).then(() => {
      setCourseScholarships((prev) =>
        prev.map((item) => {
          const hit = toBackfill.find((entry) => entry.id === item.id);
          return hit ? { ...item, photoBase64: hit.photoBase64 } : item;
        })
      );
    });
  }, [admissions, courseScholarships]);

  const handleSchRollChange = (raw: string) => {
    const upper = raw.toUpperCase();
    setSchRoll(upper);
    const clean = upper.trim();
    if (!clean) return;
    const found = admissions.find(
      (a) => a.rollNo && a.rollNo.trim().toUpperCase() === clean
    );
    if (found) {
      setSchStudentName(found.studentName);
      setSchInstitution(found.institution || '');
      setSchPhone(found.phone || '');
    }
  };

  const resetSchAwardForm = () => {
    setSchEditingId(null);
    setSchCertificateId('');
    setSchRoll('');
    setSchStudentName('');
    setSchInstitution('');
    setSchPhone('');
    setSchYear(String(new Date().getFullYear()));
    setSchType(SCHOLARSHIP_TYPES[0]);
    setSchCustomType('');
    setSchNote('');
  };

  const effectiveSchType =
    schType === '__custom__' ? schCustomType.trim() : schType.trim();

  const handleSchAwardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSchCourse) {
      flash('error', 'একটি ব্যাচ / কোর্স নির্বাচন করুন।');
      return;
    }
    if (!effectiveSchType) {
      flash('error', 'বৃত্তির ধরন নির্বাচন বা লিখুন।');
      return;
    }
    setSavingSchAward(true);
    try {
      const saved = await saveCourseScholarshipByAdmin(
        {
          certificateId: schCertificateId.trim().toUpperCase() || undefined,
          courseId: selectedSchCourse.id,
          courseTitle: selectedSchCourse.title,
          batchName: selectedSchCourse.batchName || 'Batch 01',
          rollNo: schRoll,
          studentName: schStudentName,
          institution: schInstitution,
          phone: schPhone,
          photoBase64: matchedAdmissionStudent?.photoBase64 || undefined,
          year: schYear,
          scholarshipType: effectiveSchType,
          note: schNote,
          issuedAt: todayShort(),
        },
        schEditingId || undefined
      );
      resetSchAwardForm();
      await loadCourseScholarships();
      flash(
        'success',
        `কোর্স স্কলারশিপ রেকর্ড সংরক্ষিত হয়েছে। Certificate ID: ${saved.certificateId}`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingSchAward(false);
    }
  };

  const filteredCourseScholarships = useMemo(
    () =>
      schFilterCourseId === 'all'
        ? courseScholarships
        : courseScholarships.filter((x) => x.courseId === schFilterCourseId),
    [courseScholarships, schFilterCourseId]
  );

  const resetForm = () => {
    setEditingId(null);
    setProgramId('ssc');
    setSubject('');
    setBatchName('Batch 01');
    setTitle('');
    setBnTitle('');
    setCode('');
    setSummary('');
    setBnSummary('');
    setTopicsText('');
    setFocus('');
    setMedium('Bangla & English');
    setIsPaid(false);
    setPrice(0);
    setPinned(false);
  };

  const handleEdit = (course: CourseItem) => {
    setEditingId(course.id);
    setProgramId(course.programId);
    setSubject(course.subject || '');
    setBatchName(course.batchName || 'Batch 01');
    setTitle(course.title);
    setBnTitle(course.bnTitle || '');
    setCode(course.code || '');
    setSummary(course.summary || '');
    setBnSummary(course.bnSummary || '');
    setTopicsText((course.topics || []).join('\n'));
    setFocus(course.focus || '');
    setMedium(course.medium || 'Bangla & English');
    setIsPaid(Boolean(course.isPaid));
    setPrice(Number(course.price || 0));
    setPinned(Boolean(course.pinned));
    setSubTab('courses');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePin = async (course: CourseItem) => {
    try {
      await saveCourseInFirestore(
        {
          ...course,
          pinned: !course.pinned,
        },
        course.id
      );
      await onRefresh();
      onContentChanged?.();
      flash(
        'success',
        !course.pinned
          ? `"${course.title}" পিন করা হয়েছে।`
          : `"${course.title}" আনপিন করা হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'পিন আপডেট করা যায়নি।');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      flash('error', 'Course Title লিখুন।');
      return;
    }
    const programMeta =
      PROGRAM_OPTIONS.find((p) => p.id === programId) || PROGRAM_OPTIONS[0];
    const topics = topicsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await saveCourseInFirestore(
        {
          programId,
          programTitle: programMeta.title,
          subject: subject.trim() || title.trim(),
          batchName: batchName.trim() || 'Batch 01',
          title: title.trim(),
          bnTitle: (bnTitle || title).trim(),
          code: code.trim() || `${programId.toUpperCase()}-BATCH`,
          summary: summary.trim() || `${title.trim()} program module.`,
          bnSummary: (bnSummary || summary).trim(),
          topics,
          focus: focus.trim() || 'Concept clarity & structured problem solving',
          medium: medium.trim() || 'Bangla & English',
          isPaid,
          price: isPaid ? Math.max(0, Number(price || 0)) : 0,
          pinned,
        },
        editingId || undefined
      );

      if (editingId && hiddenCourseIds.includes(editingId)) {
        await updateSiteConfigInFirestore({
          hiddenCourseIds: hiddenCourseIds.filter((id) => id !== editingId),
        });
      }

      flash(
        'success',
        editingId
          ? `কোর্স "${title.trim()}" সফলভাবে আপডেট হয়েছে।`
          : `নতুন কোর্স "${title.trim()}" যুক্ত হয়েছে।`
      );
      resetForm();
      await onRefresh();
      onContentChanged?.();
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'কোর্স সেভ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course: CourseItem) => {
    setBusyDeleteId(course.id);
    try {
      if (defaultCourseIds.has(course.id)) {
        const nextHidden = Array.from(new Set([...hiddenCourseIds, course.id]));
        await updateSiteConfigInFirestore({ hiddenCourseIds: nextHidden });
        await deleteCourseInFirestore(course.id).catch(() => {});
      } else {
        await deleteCourseInFirestore(course.id);
      }
      setConfirmDeleteId(null);
      if (editingId === course.id) resetForm();
      await onRefresh();
      onContentChanged?.();
      flash('success', `কোর্স "${course.title}" ডিলিট করা হয়েছে।`);
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    } finally {
      setBusyDeleteId(null);
    }
  };

  const handleRestoreDefaults = async () => {
    setBusyDeleteId('restore-all');
    try {
      await updateSiteConfigInFirestore({ hiddenCourseIds: [] });
      await onRefresh();
      onContentChanged?.();
      flash('success', 'সব লুকানো ডিফল্ট কোর্স ফিরিয়ে আনা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'রিস্টোর করা যায়নি।');
    } finally {
      setBusyDeleteId(null);
    }
  };

  /* ==================== RECORDED CLASSES MODAL ==================== */

  const openRecordingsModal = async (course: CourseItem) => {
    setRecordingCourse(course);
    setNewRecTitle('');
    setNewRecUrl('');
    setLoadingRecordings(true);
    try {
      const asset = await fetchProtectedCourseAsset(course.id);
      const list = (asset?.recordedClasses || []).sort(
        (a, b) => (a.order || 0) - (b.order || 0)
      );
      setRecordings(list);
    } finally {
      setLoadingRecordings(false);
    }
  };

  const handleAddRecording = () => {
    const t = newRecTitle.trim();
    const u = newRecUrl.trim();
    if (!t || !u) {
      flash('error', 'ক্লাসের শিরোনাম এবং YouTube / Google Drive লিংক দিন।');
      return;
    }
    setRecordings((prev) => [
      ...prev,
      {
        id: `rec_${Date.now()}`,
        order: prev.length + 1,
        title: t,
        url: u.startsWith('http') ? u : `https://${u}`,
        addedAt: todayShort(),
      },
    ]);
    setNewRecTitle('');
    setNewRecUrl('');
  };

  const moveRecording = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= recordings.length) return;
    setRecordings((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy.map((r, i) => ({ ...r, order: i + 1 }));
    });
  };

  const handleSaveRecordings = async () => {
    if (!recordingCourse) return;
    setSavingRecordings(true);
    try {
      await saveProtectedCourseAssetByAdmin({
        courseId: recordingCourse.id,
        recordedClasses: recordings,
      });
      flash(
        'success',
        `"${recordingCourse.title}" ব্যাচের ${recordings.length}টি রেকর্ড ক্লাস লিংক সংরক্ষিত হয়েছে।`
      );
      setRecordingCourse(null);
    } catch (err) {
      flash(
        'error',
        err instanceof Error ? err.message : 'রেকর্ড ক্লাস সংরক্ষণ করা যায়নি।'
      );
    } finally {
      setSavingRecordings(false);
    }
  };

  /* ==================== BATCH NOTICES ==================== */

  const resetNoticeForm = () => {
    setNoticeEditingId(null);
    setNoticeTitle('');
    setNoticeBody('');
    setNoticePinned(false);
  };

  const handleNoticeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noticeCourseId) {
      flash('error', 'প্রথমে একটি ব্যাচ নির্বাচন করুন।');
      return;
    }
    if (!noticeTitle.trim() || !noticeBody.trim()) {
      flash('error', 'নোটিশের শিরোনাম ও বিবরণ লিখুন।');
      return;
    }
    const course = allCoursesFlat.find((c) => c.id === noticeCourseId);
    if (!course) {
      flash('error', 'নির্বাচিত ব্যাচটি পাওয়া যায়নি।');
      return;
    }
    setSavingNotice(true);
    try {
      await saveCourseNoticeByAdmin(
        {
          courseId: course.id,
          courseTitle: course.title,
          batchName: course.batchName || 'Batch 01',
          title: noticeTitle.trim(),
          contentBn: noticeBody.trim(),
          date: todayShort(),
          pinned: noticePinned,
        },
        noticeEditingId || undefined
      );
      flash(
        'success',
        noticeEditingId
          ? 'ব্যাচ নোটিশ আপডেট হয়েছে।'
          : `"${course.title} (${course.batchName || 'Batch 01'})" ব্যাচের জন্য নোটিশ প্রকাশিত হয়েছে।`
      );
      resetNoticeForm();
      await loadBatchNotices();
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'নোটিশ সেভ করা যায়নি।');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      await deleteCourseNoticeByAdmin(id);
      setConfirmDeleteNoticeId(null);
      if (noticeEditingId === id) resetNoticeForm();
      await loadBatchNotices();
      flash('success', 'ব্যাচ নোটিশ ডিলিট করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    }
  };

  return (
    <div className="space-y-5">
      {/* Inner Sub-Tabs inside Courses Tab */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E6EC] bg-white p-1.5 w-fit">
        <button
          type="button"
          onClick={() => setSubTab('courses')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'courses'
              ? 'bg-[#0B192C] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          <BookOpen className="h-4 w-4 text-[#C59B27]" />
          Courses &amp; Batches ({allCoursesFlat.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('notices')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'notices'
              ? 'bg-[#0B192C] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          <Bell className="h-4 w-4 text-[#C59B27]" />
          Batch Notices ({batchNotices.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('scholarship')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'scholarship'
              ? 'bg-[#0B192C] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          <Award className="h-4 w-4 text-[#C59B27]" />
          Scholarship ({courseScholarships.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('waivers')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'waivers'
              ? 'bg-[#0B192C] text-white'
              : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          <GraduationCap className="h-4 w-4 text-[#C59B27]" />
          Waiver Requests ({waivers.length})
        </button>
      </div>

      {/* ==================== SUB-TAB 1: COURSES & BATCHES ==================== */}
      {subTab === 'courses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Create / Edit Course Batch Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#E2E6EC] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  {editingId ? 'Edit Course / Batch' : 'Add New Course / Batch'}
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  Class → Subject → Batch ও পেইড মূল্য নির্ধারণ করুন।
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-md p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"
                  aria-label="Cancel edit"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Class / Program *
                </label>
                <select
                  value={programId}
                  onChange={(e) => setProgramId(e.target.value as ProgramId)}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
                >
                  {PROGRAM_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Batch Name *
                </label>
                <input
                  type="text"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. Batch 01"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Subject *
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Physics"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Course Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. SSC-PHY-B01"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm focus:border-[#0B192C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Course Title (English) *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Physics 1st Paper (Batch 01)"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Course Title (Bangla)
              </label>
              <input
                type="text"
                value={bnTitle}
                onChange={(e) => setBnTitle(e.target.value)}
                placeholder="যেমন: পদার্থবিজ্ঞান ১ম পত্র — ব্যাচ ০১"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B192C] focus:outline-none"
              />
            </div>

            {/* Paid & Pin Controls */}
            <div className="rounded-lg border border-[#E2E6EC] bg-[#FAF8F3] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0B192C]">
                  <input
                    type="checkbox"
                    checked={isPaid}
                    onChange={(e) => setIsPaid(e.target.checked)}
                    className="h-4 w-4 accent-[#0B192C]"
                  />
                  Paid Batch Course (পেইড ব্যাচ)
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#A66E12]">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="h-4 w-4 accent-[#C59B27]"
                  />
                  <Pin className="h-3.5 w-3.5" />
                  Pin to Top
                </label>
              </div>

              {isPaid && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Batch Price / Cost (৳ BDT) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                    placeholder="e.g. 1200"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 font-mono-num text-sm focus:border-[#0B192C] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Summary (English)
              </label>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short overview of this batch..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Summary (Bangla)
              </label>
              <textarea
                rows={2}
                value={bnSummary}
                onChange={(e) => setBnSummary(e.target.value)}
                placeholder="ব্যাচটির সংক্ষিপ্ত বাংলা বিবরণ..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B192C] focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Key Topics / Chapters (প্রতি লাইনে একটি)
              </label>
              <textarea
                rows={3}
                value={topicsText}
                onChange={(e) => setTopicsText(e.target.value)}
                placeholder={'Vector & Calculus\nNewtonian Mechanics\nWork, Energy & Power'}
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B192C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Focus
                </label>
                <input
                  type="text"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="Board & Admission"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Medium
                </label>
                <input
                  type="text"
                  value={medium}
                  onChange={(e) => setMedium(e.target.value)}
                  placeholder="Bangla & English"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 text-[#C59B27]" />
                )}
                {editingId ? 'Update Course' : 'Add Course / Batch'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-md border border-[#CBD5E1] px-4 py-2.5 text-sm text-[#475569] hover:bg-[#F8F9FB]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Right: All Courses & Batches List */}
          <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0B192C] flex items-center gap-2">
                  <BookOpen className="h-4.5 w-4.5 text-[#A66E12]" />
                  Manage Courses &amp; Batches ({visibleCourses.length})
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  পিন করা কোর্স সবার উপরে দেখাবে। “Recordings” থেকে ব্যাচভিত্তিক ভিডিও লিংক দিন।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {hiddenCourseIds.length > 0 && (
                  <button
                    type="button"
                    disabled={busyDeleteId === 'restore-all'}
                    onClick={handleRestoreDefaults}
                    className="inline-flex items-center gap-1 rounded-md border border-[#C59B27]/50 bg-[#FDF6E7] px-2.5 py-1.5 text-xs font-medium text-[#A66E12] hover:bg-[#FBEAC6]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore ({hiddenCourseIds.length})
                  </button>
                )}
                <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 text-xs">
                  {(['all', 'ssc', 'hsc', 'undergraduate'] as const).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setFilterProgram(pid)}
                      className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                        filterProgram === pid
                          ? 'bg-white text-[#0B192C] shadow-xs'
                          : 'text-[#475569]'
                      }`}
                    >
                      {pid === 'all'
                        ? 'All'
                        : pid === 'undergraduate'
                        ? 'UG'
                        : pid.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {visibleCourses.length === 0 ? (
              <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                এই প্রোগ্রামে কোনো কোর্স নেই। বাম পাশের ফর্ম থেকে নতুন কোর্স/ব্যাচ যোগ করুন।
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E6EC]">
                {visibleCourses.map((course) => {
                  const isDefault = defaultCourseIds.has(course.id);
                  const isOverridden =
                    isDefault && remoteCourses.some((rc) => rc.id === course.id);
                  return (
                    <li
                      key={course.id}
                      className={`p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between hover:bg-[#F8F9FB]/60 ${
                        course.pinned ? 'bg-[#FAF8F3]/60' : ''
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {course.pinned && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] border border-[#C59B27]/50 px-1.5 py-0.5 text-[10px] font-bold text-[#A66E12]">
                              <Pin className="h-2.5 w-2.5 fill-[#C59B27]" />
                              Pinned
                            </span>
                          )}
                          <span className="font-mono-num font-semibold text-[#A66E12]">
                            {course.code}
                          </span>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="font-medium text-[#475569]">
                            {course.programTitle}
                            {course.subject ? ` › ${course.subject}` : ''}
                            {course.batchName ? ` › ${course.batchName}` : ''}
                          </span>
                          {course.isPaid ? (
                            <span className="rounded bg-[#0B192C] px-1.5 py-0.5 text-[10px] font-bold text-[#C59B27] font-mono-num">
                              Paid · ৳{course.price || 0}
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              Free
                            </span>
                          )}
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              isDefault
                                ? isOverridden
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-[#F1F5F9] text-[#475569] border border-[#E2E6EC]'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {isDefault
                              ? isOverridden
                                ? 'Edited'
                                : 'Default'
                              : 'Custom'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-[#0B192C]">
                          {course.title}
                        </h3>
                        <p className="font-bn text-xs text-[#64748B]">{course.bnTitle}</p>
                        <p className="font-bn text-xs text-[#475569] leading-relaxed">
                          {course.bnSummary || course.summary}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openRecordingsModal(course)}
                          title="Manage Recorded Classes"
                          className="inline-flex items-center gap-1 rounded-md border border-[#C59B27]/50 bg-[#FDF6E7] px-2.5 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-[#A66E12]" />
                          Recordings
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePin(course)}
                          title={course.pinned ? 'Unpin course' : 'Pin course'}
                          className={`rounded-md border p-1.5 transition-colors ${
                            course.pinned
                              ? 'border-[#C59B27] bg-[#FDF6E7] text-[#A66E12]'
                              : 'border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0B192C]'
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(course)}
                          title="Edit course"
                          className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B192C] hover:bg-[#F1F5F9]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        {confirmDeleteId === course.id ? (
                          <button
                            type="button"
                            disabled={busyDeleteId === course.id}
                            onClick={() => handleDelete(course)}
                            className="rounded-md bg-red-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            {busyDeleteId === course.id ? '...' : 'Confirm'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(course.id)}
                            title="Delete course"
                            aria-label="Delete course"
                            className="rounded-md border border-[#E2E6EC] bg-white p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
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

      {/* ==================== SUB-TAB 2: BATCH-SPECIFIC NOTICES ==================== */}
      {subTab === 'notices' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handleNoticeSubmit}
            className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
          >
            <div className="border-b border-[#E2E6EC] pb-3">
              <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                {noticeEditingId ? 'Edit Batch Notice' : 'Publish Batch Notice'}
              </h2>
              <p className="font-bn text-xs text-[#64748B]">
                এই নোটিশ শুধু নির্বাচিত ব্যাচের শিক্ষার্থীরা তাদের User Panel-এ দেখতে পাবে (সাধারণ Notice Board-এ যাবে না)।
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Select Batch / Course *
              </label>
              <select
                required
                value={noticeCourseId}
                onChange={(e) => setNoticeCourseId(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
              >
                {allCoursesFlat.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.programTitle} › {c.subject || c.title} › {c.batchName || 'Batch 01'} ({c.title})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Notice Title *
              </label>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="যেমন: আগামীকাল রাত ৮টায় ভেক্টর ক্লাস"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B192C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Details (ক্লাসের সময়, লিংক ও নির্দেশনা) *
              </label>
              <textarea
                rows={4}
                required
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="ক্লাস কীভাবে হবে, সময়সূচি, Zoom/Meet/Drive নির্দেশনা লিখুন..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B192C] focus:outline-none"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#A66E12]">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="h-4 w-4 accent-[#C59B27]"
              />
              <Pin className="h-3.5 w-3.5" />
              Pin this batch notice
            </label>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={savingNotice}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
              >
                {savingNotice ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4 text-[#C59B27]" />
                )}
                {noticeEditingId ? 'Update Batch Notice' : 'Publish to Batch'}
              </button>
              {noticeEditingId && (
                <button
                  type="button"
                  onClick={resetNoticeForm}
                  className="rounded-md border border-[#CBD5E1] px-4 py-2.5 text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] p-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                Published Batch Notices ({batchNotices.length})
              </h2>
              <button
                type="button"
                onClick={loadBatchNotices}
                className="text-xs font-semibold text-[#A66E12] hover:underline"
              >
                Refresh
              </button>
            </div>

            {loadingNotices ? (
              <div className="p-10 text-center text-sm text-[#64748B]">Loading...</div>
            ) : batchNotices.length === 0 ? (
              <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                এখনো কোনো ব্যাচ-ভিত্তিক নোটিশ প্রকাশিত হয়নি।
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E6EC]">
                {batchNotices.map((n) => (
                  <li
                    key={n.id}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAF8F3] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedNoticeView(n)}
                      className="min-w-0 flex-1 text-left space-y-1 group"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {n.pinned && (
                          <span className="rounded bg-[#FDF6E7] border border-[#C59B27]/50 px-1.5 py-0.5 text-[10px] font-bold text-[#A66E12]">
                            Pinned
                          </span>
                        )}
                        <span className="rounded bg-[#0B192C] px-2 py-0.5 text-[10px] font-semibold text-[#C59B27]">
                          {n.courseTitle} · {n.batchName}
                        </span>
                        <span className="text-[#64748B] font-mono-num">{n.date}</span>
                      </div>
                      <h3 className="font-bn text-sm sm:text-base font-semibold text-[#0B192C] group-hover:text-[#A66E12] transition-colors">
                        {n.title}
                      </h3>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        title="Edit Batch Notice"
                        onClick={(e) => {
                          e.stopPropagation();
                          setNoticeEditingId(n.id);
                          setNoticeCourseId(n.courseId);
                          setNoticeTitle(n.title);
                          setNoticeBody(n.contentBn);
                          setNoticePinned(Boolean(n.pinned));
                        }}
                        className="rounded-md border border-[#CBD5E1] bg-white p-1.5 hover:bg-[#F1F5F9]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {confirmDeleteNoticeId === n.id ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNotice(n.id);
                          }}
                          className="rounded-md bg-red-700 px-2.5 py-1 text-xs font-medium text-white"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Delete Batch Notice"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteNoticeId(n.id);
                          }}
                          className="rounded-md border border-[#E2E6EC] bg-white p-1.5 text-[#64748B] hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 3: COURSE / BATCH SCHOLARSHIP ==================== */}
      {subTab === 'scholarship' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handleSchAwardSubmit}
            className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  {schEditingId ? 'Edit Batch Scholarship' : 'Assign Course Scholarship'}
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  Batch সিলেক্ট করে শিক্ষার্থীর রোল লিখলেই তথ্য অটো-ফিল হবে এবং সার্টিফিকেট তৈরি করা যাবে।
                </p>
              </div>
              {schEditingId && (
                <button
                  type="button"
                  onClick={resetSchAwardForm}
                  className="text-xs text-[#64748B]"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Select Batch / Course *
              </label>
              <select
                required
                value={schCourseId}
                onChange={(e) => setSchCourseId(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium"
              >
                {allCoursesFlat.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} — {c.batchName || 'Batch 01'}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Admission Roll No *
                </label>
                <input
                  type="text"
                  required
                  value={schRoll}
                  onChange={(e) => handleSchRollChange(e.target.value)}
                  placeholder="e.g. SSP-101"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Session / Year *
                </label>
                <input
                  type="text"
                  required
                  value={schYear}
                  onChange={(e) => setSchYear(e.target.value)}
                  placeholder="e.g. 2026"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                />
              </div>
            </div>

            {/* Auto-lookup match banner + instant unified Certificate button */}
            {matchedAdmissionStudent && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-bn text-emerald-950">
                  <p className="font-bold">
                    ✓ পাওয়া গেছে: {matchedAdmissionStudent.studentName}
                  </p>
                  <p className="text-emerald-800">
                    {matchedAdmissionStudent.programTitle}
                    {matchedAdmissionStudent.institution
                      ? ` · ${matchedAdmissionStudent.institution}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCertPreview({
                      rollNo: schRoll.trim().toUpperCase(),
                      studentName:
                        schStudentName.trim() || matchedAdmissionStudent.studentName,
                      classOrBatchLabel: selectedSchCourse
                        ? `${selectedSchCourse.title} (${selectedSchCourse.batchName || 'Batch 01'})`
                        : matchedAdmissionStudent.programTitle,
                      institution:
                        schInstitution.trim() ||
                        matchedAdmissionStudent.institution ||
                        undefined,
                      scholarshipType: effectiveSchType || SCHOLARSHIP_TYPES[0],
                      year: schYear.trim() || String(new Date().getFullYear()),
                      note: schNote.trim() || undefined,
                      sourceLabel: 'Course Scholarship Program',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#132947]"
                >
                  <Award className="h-3.5 w-3.5 text-[#C59B27]" />
                  Certificate তৈরি করুন
                </button>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Student Name *
              </label>
              <input
                type="text"
                required
                value={schStudentName}
                onChange={(e) => setSchStudentName(e.target.value)}
                placeholder="Auto-filled from Roll or enter manually"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Scholarship Type *
              </label>
              <select
                value={schType}
                onChange={(e) => setSchType(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium"
              >
                {SCHOLARSHIP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="__custom__">Custom / Other...</option>
              </select>
            </div>

            {schType === '__custom__' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Custom Scholarship Type *
                </label>
                <input
                  type="text"
                  required
                  value={schCustomType}
                  onChange={(e) => setSchCustomType(e.target.value)}
                  placeholder="e.g. Full Free Batch Stipend"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Institution (Optional)
                </label>
                <input
                  type="text"
                  value={schInstitution}
                  onChange={(e) => setSchInstitution(e.target.value)}
                  placeholder="School / College"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                  Phone (Optional)
                </label>
                <input
                  type="text"
                  value={schPhone}
                  onChange={(e) => setSchPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                Certificate Note / Waiver Info (Optional)
              </label>
              <input
                type="text"
                value={schNote}
                onChange={(e) => setSchNote(e.target.value)}
                placeholder="e.g. 100% Tuition Waiver · Batch Topper"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-medium text-[#0B192C]">
                  Certificate ID (SCSSP-7 Digits)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const existingIds = new Set(
                      courseScholarships
                        .map((x) => (x.certificateId || '').trim().toUpperCase())
                        .filter(Boolean)
                    );
                    setSchCertificateId(generateScholarshipCertificateId(existingIds));
                  }}
                  className="text-[11px] font-semibold text-[#A66E12] hover:underline"
                >
                  Generate ID
                </button>
              </div>
              <input
                type="text"
                value={schCertificateId}
                onChange={(e) => setSchCertificateId(e.target.value.toUpperCase())}
                placeholder="খালি রাখলে আপলোডের সময় অটো তৈরি হবে (SCSSP-2456742)"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-xs uppercase"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={savingSchAward}
                className="flex-1 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {savingSchAward
                  ? 'Saving...'
                  : schEditingId
                  ? 'Update Award'
                  : 'Save Scholarship'}
              </button>
              {schRoll.trim() && schStudentName.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    setCertPreview({
                      certificateId: schCertificateId.trim().toUpperCase() || undefined,
                      rollNo: schRoll.trim().toUpperCase(),
                      studentName: schStudentName.trim(),
                      classOrBatchLabel: selectedSchCourse
                        ? `${selectedSchCourse.title} (${selectedSchCourse.batchName || 'Batch 01'})`
                        : 'Academic Batch',
                      institution: schInstitution.trim() || undefined,
                      scholarshipType: effectiveSchType || SCHOLARSHIP_TYPES[0],
                      year: schYear.trim() || String(new Date().getFullYear()),
                      note: schNote.trim() || undefined,
                      sourceLabel: 'Course Scholarship Program',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27] bg-[#FDF6E7] px-3.5 py-2.5 text-xs font-bold text-[#0B192C] hover:bg-[#F9ECCB]"
                >
                  <Award className="h-4 w-4 text-[#A66E12]" />
                  Certificate
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  Course Scholarship Recipients ({filteredCourseScholarships.length})
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  Scholarship ট্যাবের মতো একই ইউনিফাইড সার্টিফিকেট এখান থেকেও তৈরি ও প্রিন্ট করা যাবে।
                </p>
              </div>
              <select
                value={schFilterCourseId}
                onChange={(e) => setSchFilterCourseId(e.target.value)}
                className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Batches</option>
                {allCoursesFlat.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.batchName || 'Batch 01'})
                  </option>
                ))}
              </select>
            </div>

            {loadingSchAwards ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#C59B27]" />
                Loading...
              </div>
            ) : filteredCourseScholarships.length === 0 ? (
              <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                এখনো কোনো ব্যাচ স্কলারশিপ রেকর্ড যোগ করা হয়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3">Roll</th>
                      <th className="px-3 py-3">Certificate ID</th>
                      <th className="px-3 py-3">Student</th>
                      <th className="px-3 py-3">Batch</th>
                      <th className="px-3 py-3">Scholarship Type</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {filteredCourseScholarships.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-mono-num font-bold text-[#0B192C]">
                          {item.rollNo}
                        </td>
                        <td className="px-3 py-3 font-mono-num text-[11px] font-semibold text-[#8E6D15] whitespace-nowrap">
                          {item.certificateId || '—'}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[#0B192C]">
                            {item.studentName}
                          </p>
                          {(item.institution || item.phone) && (
                            <p className="text-[10px] text-[#64748B]">
                              {item.institution}
                              {item.institution && item.phone ? ' · ' : ''}
                              {item.phone}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium text-[#0B192C]">{item.courseTitle}</p>
                          <p className="text-[10px] text-[#64748B]">
                            {item.batchName} ·{' '}
                            <span className="font-mono-num">{item.year}</span>
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-block rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {item.scholarshipType}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="Generate Scholarship Certificate"
                              onClick={() =>
                                setCertPreview({
                                  certificateId: item.certificateId || undefined,
                                  rollNo: item.rollNo,
                                  studentName: item.studentName,
                                  classOrBatchLabel: `${item.courseTitle} (${item.batchName})`,
                                  institution: item.institution || undefined,
                                  scholarshipType: item.scholarshipType,
                                  year: item.year,
                                  issueDate: item.issuedAt || undefined,
                                  note: item.note || undefined,
                                  sourceLabel: 'Course Scholarship Program',
                                })
                              }
                              className="rounded border border-[#C59B27] bg-[#FDF6E7] p-1 text-[#A66E12] hover:bg-[#F9ECCB]"
                            >
                              <Award className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Edit award / Certificate ID"
                              onClick={() => {
                                setSchEditingId(item.id);
                                setSchCertificateId(item.certificateId || '');
                                setSchCourseId(item.courseId);
                                setSchRoll(item.rollNo);
                                setSchStudentName(item.studentName);
                                setSchInstitution(item.institution || '');
                                setSchPhone(item.phone || '');
                                setSchYear(item.year);
                                if (
                                  (SCHOLARSHIP_TYPES as readonly string[]).includes(
                                    item.scholarshipType
                                  )
                                ) {
                                  setSchType(item.scholarshipType);
                                  setSchCustomType('');
                                } else {
                                  setSchType('__custom__');
                                  setSchCustomType(item.scholarshipType);
                                }
                                setSchNote(item.note || '');
                              }}
                              className="rounded border border-[#CBD5E1] p-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCourseScholarshipByAdmin(item.id);
                                await loadCourseScholarships();
                                flash('success', 'রেকর্ড মুছে ফেলা হয়েছে।');
                              }}
                              className="rounded border border-red-200 p-1 text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== RECORDED CLASSES MODAL ==================== */}
      {recordingCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRecordingCourse(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E2E6EC] bg-white px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#A66E12]">
                  Recorded Class Links · Protected Batch Content
                </p>
                <h3 className="font-display text-xl font-semibold text-[#0B192C]">
                  {recordingCourse.title}{' '}
                  <span className="text-sm font-normal text-[#64748B]">
                    ({recordingCourse.batchName || 'Batch 01'})
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRecordingCourse(null)}
                className="rounded-md p-1.5 hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Add New Recording */}
              <div className="rounded-xl border border-[#E2E6EC] bg-[#FAF8F3] p-4 space-y-3">
                <p className="font-bn text-xs font-semibold text-[#0B192C]">
                  নতুন রেকর্ড ক্লাস লিংক যুক্ত করুন (Google Drive / YouTube)
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newRecTitle}
                    onChange={(e) => setNewRecTitle(e.target.value)}
                    placeholder="যেমন: Class 01 — ভেক্টর পরিচিতি"
                    className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 font-bn text-sm focus:border-[#0B192C] focus:outline-none"
                  />
                  <input
                    type="url"
                    value={newRecUrl}
                    onChange={(e) => setNewRecUrl(e.target.value)}
                    placeholder="https://youtube.com/... বা drive.google.com/..."
                    className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B192C] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddRecording}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132947]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#C59B27]" />
                  Add to Sequence
                </button>
              </div>

              {/* Existing Sequence */}
              {loadingRecordings ? (
                <div className="py-8 text-center text-sm text-[#64748B]">Loading...</div>
              ) : recordings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] py-8 text-center font-bn text-xs text-[#64748B]">
                  এই ব্যাচে এখনো কোনো রেকর্ড ক্লাস যোগ করা হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC] rounded-xl border border-[#E2E6EC]">
                  {recordings.map((rec, idx) => (
                    <li key={rec.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B192C] text-[11px] font-bold text-[#C59B27] font-mono-num">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bn text-sm font-semibold text-[#0B192C] truncate">
                            {rec.title}
                          </p>
                          <a
                            href={rec.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:underline truncate max-w-[300px]"
                          >
                            {rec.url}
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveRecording(idx, -1)}
                          disabled={idx === 0}
                          className="rounded border border-[#E2E6EC] p-1 text-[#475569] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRecording(idx, 1)}
                          disabled={idx === recordings.length - 1}
                          className="rounded border border-[#E2E6EC] p-1 text-[#475569] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRecordings((prev) => prev.filter((item) => item.id !== rec.id))
                          }
                          className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex justify-end gap-2 border-t border-[#E2E6EC] pt-4">
                <button
                  type="button"
                  onClick={() => setRecordingCourse(null)}
                  className="rounded-md border border-[#CBD5E1] px-4 py-2 text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingRecordings}
                  onClick={handleSaveRecordings}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#C59B27] px-5 py-2 text-xs font-bold text-[#0B192C] hover:bg-[#b58d21] disabled:opacity-60"
                >
                  {savingRecordings ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Recordings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {certPreview && (
        <PrintableScholarshipCertificate
          data={certPreview}
          signatureUrl={signatureUrl}
          coordinatorSignatureUrl={coordinatorSignatureUrl}
          directorSignatureUrl={directorSignatureUrl}
          onClose={() => setCertPreview(null)}
        />
      )}

      {/* ==================== SUB-TAB 4: WAIVER REQUESTS (COURSE DISCOUNTS) ==================== */}
      {subTab === 'waivers' && (
        <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="border-b border-[#E2E6EC] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                Course Discount / Tuition Waiver Requests ({waivers.length})
              </h2>
              <p className="font-bn text-xs text-[#64748B]">
                ২৫%, ৫০%, ৭৫% অথবা ১০০% ডিসকাউন্ট নির্বাচন করে Approve করুন। Reject করলে কারণ লিখুন।
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadWaivers}
                className="rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F1F5F9]"
              >
                Refresh
              </button>
              {waivers.length > 0 && (
                confirmClearWaivers ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={waiverBusyId === '__all__'}
                      onClick={async () => {
                        setWaiverBusyId('__all__');
                        try {
                          await clearAllTuitionWaiversByAdmin(waivers);
                          setWaivers([]);
                          setConfirmClearWaivers(false);
                          flash('success', 'সব Waiver আবেদন ক্লিয়ার করা হয়েছে।');
                        } catch (err) {
                          flash('error', err instanceof Error ? err.message : 'ক্লিয়ার করা যায়নি।');
                        } finally {
                          setWaiverBusyId(null);
                        }
                      }}
                      className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Clear All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearWaivers(false)}
                      className="rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearWaivers(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                )
              )}
            </div>
          </div>

          {loadingWaivers ? (
            <div className="p-10 text-center text-sm text-[#64748B]">
              <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#C59B27]" />
              Loading Waiver Requests...
            </div>
          ) : waivers.length === 0 ? (
            <div className="p-10 text-center font-bn text-sm text-[#64748B]">
              এখনো কোনো Tuition Waiver / Course Discount আবেদন জমা পড়েনি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-3 py-3">Class / Previous</th>
                    <th className="px-3 py-3">Roll &amp; Certificate</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {waivers.map((w) => {
                    const selectedPct = waiverDiscountDraft[w.id] ?? w.discountPercent ?? 50;
                    return (
                      <tr key={w.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B192C]">{w.studentName}</p>
                          <p className="text-[11px] text-[#64748B] font-mono-num">
                            {w.regNo} · {w.phone || w.email}
                          </p>
                          <p className="text-[10px] text-[#94A3B8]">{w.submittedAt}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[#0B192C]">{w.registeredClass}</p>
                          <p className="font-bn text-[11px] text-[#64748B]">
                            পূর্বের ক্লাস: {w.previousClass}
                          </p>
                        </td>
                        <td className="px-3 py-3 font-mono-num">
                          <p className="text-[#0B192C]">Roll: <strong>{w.previousRollNo}</strong></p>
                          <p className="text-[#A66E12]">Cert: <strong>{w.certificateId}</strong></p>
                          {w.note && <p className="font-bn text-[10px] text-[#64748B]">{w.note}</p>}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              w.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : w.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {w.status === 'approved'
                              ? `Approved (${w.discountPercent}%)`
                              : w.status}
                          </span>
                          {w.status === 'rejected' && w.rejectReason && (
                            <p className="mt-1 font-bn text-[10px] text-red-700 max-w-[180px]">
                              {w.rejectReason}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <select
                              aria-label="Discount percent"
                              value={selectedPct}
                              onChange={(e) =>
                                setWaiverDiscountDraft((prev) => ({
                                  ...prev,
                                  [w.id]: Number(e.target.value) as TuitionWaiverDiscount,
                                }))
                              }
                              className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold"
                            >
                              <option value={25}>25% OFF</option>
                              <option value={50}>50% OFF</option>
                              <option value={75}>75% OFF</option>
                              <option value={100}>100% OFF</option>
                            </select>
                            <button
                              type="button"
                              disabled={waiverBusyId === w.id}
                              onClick={async () => {
                                setWaiverBusyId(w.id);
                                try {
                                  await approveTuitionWaiverByAdmin(w.id, selectedPct);
                                  await loadWaivers();
                                  flash('success', `${w.studentName}-এর ${selectedPct}% Waiver অ্যাপ্রুভ হয়েছে।`);
                                } catch (err) {
                                  flash('error', err instanceof Error ? err.message : 'অ্যাপ্রুভ করা যায়নি।');
                                } finally {
                                  setWaiverBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingWaiver(w);
                                setWaiverRejectReason(w.rejectReason || '');
                              }}
                              className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                            >
                              <XCircle className="h-3 w-3" />
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await deleteTuitionWaiverByAdmin(w.id);
                                  setWaivers((prev) => prev.filter((item) => item.id !== w.id));
                                  flash('success', 'Waiver আবেদন ডিলিট হয়েছে।');
                                } catch (err) {
                                  flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
                                }
                              }}
                              className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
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

      {/* Reject Waiver Reason Modal */}
      {rejectingWaiver && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRejectingWaiver(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0B192C]">
                  Reject Tuition Waiver
                </h3>
                <p className="font-bn text-xs text-[#64748B]">
                  {rejectingWaiver.studentName} ({rejectingWaiver.regNo})
                </p>
              </div>
              <button type="button" onClick={() => setRejectingWaiver(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block font-bn text-xs font-medium text-[#0B192C]">
                রিজেক্টের কারণ *
              </label>
              <textarea
                rows={3}
                value={waiverRejectReason}
                onChange={(e) => setWaiverRejectReason(e.target.value)}
                placeholder="যেমন: সার্টিফিকেট আইডি মিলছে না / রোল নম্বর ভুল"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingWaiver(null)}
                className="rounded-md border border-[#CBD5E1] px-4 py-1.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={waiverBusyId === rejectingWaiver.id}
                onClick={async () => {
                  setWaiverBusyId(rejectingWaiver.id);
                  try {
                    await rejectTuitionWaiverByAdmin(rejectingWaiver.id, waiverRejectReason);
                    setRejectingWaiver(null);
                    setWaiverRejectReason('');
                    await loadWaivers();
                    flash('success', 'Waiver আবেদন রিজেক্ট করা হয়েছে।');
                  } catch (err) {
                    flash('error', err instanceof Error ? err.message : 'রিজেক্ট করা যায়নি।');
                  } finally {
                    setWaiverBusyId(null);
                  }
                }}
                className="rounded-md bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedNoticeView && (
        <OfficialNoticeModal
          heading={selectedNoticeView.title}
          date={selectedNoticeView.date}
          body={selectedNoticeView.contentBn}
          pinned={selectedNoticeView.pinned}
          officialSignatureUrl={officialSignatureUrl}
          onClose={() => setSelectedNoticeView(null)}
        />
      )}
    </div>
  );
}
