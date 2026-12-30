import {
  BookOpen,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { CourseItem, ProgramId, PROGRAMS } from '../data/siteData';
import { mergeCoursesWithDefaults } from '../lib/contentStore';
import {
  deleteCourseInFirestore,
  saveCourseInFirestore,
  updateSiteConfigInFirestore,
} from '../lib/firebaseService';

interface AdminCoursesTabProps {
  remoteCourses: CourseItem[];
  hiddenCourseIds: string[];
  onRefresh: () => Promise<void>;
  onContentChanged?: () => void;
  flash: (kind: 'success' | 'error', text: string) => void;
}

const PROGRAM_OPTIONS = PROGRAMS.map((p) => ({
  id: p.id,
  title: p.title,
}));

export function AdminCoursesTab({
  remoteCourses,
  hiddenCourseIds,
  onRefresh,
  onContentChanged,
  flash,
}: AdminCoursesTabProps) {
  const [filterProgram, setFilterProgram] = useState<'all' | ProgramId>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [programId, setProgramId] = useState<ProgramId>('hsc');
  const [title, setTitle] = useState('');
  const [bnTitle, setBnTitle] = useState('');
  const [code, setCode] = useState('');
  const [summary, setSummary] = useState('');
  const [bnSummary, setBnSummary] = useState('');
  const [topicsText, setTopicsText] = useState('');
  const [focus, setFocus] = useState('');
  const [medium, setMedium] = useState('Bangla & English');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  const defaultCourseIds = useMemo(() => {
    const ids = new Set<string>();
    PROGRAMS.forEach((p) => p.courses.forEach((c) => ids.add(c.id)));
    return ids;
  }, []);

  const mergedPrograms = useMemo(
    () => mergeCoursesWithDefaults(remoteCourses, hiddenCourseIds),
    [remoteCourses, hiddenCourseIds]
  );

  const visibleCourses = useMemo(() => {
    const list: CourseItem[] = [];
    mergedPrograms.forEach((p) => {
      if (filterProgram === 'all' || p.id === filterProgram) {
        p.courses.forEach((c) => list.push(c));
      }
    });
    return list;
  }, [filterProgram, mergedPrograms]);

  const resetForm = () => {
    setEditingId(null);
    setProgramId('hsc');
    setTitle('');
    setBnTitle('');
    setCode('');
    setSummary('');
    setBnSummary('');
    setTopicsText('');
    setFocus('');
    setMedium('Bangla & English');
  };

  const handleEdit = (course: CourseItem) => {
    setEditingId(course.id);
    setProgramId(course.programId);
    setTitle(course.title);
    setBnTitle(course.bnTitle || '');
    setCode(course.code || '');
    setSummary(course.summary || '');
    setBnSummary(course.bnSummary || '');
    setTopicsText((course.topics || []).join('\n'));
    setFocus(course.focus || '');
    setMedium(course.medium || 'Bangla & English');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      flash('error', 'Course Title লিখুন।');
      return;
    }
    const programMeta = PROGRAM_OPTIONS.find((p) => p.id === programId) || PROGRAM_OPTIONS[0];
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
          title: title.trim(),
          bnTitle: (bnTitle || title).trim(),
          code: code.trim() || `${programId.toUpperCase()}-COURSE`,
          summary: summary.trim() || `${title.trim()} program module.`,
          bnSummary: (bnSummary || summary).trim(),
          topics,
          focus: focus.trim() || 'Concept clarity & structured problem solving',
          medium: medium.trim() || 'Bangla & English',
        },
        editingId || undefined
      );

      // If editing a previously hidden default course, unhide it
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
        // Hide default course AND remove any override doc if one exists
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left: Create / Edit Course Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#E2E6EC] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0B1220]">
              {editingId ? 'Edit Course' : 'Add New Course'}
            </h2>
            <p className="font-bn text-xs text-[#64748B]">
              {editingId
                ? 'ডিফল্ট বা কাস্টম কোর্সের তথ্য সংশোধন করুন।'
                : 'SSC, HSC বা Undergraduate প্রোগ্রামে নতুন কোর্স যোগ করুন।'}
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
              Program *
            </label>
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value as ProgramId)}
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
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
              Course Code
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. HSC-PHY-1"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm focus:border-[#0B1220] focus:outline-none"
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
            placeholder="e.g. Physics 1st Paper"
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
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
            placeholder="যেমন: পদার্থবিজ্ঞান ১ম পত্র"
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Summary (English)
          </label>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Short overview of this course..."
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none resize-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Summary (Bangla)
          </label>
          <textarea
            rows={2}
            value={bnSummary}
            onChange={(e) => setBnSummary(e.target.value)}
            placeholder="কোর্সটির সংক্ষিপ্ত বাংলা বিবরণ..."
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none resize-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Key Topics / Chapters (প্রতি লাইনে একটি)
          </label>
          <textarea
            rows={4}
            value={topicsText}
            onChange={(e) => setTopicsText(e.target.value)}
            placeholder={'Vector & Calculus\nNewtonian Mechanics\nWork, Energy & Power'}
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1220]">
              Focus
            </label>
            <input
              type="text"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="Board & Admission"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1220]">
              Medium
            </label>
            <input
              type="text"
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
              placeholder="Bangla & English"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0B1220] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 text-[#D99A26]" />
            )}
            {editingId ? 'Update Course' : 'Add Course'}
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

      {/* Right: All Courses List (Default + Custom) */}
      <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0B1220] flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-[#A66E12]" />
              Manage Courses ({visibleCourses.length})
            </h2>
            <p className="font-bn text-xs text-[#64748B]">
              ডিফল্ট ও কাস্টম সব কোর্স এডিট বা ডিলিট করতে পারবেন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hiddenCourseIds.length > 0 && (
              <button
                type="button"
                disabled={busyDeleteId === 'restore-all'}
                onClick={handleRestoreDefaults}
                className="inline-flex items-center gap-1 rounded-md border border-[#D99A26]/50 bg-[#FDF6E7] px-2.5 py-1.5 text-xs font-medium text-[#A66E12] hover:bg-[#FBEAC6]"
              >
                <RotateCcw className="h-3 w-3" />
                Restore defaults ({hiddenCourseIds.length})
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
                      ? 'bg-white text-[#0B1220] shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  {pid === 'all' ? 'All' : pid === 'undergraduate' ? 'UG' : pid.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visibleCourses.length === 0 ? (
          <div className="p-10 text-center font-bn text-sm text-[#64748B]">
            এই প্রোগ্রামে কোনো কোর্স নেই। বাম পাশের ফর্ম থেকে নতুন কোর্স যোগ করুন।
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E6EC]">
            {visibleCourses.map((course) => {
              const isDefault = defaultCourseIds.has(course.id);
              const isOverridden = isDefault && remoteCourses.some((rc) => rc.id === course.id);
              return (
                <li
                  key={course.id}
                  className="p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between hover:bg-[#F8F9FB]/60"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono-num font-semibold text-[#A66E12]">
                        {course.code}
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="font-medium text-[#475569]">
                        {course.programTitle}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          isDefault
                            ? isOverridden
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'bg-[#F1F5F9] text-[#475569] border border-[#E2E6EC]'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {isDefault ? (isOverridden ? 'Default (Edited)' : 'Default') : 'Custom'}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#0B1220]">
                      {course.title}
                    </h3>
                    <p className="font-bn text-xs text-[#64748B]">{course.bnTitle}</p>
                    <p className="font-bn text-xs text-[#475569] leading-relaxed">
                      {course.bnSummary || course.summary}
                    </p>
                    {course.topics && course.topics.length > 0 && (
                      <p className="text-[11px] text-[#64748B]">
                        <strong>{course.topics.length}</strong> topics
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(course)}
                      title="Edit course"
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B1220] hover:bg-[#F1F5F9]"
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
                        {busyDeleteId === course.id ? 'Deleting...' : 'Confirm'}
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
  );
}
