import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  ExternalLink,
  Loader2,
  Pencil,
  Pin,
  PlayCircle,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  CourseItem,
  MentorProfile,
  ProgramId,
  RecordedClassItem,
} from '../data/siteData';
import { saveCourseInFirestore } from '../lib/firebaseService';
import { requestMentorItemDelete } from '../lib/mentorService';
import {
  fetchProtectedCourseAsset,
  saveProtectedCourseAssetByAdmin,
} from '../lib/platformService';

const PROGRAM_OPTIONS: { id: ProgramId; title: string }[] = [
  { id: 'ssc', title: 'SSC Program' },
  { id: 'hsc', title: 'HSC Program' },
  { id: 'undergraduate', title: 'Undergraduate Program' },
];

function todayShort(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

interface MentorCoursesTabProps {
  mentor: MentorProfile;
  courses: CourseItem[];
  pendingDeleteIds: Set<string>;
  onRefresh: () => Promise<void>;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function MentorCoursesTab({
  mentor,
  courses,
  pendingDeleteIds,
  onRefresh,
  flash,
}: MentorCoursesTabProps) {
  const [filterProgram, setFilterProgram] = useState<'all' | ProgramId>('all');
  const [listStatusTab, setListStatusTab] = useState<'published' | 'saved'>('published');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [programId, setProgramId] = useState<ProgramId>('ssc');
  const [batchName, setBatchName] = useState('Batch 01');
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [bnTitle, setBnTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [bnSummary, setBnSummary] = useState('');
  const [topicsText, setTopicsText] = useState('');
  const [focus, setFocus] = useState('');
  const [medium, setMedium] = useState('Bangla & English');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [savingMode, setSavingMode] = useState<'publish' | 'save' | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [requestingDeleteId, setRequestingDeleteId] = useState<string | null>(null);

  // Recordings modal state
  const [recordingCourse, setRecordingCourse] = useState<CourseItem | null>(null);
  const [recordings, setRecordings] = useState<RecordedClassItem[]>([]);
  const [loadingRecordings, setLoadingRecordings] = useState(false);
  const [savingRecordings, setSavingRecordings] = useState(false);
  const [newRecTitle, setNewRecTitle] = useState('');
  const [newRecUrl, setNewRecUrl] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setProgramId('ssc');
    setBatchName('Batch 01');
    setCode('');
    setTitle('');
    setBnTitle('');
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
    setBatchName(course.batchName || 'Batch 01');
    setCode(course.code || '');
    setTitle(course.title || '');
    setBnTitle(course.bnTitle || '');
    setSummary(course.summary || '');
    setBnSummary(course.bnSummary || '');
    setTopicsText((course.topics || []).join('\n'));
    setFocus(course.focus || '');
    setMedium(course.medium || 'Bangla & English');
    setIsPaid(Boolean(course.isPaid));
    setPrice(Number(course.price || 0));
    setPinned(Boolean(course.pinned));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitCourse = async (publishNow: boolean) => {
    if (!title.trim()) {
      flash('error', 'Course / Batch Title লিখুন।');
      return;
    }
    const programMeta =
      PROGRAM_OPTIONS.find((p) => p.id === programId) || PROGRAM_OPTIONS[0];
    const topics = topicsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const existing = editingId ? courses.find((c) => c.id === editingId) : undefined;

    setSavingMode(publishNow ? 'publish' : 'save');
    try {
      await saveCourseInFirestore(
        {
          programId,
          programTitle: programMeta.title,
          subject: mentor.subject,
          batchName: batchName.trim() || 'Batch 01',
          title: title.trim(),
          bnTitle: (bnTitle || title).trim(),
          code:
            code.trim() ||
            `${programId.toUpperCase()}-${mentor.subject.slice(0, 3).toUpperCase()}`,
          summary: summary.trim() || `${title.trim()} program module.`,
          bnSummary: (bnSummary || summary).trim(),
          topics,
          focus: focus.trim() || 'Concept clarity & structured problem solving',
          medium: medium.trim() || 'Bangla & English',
          isPaid,
          price: isPaid ? Math.max(0, Number(price || 0)) : 0,
          pinned,
          published: publishNow,
          createdByMentorId: mentor.id,
          createdByMentorName: mentor.name,
          pendingDelete: existing?.pendingDelete ?? false,
        },
        editingId || undefined
      );
      const wasEdit = Boolean(editingId);
      resetForm();
      setListStatusTab(publishNow ? 'published' : 'saved');
      await onRefresh();
      flash(
        'success',
        publishNow
          ? wasEdit
            ? 'ব্যাচ আপডেট ও প্রকাশিত হয়েছে।'
            : 'নতুন ব্যাচ প্রকাশিত হয়েছে।'
          : 'ব্যাচ Saved তালিকায় সংরক্ষিত হয়েছে। পরে Publish করতে পারবেন।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ব্যাচ সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingMode(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitCourse(true);
  };

  const handleTogglePin = async (course: CourseItem) => {
    setTogglingId(course.id);
    try {
      await saveCourseInFirestore(
        {
          ...course,
          subject: course.subject || mentor.subject,
          pinned: !course.pinned,
          createdByMentorId: mentor.id,
          createdByMentorName: course.createdByMentorName || mentor.name,
        },
        course.id
      );
      await onRefresh();
      flash(
        'success',
        !course.pinned
          ? `"${course.title}" পিন করা হয়েছে।`
          : `"${course.title}" আনপিন করা হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'পিন আপডেট হয়নি।');
    } finally {
      setTogglingId(null);
    }
  };

  const handleTogglePublish = async (course: CourseItem, publishNow: boolean) => {
    setTogglingId(course.id);
    try {
      await saveCourseInFirestore(
        {
          ...course,
          subject: course.subject || mentor.subject,
          published: publishNow,
          createdByMentorId: mentor.id,
          createdByMentorName: course.createdByMentorName || mentor.name,
        },
        course.id
      );
      setListStatusTab(publishNow ? 'published' : 'saved');
      await onRefresh();
      flash(
        'success',
        publishNow
          ? `"${course.title}" প্রকাশিত হয়েছে।`
          : `"${course.title}" আনপাবলিশ করে Saved-এ রাখা হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন হয়নি।');
    } finally {
      setTogglingId(null);
    }
  };

  const handleRequestDelete = async (course: CourseItem) => {
    setRequestingDeleteId(course.id);
    try {
      await requestMentorItemDelete({
        mentor,
        targetType: 'course',
        targetId: course.id,
        targetTitle: `${course.title}${course.batchName ? ` (${course.batchName})` : ''}`,
      });
      await onRefresh();
      flash(
        'success',
        'ব্যাচ ডিলিট রিকুয়েস্ট Admin অনুমোদনের জন্য পাঠানো হয়েছে (Pending)।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'রিকুয়েস্ট পাঠানো যায়নি।');
    } finally {
      setRequestingDeleteId(null);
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
        updatedByMentorId: mentor.id,
      });
      flash(
        'success',
        `"${recordingCourse.title}" ব্যাচের ${recordings.length}টি রেকর্ড ক্লাস সংরক্ষিত হয়েছে।`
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

  const programFiltered = useMemo(
    () =>
      courses.filter(
        (c) => filterProgram === 'all' || c.programId === filterProgram
      ),
    [courses, filterProgram]
  );
  const savedCourses = useMemo(
    () => programFiltered.filter((c) => c.published === false),
    [programFiltered]
  );
  const publishedCourses = useMemo(
    () => programFiltered.filter((c) => c.published !== false),
    [programFiltered]
  );
  const shownCourses =
    listStatusTab === 'saved' ? savedCourses : publishedCourses;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Create / Edit Course Batch Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#E2E6EC] pb-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                {editingId ? 'Edit Course / Batch' : `Add ${mentor.subject} Batch`}
              </h2>
              <p className="font-bn text-[11px] text-[#64748B]">
                বিষয়: <strong>{mentor.subject}</strong> · এডিট, পাবলিশ ও আনপাবলিশ সরাসরি করতে পারবেন। ডিলিট করলে Admin অ্যাপ্রুভ করবেন।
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
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Class / Program *
              </label>
              <select
                value={programId}
                onChange={(e) => setProgramId(e.target.value as ProgramId)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              >
                {PROGRAM_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Batch Name *
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g. Batch 01"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Subject
              </label>
              <input
                type="text"
                value={mentor.subject}
                readOnly
                className="w-full rounded-md border border-[#E2E6EC] bg-[#F8F9FB] px-3 py-2 text-sm text-[#475569]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Course Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={`e.g. ${programId.toUpperCase()}-${mentor.subject.slice(0, 3).toUpperCase()}-B01`}
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1220]">
              Course Title (English) *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g. ${mentor.subject} 1st Paper (Batch 01)`}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1220]">
              Course Title (Bangla)
            </label>
            <input
              type="text"
              value={bnTitle}
              onChange={(e) => setBnTitle(e.target.value)}
              placeholder="বাংলা শিরোনাম (ঐচ্ছিক)"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
            />
          </div>

          <div className="rounded-lg border border-[#E2E6EC] bg-[#FAF8F3] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0B1220]">
                <input
                  type="checkbox"
                  checked={isPaid}
                  onChange={(e) => setIsPaid(e.target.checked)}
                  className="h-4 w-4 accent-[#0B1220]"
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
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Batch Price (৳ BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value) || 0)}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 font-mono-num text-sm"
                />
              </div>
            )}
          </div>

          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Summary (English)"
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm resize-none"
          />
          <textarea
            rows={2}
            value={bnSummary}
            onChange={(e) => setBnSummary(e.target.value)}
            placeholder="ব্যাচটির সংক্ষিপ্ত বাংলা বিবরণ..."
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm resize-none"
          />
          <textarea
            rows={3}
            value={topicsText}
            onChange={(e) => setTopicsText(e.target.value)}
            placeholder={'Key Topics / Chapters (প্রতি লাইনে একটি)'}
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="Focus (e.g. Board & Admission)"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
              placeholder="Medium"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={savingMode !== null}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {savingMode === 'publish' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {savingMode === 'publish' ? 'Publishing...' : 'Publish'}
            </button>
            <button
              type="button"
              disabled={savingMode !== null}
              onClick={() => submitCourse(false)}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-60"
            >
              {savingMode === 'save' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {savingMode === 'save' ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>

        {/* Right: Manage Subject Courses & Batches */}
        <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0B1220] flex items-center gap-2">
                <BookOpen className="h-4.5 w-4.5 text-[#A66E12]" />
                Manage {mentor.subject} Batches ({programFiltered.length})
              </h2>
              <p className="font-bn text-xs text-[#64748B]">
                “Recordings” থেকে ব্যাচভিত্তিক ভিডিও লিংক দিন। ডিলিট করলে Admin অ্যাপ্রুভ করবেন।
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 text-xs shrink-0">
              {(['all', 'ssc', 'hsc', 'undergraduate'] as const).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setFilterProgram(pid)}
                  className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                    filterProgram === pid
                      ? 'bg-white text-[#0B1220] shadow-xs'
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

          <div className="grid grid-cols-2 border-b border-[#E2E6EC] bg-[#F8F9FB]">
            <button
              type="button"
              onClick={() => setListStatusTab('saved')}
              className={`flex items-center justify-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 ${
                listStatusTab === 'saved'
                  ? 'border-[#D99A26] bg-white text-[#0B1220]'
                  : 'border-transparent text-[#64748B] hover:text-[#0B1220]'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              Saved ({savedCourses.length})
            </button>
            <button
              type="button"
              onClick={() => setListStatusTab('published')}
              className={`flex items-center justify-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 ${
                listStatusTab === 'published'
                  ? 'border-[#0B1220] bg-white text-[#0B1220]'
                  : 'border-transparent text-[#64748B] hover:text-[#0B1220]'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              Published ({publishedCourses.length})
            </button>
          </div>

          {shownCourses.length === 0 ? (
            <div className="p-10 text-center font-bn text-sm text-[#64748B]">
              {listStatusTab === 'saved'
                ? 'কোনো সংরক্ষিত (Saved) ব্যাচ নেই।'
                : 'এই প্রোগ্রামে আপনার বিষয়ের কোনো প্রকাশিত ব্যাচ পাওয়া যায়নি।'}
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6EC]">
              {shownCourses.map((course) => {
                const isPendingDelete =
                  Boolean(course.pendingDelete) || pendingDeleteIds.has(course.id);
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
                        {course.published === false && (
                          <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            Saved
                          </span>
                        )}
                        <span className="font-mono-num font-semibold text-[#A66E12]">
                          {course.code}
                        </span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="font-medium text-[#475569]">
                          {course.programTitle}
                          {course.batchName ? ` › ${course.batchName}` : ''}
                        </span>
                        {course.isPaid ? (
                          <span className="rounded bg-[#0B1220] px-1.5 py-0.5 text-[10px] font-bold text-[#C59B27] font-mono-num">
                            Paid · ৳{course.price || 0}
                          </span>
                        ) : (
                          <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Free
                          </span>
                        )}
                        {isPendingDelete && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Clock className="h-3 w-3" />
                            Delete Pending
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-[#0B1220]">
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
                        className="inline-flex items-center gap-1 rounded-md border border-[#C59B27]/50 bg-[#FDF6E7] px-2.5 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#FBEAC6]"
                      >
                        <PlayCircle className="h-3.5 w-3.5 text-[#A66E12]" />
                        Recordings
                      </button>
                      {course.published === false ? (
                        <button
                          type="button"
                          disabled={togglingId === course.id}
                          onClick={() => handleTogglePublish(course, true)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                          title="Publish Batch"
                        >
                          <Send className="h-3 w-3" />
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={togglingId === course.id}
                          onClick={() => handleTogglePublish(course, false)}
                          className="rounded-md border border-[#CBD5E1] bg-white p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220] disabled:opacity-60"
                          title="Unpublish (Move to Saved)"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={togglingId === course.id}
                        onClick={() => handleTogglePin(course)}
                        title={course.pinned ? 'Unpin batch' : 'Pin batch'}
                        className={`rounded-md border p-1.5 transition-colors disabled:opacity-60 ${
                          course.pinned
                            ? 'border-[#C59B27] bg-[#FDF6E7] text-[#A66E12]'
                            : 'border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0B1220]'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(course)}
                        title="Edit batch"
                        className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#F1F5F9]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      {!isPendingDelete && (
                        <button
                          type="button"
                          disabled={requestingDeleteId === course.id}
                          onClick={() => handleRequestDelete(course)}
                          title="Request Delete (Admin Approval)"
                          className="rounded-md border border-red-200 p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-60"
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

      {/* Recorded Classes Modal */}
      {recordingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] bg-[#0B1220] px-6 py-4 text-white">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#D99A26]">
                  Recorded Class Sequence
                </p>
                <h3 className="font-display text-lg font-semibold">
                  {recordingCourse.title}
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  {recordingCourse.programTitle} · {recordingCourse.batchName || 'Batch 01'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecordingCourse(null)}
                className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Close recordings modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-xl border border-[#E2E6EC] bg-[#FAF8F3] p-4 space-y-3">
                <p className="font-bn text-xs font-semibold text-[#0B1220]">
                  নতুন রেকর্ড ক্লাস লিংক যুক্ত করুন (Google Drive / YouTube)
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newRecTitle}
                    onChange={(e) => setNewRecTitle(e.target.value)}
                    placeholder="যেমন: Class 01 — ভেক্টর পরিচিতি"
                    className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 font-bn text-sm"
                  />
                  <input
                    type="url"
                    value={newRecUrl}
                    onChange={(e) => setNewRecUrl(e.target.value)}
                    placeholder="https://youtube.com/... বা drive.google.com/..."
                    className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddRecording}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132947]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#D99A26]" />
                  Add to Sequence
                </button>
              </div>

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
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B1220] text-[11px] font-bold text-[#D99A26] font-mono-num">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bn text-sm font-semibold text-[#0B1220] truncate">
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
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#C59B27] px-5 py-2 text-xs font-bold text-[#0B1220] hover:bg-[#b58d21] disabled:opacity-60"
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
    </>
  );
}
