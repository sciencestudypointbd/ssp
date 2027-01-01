import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import {
  MENTOR_SUBJECT_OPTIONS,
  MentorDeleteRequest,
  MentorProfile,
} from '../data/siteData';
import { compressImageToMax60KB } from '../lib/firebaseService';
import {
  deleteMentorByAdmin,
  fetchMentorCredentialsForAdmin,
  fetchMentorDeleteRequests,
  fetchMentors,
  MentorCredentialDoc,
  reviewMentorDeleteRequestByAdmin,
  saveMentorByAdmin,
} from '../lib/mentorService';

interface AdminMentorTabProps {
  onContentChanged?: () => void;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function AdminMentorTab({ onContentChanged, flash }: AdminMentorTabProps) {
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [creds, setCreds] = useState<Record<string, MentorCredentialDoc>>({});
  const [deleteRequests, setDeleteRequests] = useState<MentorDeleteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'mentors' | 'requests'>('mentors');

  // Form states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [oldUserId, setOldUserId] = useState('');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>('Physics');
  const [bio, setBio] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [photoBase64, setPhotoBase64] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [showPassIds, setShowPassIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mList, credMap, reqs] = await Promise.all([
        fetchMentors(true),
        fetchMentorCredentialsForAdmin(),
        fetchMentorDeleteRequests(),
      ]);
      setMentors(mList);
      setCreds(credMap);
      setDeleteRequests(reqs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const pendingReqCount = deleteRequests.filter((r) => r.status === 'pending').length;

  const resetForm = () => {
    setEditingId(null);
    setOldUserId('');
    setName('');
    setTitle('');
    setSubject('Physics');
    setBio('');
    setUserId('');
    setPassword('');
    setPhotoBase64('');
    setActive(true);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      const res = await compressImageToMax60KB(file);
      setPhotoBase64(res.dataUrl);
      flash('success', 'মেন্টরের ছবি আপলোড হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ছবি প্রসেস করা যায়নি।');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveMentorByAdmin({
        id: editingId || undefined,
        oldUserId: oldUserId || undefined,
        userId,
        password,
        name,
        title,
        subject,
        bio,
        photoBase64,
        active,
      });
      resetForm();
      await loadAll();
      onContentChanged?.();
      flash('success', 'মেন্টরের তথ্য ও লগইন অ্যাক্সেস সংরক্ষিত হয়েছে। About পেজে অটো আপডেট হবে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (m: MentorProfile) => {
    setEditingId(m.id);
    setOldUserId(m.userId);
    setName(m.name);
    setTitle(m.title);
    setSubject(m.subject);
    setBio(m.bio || '');
    setUserId(m.userId);
    setPassword(creds[m.id]?.password || '');
    setPhotoBase64(m.photoBase64 || '');
    setActive(m.active !== false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReviewDelete = async (reqItem: MentorDeleteRequest, decision: 'approved' | 'rejected') => {
    setReviewingId(reqItem.id);
    try {
      await reviewMentorDeleteRequestByAdmin(reqItem, decision);
      await loadAll();
      flash(
        'success',
        decision === 'approved'
          ? `ডিলিট রিকুয়েস্ট Approve করা হয়েছে: "${reqItem.targetTitle}" মুছে ফেলা হয়েছে।`
          : `ডিলিট রিকুয়েস্ট Reject করা হয়েছে: "${reqItem.targetTitle}" বহাল আছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'অ্যাকশন সম্পন্ন হয়নি।');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white p-1.5">
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSubTab('mentors')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${
              subTab === 'mentors'
                ? 'bg-[#0B1220] text-[#D99A26]'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Mentors ({mentors.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${
              subTab === 'requests'
                ? 'bg-[#0B1220] text-[#D99A26]'
                : 'text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Requests ({pendingReqCount} Pending)
          </button>
        </div>
        <div className="px-3 text-[11px] font-medium text-[#64748B]">
          Mentor Login URL: <span className="font-mono-num font-bold text-[#0B1220]">/info-mentor</span>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-12 text-center text-sm text-[#64748B]">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#D99A26]" />
          Loading mentors...
        </div>
      ) : subTab === 'mentors' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                  {editingId ? 'Edit Mentor' : 'Add New Mentor'}
                </h2>
                <p className="font-bn text-[11px] text-[#64748B]">
                  এখানে যুক্ত সব মেন্টর স্বয়ংক্রিয়ভাবে About পেজে দেখানো হবে।
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-[#64748B] hover:text-[#0B1220]"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Mentor Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Engr. Rafiqul Islam"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Title / Designation *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Mentor"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Assigned Subject *
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                >
                  {MENTOR_SUBJECT_OPTIONS.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Short Introduction / Bio
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Short academic bio shown on About page..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm resize-none"
              />
            </div>

            <div className="rounded-lg border border-[#E2E6EC] bg-[#FAF8F3] p-3.5 space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1220]">
                <KeyRound className="h-3.5 w-3.5 text-[#A66E12]" />
                Mentor Login Credentials (/info-mentor)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    User ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="e.g. physics01"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-num text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    Password {editingId ? '(blank = keep)' : '*'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required={!editingId}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 4 chars"
                      className="w-full rounded-md border border-[#CBD5E1] bg-white pl-3 pr-8 py-1.5 font-mono-num text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B]"
                    >
                      {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {photoBase64 ? (
                  <img
                    src={photoBase64}
                    alt="Mentor preview"
                    className="h-12 w-12 rounded-full object-cover object-top border border-[#CBD5E1]"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E2E6EC] text-xs font-bold text-[#64748B]">
                    IMG
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-[#0B1220]">Mentor Photo</p>
                  <p className="text-[11px] text-[#64748B]">PNG/JPG/WebP (Auto compressed)</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-white">
                  {photoBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#D99A26]" />
                  )}
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {photoBase64 && (
                  <button
                    type="button"
                    onClick={() => setPhotoBase64('')}
                    className="rounded border border-[#CBD5E1] p-1.5 text-[#64748B] hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0B1220]">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-[#0B1220]"
              />
              Account Active (Allow login &amp; show on About page)
            </label>

            <button
              type="submit"
              disabled={saving || photoBusy}
              className="w-full rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Mentor' : 'Save Mentor'}
            </button>
          </form>

          {/* List */}
          <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
            <div className="border-b border-[#E2E6EC] px-5 py-4">
              <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                Registered Mentors ({mentors.length})
              </h2>
              <p className="font-bn text-xs text-[#64748B]">
                ডিফল্ট মেন্টরসহ সব মেন্টরকে এখান থেকেই এডিট বা ডিলিট করতে পারবেন। পরিবর্তন সাথে সাথে About পেজে আপডেট হবে।
              </p>
            </div>

            {mentors.length === 0 ? (
              <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                বর্তমানে কোনো মেন্টর নেই। বাম পাশের ফর্ম থেকে নতুন মেন্টর যোগ করুন।
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E6EC]">
                {mentors.map((m) => {
                  const cred = creds[m.id];
                  const showP = Boolean(showPassIds[m.id]);
                  return (
                    <li key={m.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        {m.photoBase64 ? (
                          <img
                            src={m.photoBase64}
                            alt={m.name}
                            className="h-14 w-14 rounded-full object-cover object-top border border-[#CBD5E1] shrink-0"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0B1220] text-[#D99A26] font-bold shrink-0">
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#0B1220]">{m.name}</p>
                            <span className="rounded bg-[#FDF6E7] border border-[#D99A26]/40 px-2 py-0.5 text-[10px] font-bold text-[#A66E12]">
                              {m.subject}
                            </span>
                            {m.isDefault && (
                              <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                Default
                              </span>
                            )}
                            {!m.active && (
                              <span className="rounded bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#475569]">{m.title}</p>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-num text-[#64748B]">
                            <span>
                              ID: <strong className="text-[#0B1220]">{m.userId}</strong>
                            </span>
                            {cred && (
                              <span className="inline-flex items-center gap-1">
                                Pass:{' '}
                                <strong className="text-[#0B1220]">
                                  {showP ? cred.password : '••••••'}
                                </strong>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowPassIds((prev) => ({
                                      ...prev,
                                      [m.id]: !prev[m.id],
                                    }))
                                  }
                                  className="text-[#64748B] hover:text-[#0B1220]"
                                >
                                  {showP ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                </button>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(m)}
                          className="rounded border border-[#CBD5E1] p-1.5 hover:bg-[#F1F5F9]"
                          title="Edit Mentor"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {confirmDeleteId === m.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteMentorByAdmin(m);
                                setConfirmDeleteId(null);
                                await loadAll();
                                onContentChanged?.();
                                flash('success', `${m.name}-কে ডিলিট করা হয়েছে।`);
                              }}
                              className="rounded bg-red-600 px-2 py-1 text-[10px] font-bold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#CBD5E1] px-2 py-1 text-[10px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(m.id)}
                            className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            title="Delete Mentor"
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
      ) : (
        /* PENDING DELETE REQUESTS FROM MENTORS */
        <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="border-b border-[#E2E6EC] px-5 py-4">
            <h2 className="font-display text-xl font-semibold text-[#0B1220] flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#A66E12]" />
              Mentor Delete Requests ({deleteRequests.length})
            </h2>
            <p className="font-bn text-xs text-[#64748B]">
              মেন্টর কোনো প্রশ্ন, ব্যাচ নোটিশ, কোর্স/ব্যাচ বা নোট/সাজেশন ডিলিট করলে তা সরাসরি মুছে না গিয়ে এখানে Pending থাকে। Approve করলে মুছে যাবে, Reject করলে বহাল থাকবে।
            </p>
          </div>
          {deleteRequests.length === 0 ? (
            <div className="p-10 text-center font-bn text-sm text-[#64748B]">
              কোনো ডিলিট রিকুয়েস্ট নেই।
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6EC]">
              {deleteRequests.map((req) => (
                <li key={req.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#0B1220] px-2 py-0.5 text-[10px] font-bold uppercase text-[#D99A26]">
                        {req.targetType === 'exam'
                          ? 'Exam'
                          : req.targetType === 'course'
                          ? 'Course / Batch'
                          : req.targetType === 'note'
                          ? 'Note / Suggestion'
                          : 'Batch Notice'}
                      </span>
                      <span className="text-xs font-semibold text-[#0B1220]">
                        {req.targetTitle}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      Mentor: <strong>{req.mentorName}</strong> ({req.mentorSubject}) · Requested: {req.requestedAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {req.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReviewDelete(req, 'approved')}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve Delete
                        </button>
                        <button
                          type="button"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReviewDelete(req, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    ) : (
                      <span
                        className={`rounded px-2.5 py-1 text-[11px] font-bold uppercase ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {req.status}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
