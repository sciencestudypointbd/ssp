import {
  Clock,
  FileText,
  Loader2,
  Lock,
  Pencil,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  MentorProfile,
  NoteCategory,
  NoteOrSuggestionItem,
} from '../data/siteData';
import {
  fileToPdfBase64,
  saveNoteInFirestore,
} from '../lib/firebaseService';
import { requestMentorItemDelete } from '../lib/mentorService';

const NOTE_CATEGORIES: NoteCategory[] = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'ICT',
  'Undergraduate',
];

function resolveDefaultCategory(subject: string): NoteCategory {
  const lower = subject.trim().toLowerCase();
  const match = NOTE_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (match) return match;
  if (lower.includes('math')) return 'Mathematics';
  if (lower.includes('phys')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('ict')) return 'ICT';
  return 'Physics';
}

function todayShort(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

interface MentorNotesTabProps {
  mentor: MentorProfile;
  notes: NoteOrSuggestionItem[];
  pendingDeleteIds: Set<string>;
  onRefresh: () => Promise<void>;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function MentorNotesTab({
  mentor,
  notes,
  pendingDeleteIds,
  onRefresh,
  flash,
}: MentorNotesTabProps) {
  const defaultCat = resolveDefaultCategory(mentor.subject);
  const [listStatusTab, setListStatusTab] = useState<'published' | 'saved'>('published');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<'note' | 'suggestion'>('note');
  const [category, setCategory] = useState<NoteCategory>(defaultCat);
  const [title, setTitle] = useState('');
  const [bnTitle, setBnTitle] = useState('');
  const [level, setLevel] = useState('HSC / SSC');
  const [summary, setSummary] = useState('');
  const [pointsText, setPointsText] = useState('');
  const [tipBn, setTipBn] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfData, setPdfData] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState('100');
  const [savingMode, setSavingMode] = useState<'publish' | 'save' | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [requestingDeleteId, setRequestingDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setKind('note');
    setCategory(defaultCat);
    setTitle('');
    setBnTitle('');
    setLevel('HSC / SSC');
    setSummary('');
    setPointsText('');
    setTipBn('');
    setPdfUrl('');
    setPdfData('');
    setPdfName('');
    setIsPaid(false);
    setPrice('100');
  };

  const handleEdit = (note: NoteOrSuggestionItem) => {
    setEditingId(note.id);
    setKind(note.kind);
    setCategory(note.category);
    setTitle(note.title);
    setBnTitle(note.bnTitle || '');
    setLevel(note.level || '');
    setSummary(note.summary || '');
    setPointsText((note.points || []).join('\n'));
    setTipBn(note.tipBn || '');
    setPdfUrl(note.pdfUrl || '');
    setPdfData(note.pdfData || '');
    setPdfName(note.pdfName || '');
    setIsPaid(Boolean(note.isPaid));
    setPrice(String(note.price ?? 100));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const result = await fileToPdfBase64(file);
      setPdfData(result.dataUrl);
      setPdfName(result.fileName);
      setPdfUrl('');
      flash(
        'success',
        `"${result.fileName}" (${(result.sizeBytes / 1024).toFixed(0)} KB) সংযুক্ত হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'PDF লোড করা যায়নি।');
    }
  };

  const submitNote = async (publishNow: boolean) => {
    if (!title.trim()) {
      flash('error', 'নোট বা সাজেশনের শিরোনাম (Title) লিখুন।');
      return;
    }
    if (publishNow && !summary.trim()) {
      flash('error', 'পাবলিশ করতে সংক্ষিপ্ত বিবরণ (Summary) লিখুন।');
      return;
    }
    const existing = editingId ? notes.find((n) => n.id === editingId) : undefined;
    const points = pointsText
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);

    setSavingMode(publishNow ? 'publish' : 'save');
    try {
      await saveNoteInFirestore(
        {
          kind,
          category,
          title: title.trim(),
          bnTitle: (bnTitle || title).trim(),
          level: level.trim() || 'HSC / SSC',
          date: existing?.date || todayShort(),
          summary: summary.trim() || title.trim(),
          points,
          tipBn: tipBn.trim(),
          pdfUrl: pdfUrl.trim(),
          pdfData,
          pdfName,
          hasPdf: Boolean(pdfUrl.trim() || pdfData || existing?.hasPdf),
          isPaid,
          price: isPaid ? Number(price || 0) : 0,
          published: publishNow,
          createdByMentorId: mentor.id,
          createdByMentorName: mentor.name,
          pendingDelete: existing?.pendingDelete ?? false,
          createdAtMs: existing?.createdAtMs || Date.now(),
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
            ? 'নোট/সাজেশন আপডেট ও প্রকাশিত হয়েছে।'
            : 'নতুন নোট/সাজেশন প্রকাশিত হয়েছে।'
          : 'নোট/সাজেশন Saved তালিকায় সংরক্ষিত হয়েছে। পরে Publish করতে পারবেন।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingMode(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitNote(true);
  };

  const handleTogglePublish = async (
    note: NoteOrSuggestionItem,
    publishNow: boolean
  ) => {
    setTogglingId(note.id);
    try {
      await saveNoteInFirestore(
        {
          ...note,
          published: publishNow,
          createdByMentorId: mentor.id,
          createdByMentorName: note.createdByMentorName || mentor.name,
        },
        note.id
      );
      setListStatusTab(publishNow ? 'published' : 'saved');
      await onRefresh();
      flash(
        'success',
        publishNow
          ? `"${note.title}" প্রকাশিত হয়েছে।`
          : `"${note.title}" আনপাবলিশ করে Saved-এ রাখা হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন হয়নি।');
    } finally {
      setTogglingId(null);
    }
  };

  const handleRequestDelete = async (note: NoteOrSuggestionItem) => {
    setRequestingDeleteId(note.id);
    try {
      await requestMentorItemDelete({
        mentor,
        targetType: 'note',
        targetId: note.id,
        targetTitle: note.title,
      });
      await onRefresh();
      flash(
        'success',
        'নোট/সাজেশন ডিলিট রিকুয়েস্ট Admin অনুমোদনের জন্য পাঠানো হয়েছে (Pending)।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'রিকুয়েস্ট পাঠানো যায়নি।');
    } finally {
      setRequestingDeleteId(null);
    }
  };

  const savedNotes = useMemo(
    () => notes.filter((n) => n.published === false),
    [notes]
  );
  const publishedNotes = useMemo(
    () => notes.filter((n) => n.published !== false),
    [notes]
  );
  const shownNotes = listStatusTab === 'saved' ? savedNotes : publishedNotes;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left: Create / Edit Note or Suggestion */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#E2E6EC] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0B1220]">
              {editingId ? 'Edit Note / Suggestion' : 'Add Note / Suggestion'}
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B1220]">
              Type
            </label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as 'note' | 'suggestion')}
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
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
              value={category}
              onChange={(e) => setCategory(e.target.value as NoteCategory)}
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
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
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Vector Complete Note"
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Bangla Subtitle
          </label>
          <input
            type="text"
            value={bnTitle}
            onChange={(e) => setBnTitle(e.target.value)}
            placeholder="বাংলা শিরোনাম (ঐচ্ছিক)"
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Level / Paper
          </label>
          <input
            type="text"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            placeholder="e.g. HSC 1st Paper"
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Summary *
          </label>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="সংক্ষিপ্ত বিবরণ..."
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm resize-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Key Points (প্রতি লাইনে একটি পয়েন্ট)
          </label>
          <textarea
            rows={3}
            value={pointsText}
            onChange={(e) => setPointsText(e.target.value)}
            placeholder={'প্রথম পয়েন্ট\nদ্বিতীয় পয়েন্ট'}
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm resize-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#0B1220]">
            Exam Tip (Bangla)
          </label>
          <input
            type="text"
            value={tipBn}
            onChange={(e) => setTipBn(e.target.value)}
            placeholder="পরীক্ষার টিপস..."
            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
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
                onChange={handlePdfUpload}
                className="sr-only"
              />
            </label>
          </div>
          {pdfData ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <span className="truncate font-medium">
                {pdfName || 'Uploaded PDF attached'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPdfData('');
                  setPdfName('');
                }}
                className="shrink-0 text-emerald-800 hover:text-red-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <input
              type="url"
              value={pdfUrl}
              onChange={(e) => setPdfUrl(e.target.value)}
              placeholder="Or paste PDF / Google Drive link (https://...)"
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
            />
          )}
          <p className="font-bn text-[11px] text-[#64748B]">
            সর্বোচ্চ 700 KB সরাসরি আপলোড। বড় PDF হলে Google Drive লিংক দিন।
          </p>
        </div>

        {/* Pricing */}
        <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-md bg-[#E2E8F0] p-1 text-xs">
            <button
              type="button"
              onClick={() => setIsPaid(false)}
              className={`rounded py-1.5 font-medium ${
                !isPaid ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Free (ফ্রি)
            </button>
            <button
              type="button"
              onClick={() => setIsPaid(true)}
              className={`rounded py-1.5 font-medium ${
                isPaid ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Paid (পেইড)
            </button>
          </div>
          {isPaid && (
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price ৳"
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-num text-sm"
            />
          )}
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
            onClick={() => submitNote(false)}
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

      {/* Right: Saved / Published Notes List */}
      <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="grid grid-cols-2 border-b border-[#E2E6EC] bg-[#F8F9FB]">
          <button
            type="button"
            onClick={() => setListStatusTab('saved')}
            className={`flex items-center justify-center gap-1.5 px-4 py-3.5 text-xs sm:text-sm font-semibold transition-colors border-b-2 ${
              listStatusTab === 'saved'
                ? 'border-[#D99A26] bg-white text-[#0B1220]'
                : 'border-transparent text-[#64748B] hover:text-[#0B1220]'
            }`}
          >
            <Save className="h-3.5 w-3.5" />
            Saved ({savedNotes.length})
          </button>
          <button
            type="button"
            onClick={() => setListStatusTab('published')}
            className={`flex items-center justify-center gap-1.5 px-4 py-3.5 text-xs sm:text-sm font-semibold transition-colors border-b-2 ${
              listStatusTab === 'published'
                ? 'border-[#0B1220] bg-white text-[#0B1220]'
                : 'border-transparent text-[#64748B] hover:text-[#0B1220]'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            Published ({publishedNotes.length})
          </button>
        </div>
        <div className="border-b border-[#E2E6EC] px-5 py-2.5">
          <p className="font-bn text-[11px] text-[#64748B]">
            {listStatusTab === 'saved'
              ? 'সংরক্ষিত নোট ও সাজেশনগুলো ওয়েবসাইটে দেখা যাবে না। প্রস্তুত হলে Publish করুন।'
              : `${mentor.subject} সম্পর্কিত প্রকাশিত নোট ও সাজেশন। ডিলিট করলে Admin অ্যাপ্রুভ করবেন।`}
          </p>
        </div>

        {shownNotes.length === 0 ? (
          <div className="p-10 text-center font-bn text-sm text-[#64748B]">
            {listStatusTab === 'saved'
              ? 'কোনো সংরক্ষিত (Saved) নোট বা সাজেশন নেই।'
              : 'কোনো প্রকাশিত নোট বা সাজেশন পাওয়া যায়নি।'}
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E6EC]">
            {shownNotes.map((note) => {
              const isPendingDelete =
                Boolean(note.pendingDelete) || pendingDeleteIds.has(note.id);
              return (
                <li
                  key={note.id}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded bg-[#0B1220] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#D99A26]">
                        {note.kind}
                      </span>
                      <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                        {note.category}
                      </span>
                      {note.published === false && (
                        <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          Saved
                        </span>
                      )}
                      {note.isPaid ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          <Lock className="h-2.5 w-2.5" /> Paid ৳{note.price || 0}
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
                    <p className="text-sm font-semibold text-[#0B1220]">{note.title}</p>
                    {note.bnTitle && (
                      <p className="font-bn text-xs text-[#64748B]">{note.bnTitle}</p>
                    )}
                    <p className="font-bn text-xs text-[#475569] line-clamp-2">
                      {note.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {note.published === false ? (
                      <button
                        type="button"
                        disabled={togglingId === note.id}
                        onClick={() => handleTogglePublish(note, true)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                        title="Publish"
                      >
                        <Send className="h-3 w-3" />
                        Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={togglingId === note.id}
                        onClick={() => handleTogglePublish(note, false)}
                        className="rounded border border-[#CBD5E1] p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220] disabled:opacity-60"
                        title="Unpublish (Move to Saved)"
                      >
                        <Save className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEdit(note)}
                      className="rounded border border-[#CBD5E1] p-1.5 hover:bg-[#F1F5F9]"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {!isPendingDelete && (
                      <button
                        type="button"
                        disabled={requestingDeleteId === note.id}
                        onClick={() => handleRequestDelete(note)}
                        className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-60"
                        title="Request Delete (Admin Approval)"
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
