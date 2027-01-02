import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  FileCheck2,
  FolderPlus,
  GraduationCap,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Save,
  Search,
  Send,
  Smartphone,
  Trash2,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { McqHtmlImportModal } from './McqHtmlImportModal';
import {
  AcademicClass,
  CqQuestion,
  EXAM_CLASSES,
  ExamCategory,
  ExamItem,
  ExamSubmission,
  ExamType,
  McqQuestion,
  PaymentRequest,
  SUBJECT_LABEL_BN,
  SUBJECTS_BY_EXAM_CLASS,
  UserProfile,
} from '../data/siteData';
import {
  fetchSiteConfigFromFirestore,
  updateSiteConfigInFirestore,
} from '../lib/firebaseService';
import {
  adminClearAllUserAccounts,
  adminDeleteUserAccount,
  adminResetUserDeviceLock,
  adminSetUserBlocked,
  approvePaymentByAdmin,
  clearExamSubmissionsByAdmin,
  deleteExamByAdmin,
  deleteExamCategory,
  deleteExamSubmissionByAdmin,
  deletePaymentByAdmin,
  exportExamResultsCsv,
  gradeCqSubmissionByAdmin,
  rejectPaymentByAdmin,
  saveExamByAdmin,
  saveExamCategory,
} from '../lib/platformService';

/* ==================== ADMIN PAYMENTS TAB ==================== */

interface AdminPaymentsTabProps {
  payments: PaymentRequest[];
  onRefresh: () => Promise<void>;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function AdminPaymentsTab({
  payments,
  onRefresh,
  flash,
}: AdminPaymentsTabProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PaymentRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('TxID মিলেনি');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.txId.toLowerCase().includes(q) ||
        p.senderPhone.toLowerCase().includes(q) ||
        p.regNo.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.targetTitle.toLowerCase().includes(q)
      );
    });
  }, [filter, payments, search]);

  const handleApprove = async (p: PaymentRequest) => {
    setBusyId(p.id);
    try {
      await approvePaymentByAdmin(p);
      await onRefresh();
      flash(
        'success',
        `${p.studentName}-এর পেমেন্ট (${p.txId}) Approved হয়েছে এবং "${p.targetTitle}" আনলক করে দেওয়া হয়েছে।`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'Approve করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await rejectPaymentByAdmin(rejectTarget.id, rejectReason);
      setRejectTarget(null);
      setRejectReason('TxID মিলেনি');
      await onRefresh();
      flash('success', 'পেমেন্ট রিকোয়েস্ট Reject করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'Reject করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: PaymentRequest) => {
    setBusyId(p.id);
    try {
      await deletePaymentByAdmin(p);
      setConfirmDeleteId(null);
      await onRefresh();
      flash('success', `পেমেন্ট রেকর্ড (${p.txId}) ডিলিট করা হয়েছে।`);
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ডিলিট করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
      <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
            Manual Payments (bKash / Nagad / Rocket)
          </h2>
          <p className="font-bn text-xs text-[#64748B] mt-0.5">
            Approve করলে ইউজারের User Panel-এ PDF বা Exam কোর্স স্বয়ংক্রিয়ভাবে আনলক হয়ে যাবে।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 text-xs">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-md px-3 py-1.5 font-medium capitalize ${
                  filter === st ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="TxID, Phone, Reg No..."
              className="rounded-md border border-[#CBD5E1] pl-8 pr-3 py-1.5 text-xs focus:border-[#0B1220] focus:outline-none w-48"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center font-bn text-sm text-[#64748B]">
          এই ফিল্টারে কোনো পেমেন্ট রিকোয়েস্ট পাওয়া যায়নি।
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Method / Sender / TxID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC]">
              {filtered.map((p) => (
                <tr key={p.id} className="align-top hover:bg-[#F8F9FB]/60">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[#0B1220]">{p.studentName}</p>
                    <p className="font-mono-num text-[11px] text-[#A66E12]">{p.regNo}</p>
                    <p className="text-[11px] text-[#64748B] break-all">{p.userEmail}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[#0B1220]">{p.targetTitle}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {p.targetType === 'note'
                        ? 'PDF Note'
                        : p.targetType === 'course'
                        ? 'Course Batch'
                        : 'Exam Course'}
                      {p.studentClass && p.studentClass !== 'All'
                        ? ` · ${p.studentClass} ${p.subject || ''}`
                        : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-xs">
                    <p className="font-semibold text-[#0B1220]">
                      {p.method} · {p.senderPhone}
                    </p>
                    <p className="mt-0.5 text-[#0B1220] bg-[#F1F5F9] inline-block px-2 py-0.5 rounded">
                      {p.txId}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono-num font-bold text-[#0B1220]">
                    ৳{p.amount}
                  </td>
                  <td className="px-4 py-3.5">
                    {p.status === 'approved' ? (
                      <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" /> Approved
                      </span>
                    ) : p.status === 'rejected' ? (
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                          <XCircle className="h-3 w-3" /> Rejected
                        </span>
                        {p.rejectReason && (
                          <p className="font-bn text-[11px] text-red-700">
                            {p.rejectReason}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <Clock className="h-3 w-3" /> Pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {p.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleApprove(p)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {busyId === p.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => {
                              setRejectTarget(p);
                              setRejectReason('TxID মিলেনি');
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" />
                            Reject
                          </button>
                        </>
                      )}

                      {confirmDeleteId === p.id ? (
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => handleDelete(p)}
                          className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
                        >
                          {busyId === p.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            'Confirm Del'
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => setConfirmDeleteId(p.id)}
                          aria-label="Delete payment"
                          title="Delete payment record"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E2E6EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {p.status !== 'pending' && 'Delete'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRejectTarget(null);
          }}
        >
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                  Reject Payment Request
                </h3>
                <p className="font-mono-num text-xs text-[#64748B]">
                  TxID: {rejectTarget.txId} · ৳{rejectTarget.amount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded p-1 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                Rejection Reason (Bangla / English) *
              </label>
              <input
                type="text"
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="যেমন: TxID মিলেনি / টাকা কম পাঠানো হয়েছে"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-md border border-[#E2E6EC] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="rounded-md bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==================== ADMIN EXAMS, CATEGORIES & RESULTS TAB ==================== */

interface AdminExamsTabProps {
  categories: ExamCategory[];
  exams: ExamItem[];
  submissions: ExamSubmission[];
  onRefresh: () => Promise<void>;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function AdminExamsTab({
  categories,
  exams,
  submissions,
  onRefresh,
  flash,
}: AdminExamsTabProps) {
  const [subTab, setSubTab] = useState<'exams' | 'categories' | 'results' | 'scholarship_exam'>('exams');
  const [examListTab, setExamListTab] = useState<'published' | 'saved'>('published');
  const [resultFilter, setResultFilter] = useState<'free' | 'paid'>('free');
  const [resultClassFilter, setResultClassFilter] = useState<string>('All');
  const [resultSubjectFilter, setResultSubjectFilter] = useState<string>('All');

  // Exam for Scholarship global ON/OFF toggle + form state
  const [schExamEnabled, setSchExamEnabled] = useState(false);
  const [togglingSchEnabled, setTogglingSchEnabled] = useState(false);
  const [schEditingExamId, setSchEditingExamId] = useState<string | null>(null);
  const [schExamTitle, setSchExamTitle] = useState('');
  const [schExamBnTitle, setSchExamBnTitle] = useState('');
  const [schExamClass, setSchExamClass] = useState<Exclude<AcademicClass, 'All'>>('SSC');
  const [schExamSubject, setSchExamSubject] = useState('Physics');
  const [schExamType, setSchExamType] = useState<ExamType>('MCQ');
  const [schExamDuration, setSchExamDuration] = useState('30');
  const [schExamFee, setSchExamFee] = useState('100');
  const [schMcqList, setSchMcqList] = useState<McqQuestion[]>([
    {
      id: `sq-${Date.now()}`,
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      marks: 1,
      explanation: '',
    },
  ]);
  const [schCqList, setSchCqList] = useState<CqQuestion[]>([
    {
      id: `scq-${Date.now()}`,
      prompt: '',
      subQuestions: '',
      marks: 10,
      answerMode: 'both',
    },
  ]);
  const [savingSchExam, setSavingSchExam] = useState<'publish' | 'save' | null>(null);
  const [schHtmlImportOpen, setSchHtmlImportOpen] = useState(false);

  useEffect(() => {
    fetchSiteConfigFromFirestore()
      .then((cfg) => setSchExamEnabled(Boolean(cfg.scholarshipExamEnabled)))
      .catch(() => {});
  }, []);

  const regularExams = useMemo(
    () => exams.filter((e) => !e.isScholarshipExam),
    [exams]
  );
  const scholarshipExams = useMemo(
    () => exams.filter((e) => Boolean(e.isScholarshipExam)),
    [exams]
  );

  const resetSchExamForm = () => {
    setSchEditingExamId(null);
    setSchExamTitle('');
    setSchExamBnTitle('');
    setSchExamClass('SSC');
    setSchExamSubject((SUBJECTS_BY_EXAM_CLASS.SSC || ['Physics'])[0]);
    setSchExamType('MCQ');
    setSchExamDuration('30');
    setSchExamFee('100');
    setSchMcqList([
      {
        id: `sq-${Date.now()}`,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        marks: 1,
        explanation: '',
      },
    ]);
    setSchCqList([
      {
        id: `scq-${Date.now()}`,
        prompt: '',
        subQuestions: '',
        marks: 10,
        answerMode: 'both',
      },
    ]);
  };

  const handleToggleScholarshipExamVisibility = async () => {
    const next = !schExamEnabled;
    setTogglingSchEnabled(true);
    try {
      await updateSiteConfigInFirestore({ scholarshipExamEnabled: next });
      setSchExamEnabled(next);
      flash(
        'success',
        next
          ? 'Exam for Scholarship চালু করা হয়েছে — এখন Exam Hub-এ দেখাবে।'
          : 'Exam for Scholarship বন্ধ করা হয়েছে — এখন Exam Hub থেকে লুকানো থাকবে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'স্ট্যাটাস আপডেট করা যায়নি।');
    } finally {
      setTogglingSchEnabled(false);
    }
  };

  const submitScholarshipExam = async (publishNow: boolean) => {
    if (!schExamTitle.trim()) {
      flash('error', 'Scholarship Exam-এর শিরোনাম লিখুন।');
      return;
    }
    const fee = Math.max(0, Number(schExamFee || 0));
    if (fee <= 0) {
      flash('error', 'সঠিক পরীক্ষার ফি (৳) লিখুন।');
      return;
    }
    const validMcqs = schMcqList.filter((q) => q.question.trim());
    const validCqs = schCqList.filter((q) => q.prompt.trim());
    if (publishNow) {
      if (schExamType === 'MCQ' && validMcqs.length === 0) {
        flash('error', 'পাবলিশ করতে কমপক্ষে ১টি MCQ প্রশ্ন যোগ করুন।');
        return;
      }
      if (schExamType === 'CQ' && validCqs.length === 0) {
        flash('error', 'পাবলিশ করতে কমপক্ষে ১টি CQ প্রশ্ন যোগ করুন।');
        return;
      }
    }
    const mcqsToSave =
      schExamType === 'MCQ'
        ? publishNow
          ? validMcqs
          : validMcqs.length > 0
          ? validMcqs
          : schMcqList
        : [];
    const cqsToSave =
      schExamType === 'CQ'
        ? publishNow
          ? validCqs
          : validCqs.length > 0
          ? validCqs
          : schCqList
        : [];
    const totalMarks =
      schExamType === 'MCQ'
        ? Math.max(1, mcqsToSave.reduce((sum, q) => sum + Number(q.marks || 1), 0))
        : Math.max(1, cqsToSave.reduce((sum, q) => sum + Number(q.marks || 10), 0));

    const existing = schEditingExamId
      ? scholarshipExams.find((item) => item.id === schEditingExamId)
      : undefined;

    setSavingSchExam(publishNow ? 'publish' : 'save');
    try {
      await saveExamByAdmin(
        {
          title: schExamTitle.trim(),
          bnTitle: schExamBnTitle.trim() || schExamTitle.trim(),
          categoryId: `scholarship-exam-${schExamClass.replace(/\s+/g, '-').toLowerCase()}`,
          categoryName: 'Exam for Scholarship',
          studentClass: schExamClass,
          subject: schExamSubject.trim() || 'Scholarship',
          type: schExamType,
          isPaid: true,
          price: fee,
          durationMinutes: Math.max(1, Number(schExamDuration || 30)),
          totalMarks,
          published: publishNow,
          isScholarshipExam: true,
          mcqQuestions: mcqsToSave,
          cqQuestions: cqsToSave,
          createdAtMs: existing?.createdAtMs || Date.now(),
        },
        schEditingExamId || undefined
      );
      const wasEdit = Boolean(schEditingExamId);
      resetSchExamForm();
      await onRefresh();
      flash(
        'success',
        publishNow
          ? wasEdit
            ? 'Scholarship Exam আপডেট ও প্রকাশিত হয়েছে।'
            : 'নতুন Scholarship Exam প্রকাশিত হয়েছে!'
          : 'Scholarship Exam ড্রাফট হিসেবে সংরক্ষিত হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingSchExam(null);
    }
  };

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catBnName, setCatBnName] = useState('');
  const [catClass, setCatClass] = useState<AcademicClass>('SSC');
  const [catSubject, setCatSubject] = useState('Physics');
  const [catCustomSubject, setCatCustomSubject] = useState(false);
  const [catIsPaid, setCatIsPaid] = useState(true);
  const [catPrice, setCatPrice] = useState('150');
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Category List Filters
  const [catFilterClass, setCatFilterClass] = useState<string>('All');
  const [catFilterSubject, setCatFilterSubject] = useState<string>('All');

  // Exam List Filters
  const [examFilterClass, setExamFilterClass] = useState<string>('All');
  const [examFilterSubject, setExamFilterSubject] = useState<string>('All');

  // Exam Form State
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examBnTitle, setExamBnTitle] = useState('');
  const [examCategoryId, setExamCategoryId] = useState(categories[0]?.id || 'cat-demo-free');
  const [examType, setExamType] = useState<ExamType>('MCQ');
  const [examDuration, setExamDuration] = useState('20');
  const [examIsPaid, setExamIsPaid] = useState(false);
  const [examPrice, setExamPrice] = useState('0');
  const [mcqList, setMcqList] = useState<McqQuestion[]>([
    {
      id: `q-${Date.now()}`,
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      marks: 1,
      explanation: '',
    },
  ]);
  const [cqList, setCqList] = useState<CqQuestion[]>([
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

  // CQ Grading Modal
  const [gradeTarget, setGradeTarget] = useState<ExamSubmission | null>(null);
  const [gradeMarks, setGradeMarks] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [savingGrade, setSavingGrade] = useState(false);

  // Result Sheet clear / single-row delete confirmation
  const [confirmClearResults, setConfirmClearResults] = useState(false);
  const [clearingResults, setClearingResults] = useState(false);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);
  const [deletingSubId, setDeletingSubId] = useState<string | null>(null);

  const resetExamForm = () => {
    setEditingExamId(null);
    setExamTitle('');
    setExamBnTitle('');
    setExamCategoryId(categories[0]?.id || 'cat-demo-free');
    setExamType('MCQ');
    setExamDuration('20');
    setExamIsPaid(false);
    setExamPrice('0');
    setMcqList([
      {
        id: `q-${Date.now()}`,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        marks: 1,
        explanation: '',
      },
    ]);
    setCqList([
      {
        id: `cq-${Date.now()}`,
        prompt: '',
        subQuestions: '',
        marks: 10,
      },
    ]);
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatBnName('');
    setCatClass('SSC');
    setCatSubject('Physics');
    setCatCustomSubject(false);
    setCatIsPaid(true);
    setCatPrice('150');
    setCatDesc('');
  };

  const handleEditCategory = (cat: ExamCategory) => {
    const classSubjects = SUBJECTS_BY_EXAM_CLASS[cat.studentClass] || SUBJECTS_BY_EXAM_CLASS.All;
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatBnName(cat.bnName || '');
    setCatClass(cat.studentClass);
    setCatSubject(cat.subject);
    setCatCustomSubject(!classSubjects.includes(cat.subject));
    setCatIsPaid(Boolean(cat.isPaid));
    setCatPrice(String(cat.price ?? 0));
    setCatDesc(cat.description || '');
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || !catSubject.trim()) {
      flash('error', 'ক্যাটাগরির নাম ও সাবজেক্ট আবশ্যক।');
      return;
    }
    setSavingCat(true);
    try {
      await saveExamCategory(
        {
          name: catName,
          bnName: catBnName || catName,
          studentClass: catClass,
          subject: catSubject,
          isPaid: catIsPaid,
          price: catIsPaid ? Number(catPrice || 0) : 0,
          description: catDesc,
        },
        editingCatId || undefined
      );
      const wasEdit = Boolean(editingCatId);
      resetCategoryForm();
      await onRefresh();
      flash(
        'success',
        wasEdit ? 'Exam Category আপডেট হয়েছে।' : 'নতুন Exam Category তৈরি হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ক্যাটাগরি সেভ হয়নি।');
    } finally {
      setSavingCat(false);
    }
  };

  const submitExam = async (publishNow: boolean) => {
    if (!examTitle.trim()) {
      flash('error', 'পরীক্ষার শিরোনাম (Title) লিখুন।');
      return;
    }
    const selectedCat =
      categories.find((c) => c.id === examCategoryId) || categories[0];

    const validMcqs = mcqList.filter((q) => q.question.trim());
    const validCqs = cqList.filter((q) => q.prompt.trim());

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

    const mcqsToSave = examType === 'MCQ' ? (publishNow ? validMcqs : validMcqs.length > 0 ? validMcqs : mcqList) : [];
    const cqsToSave = examType === 'CQ' ? (publishNow ? validCqs : validCqs.length > 0 ? validCqs : cqList) : [];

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
      // Automatically activate Paid payment option on the category when a Paid exam is created for it
      if (examIsPaid && selectedCat && (!selectedCat.isPaid || (selectedCat.price <= 0 && effectivePaidPrice > 0))) {
        await saveExamCategory(
          {
            name: selectedCat.name,
            bnName: selectedCat.bnName || selectedCat.name,
            studentClass: selectedCat.studentClass,
            subject: selectedCat.subject,
            isPaid: true,
            price: effectivePaidPrice > 0 ? effectivePaidPrice : 150,
            description: selectedCat.description || '',
          },
          selectedCat.id
        );
      }

      await saveExamByAdmin(
        {
          title: examTitle.trim(),
          bnTitle: examBnTitle.trim() || examTitle.trim(),
          categoryId: selectedCat?.id || examCategoryId,
          categoryName: selectedCat?.name || 'General',
          studentClass: selectedCat?.studentClass || 'All',
          subject: selectedCat?.subject || 'Physics',
          type: examType,
          isPaid: examIsPaid,
          price: examIsPaid ? (effectivePaidPrice > 0 ? effectivePaidPrice : 150) : 0,
          durationMinutes: Number(examDuration || 20),
          totalMarks,
          published: publishNow,
          isDemo: existingExam?.isDemo,
          mcqQuestions: mcqsToSave,
          cqQuestions: cqsToSave,
          createdByMentorId: existingExam?.createdByMentorId,
          createdByMentorName: existingExam?.createdByMentorName,
          pendingDelete: existingExam?.pendingDelete,
          createdAtMs: existingExam?.createdAtMs || Date.now(),
        },
        editingExamId || undefined
      );
      const wasEdit = Boolean(editingExamId);
      resetExamForm();
      setExamListTab(publishNow ? 'published' : 'saved');
      await onRefresh();
      flash(
        'success',
        publishNow
          ? wasEdit
            ? 'পরীক্ষা আপডেট ও প্রকাশিত হয়েছে।'
            : 'নতুন পরীক্ষা প্রকাশিত হয়েছে!'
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

  const handleSaveExam = async (e: FormEvent) => {
    e.preventDefault();
    await submitExam(true);
  };

  const handleToggleExamPublish = async (ex: ExamItem, publishNow: boolean) => {
    setTogglingExamId(ex.id);
    try {
      const { id, ...rest } = ex;
      await saveExamByAdmin({ ...rest, published: publishNow }, id);
      await onRefresh();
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

  const handleEditExam = (ex: ExamItem) => {
    setEditingExamId(ex.id);
    setExamTitle(ex.title);
    setExamBnTitle(ex.bnTitle);
    setExamCategoryId(ex.categoryId);
    setExamType(ex.type);
    setExamDuration(String(ex.durationMinutes));
    setExamIsPaid(ex.isPaid);
    setExamPrice(String(ex.price || 0));
    if (ex.mcqQuestions?.length) setMcqList(ex.mcqQuestions);
    if (ex.cqQuestions?.length) setCqList(ex.cqQuestions);
    setSubTab('exams');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveGrade = async (e: FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    setSavingGrade(true);
    try {
      await gradeCqSubmissionByAdmin({
        submissionId: gradeTarget.id,
        obtainedMarks: Number(gradeMarks || 0),
        feedback: gradeFeedback,
      });
      setGradeTarget(null);
      await onRefresh();
      flash('success', 'CQ খাতার মার্ক ও মন্তব্য সংরক্ষণ করা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'মার্ক সেভ করা যায়নি।');
    } finally {
      setSavingGrade(false);
    }
  };

  const freeResults = submissions.filter((s) => !s.isPaid);
  const paidResults = submissions.filter((s) => s.isPaid);
  const tierResults = resultFilter === 'free' ? freeResults : paidResults;

  // Dynamic class list for Results Sheet (includes all configured classes + any in submissions)
  const availableResultClasses = useMemo(() => {
    const set = new Set<string>([
      'Class 6',
      'Class 7',
      'Class 8',
      'SSC',
      'HSC',
      'Undergraduate',
    ]);
    categories.forEach((c) => {
      if (c.studentClass && c.studentClass !== 'All') set.add(c.studentClass);
    });
    exams.forEach((e) => {
      if (e.studentClass && e.studentClass !== 'All') set.add(e.studentClass);
    });
    tierResults.forEach((r) => {
      if (r.studentClass && r.studentClass !== 'All') set.add(r.studentClass);
    });
    return Array.from(set);
  }, [categories, exams, tierResults]);

  const classFilteredResults =
    resultClassFilter === 'All'
      ? tierResults
      : tierResults.filter((r) => r.studentClass === resultClassFilter);

  // Dynamic subject list for the currently selected Free/Paid tier & Class filter
  const availableSubjects = Array.from(
    new Set([
      ...categories
        .filter(
          (c) =>
            (resultFilter === 'paid' ? c.isPaid : !c.isPaid) &&
            (resultClassFilter === 'All' || c.studentClass === resultClassFilter)
        )
        .map((c) => c.subject.trim())
        .filter(Boolean),
      ...exams
        .filter(
          (e) =>
            (resultFilter === 'paid' ? e.isPaid : !e.isPaid) &&
            (resultClassFilter === 'All' || e.studentClass === resultClassFilter)
        )
        .map((e) => e.subject.trim())
        .filter(Boolean),
      ...classFilteredResults.map((r) => (r.subject || 'General').trim()),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const displayedResults =
    resultSubjectFilter === 'All'
      ? classFilteredResults
      : classFilteredResults.filter(
          (r) => (r.subject || 'General').trim().toLowerCase() === resultSubjectFilter.toLowerCase()
        );

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E2E6EC] bg-white p-1">
        {[
          { id: 'exams', label: `Questions & Exams (${regularExams.length})`, icon: GraduationCap },
          { id: 'categories', label: `Categories (${categories.length})`, icon: FolderPlus },
          { id: 'results', label: `Results Sheet (${submissions.length})`, icon: FileCheck2 },
          { id: 'scholarship_exam', label: `Exam for Scholarship (${scholarshipExams.length})`, icon: Award },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium ${
                subTab === t.id ? 'bg-[#0B1220] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: EXAMS & QUESTION BUILDER */}
      {subTab === 'exams' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
          <form
            onSubmit={handleSaveExam}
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
                    MCQ Questions ({mcqList.length})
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
                        setMcqList((prev) => [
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
                  {mcqList.map((q, qi) => (
                    <div
                      key={q.id}
                      className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-bold text-[#A66E12]">
                          Q{qi + 1}
                        </span>
                        {mcqList.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMcqList((prev) => prev.filter((item) => item.id !== q.id))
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
                          setMcqList((prev) =>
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
                                  setMcqList((prev) =>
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
                                  setMcqList((prev) =>
                                    prev.map((item) => {
                                      if (item.id !== q.id) return item;
                                      const nextOpts = [...item.options] as [
                                        string,
                                        string,
                                        string,
                                        string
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
                            setMcqList((prev) =>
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
                            setMcqList((prev) =>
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
                    CQ Questions ({cqList.length})
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setCqList((prev) => [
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
                {cqList.map((cq, ci) => (
                  <div
                    key={cq.id}
                    className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-xs font-bold text-[#A66E12]">
                        CQ #{ci + 1}
                      </span>
                      {cqList.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCqList((prev) => prev.filter((item) => item.id !== cq.id))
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
                        setCqList((prev) =>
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
                        setCqList((prev) =>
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
                            setCqList((prev) =>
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
                            setCqList((prev) =>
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
                onClick={() => submitExam(false)}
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

          {/* Saved & Published Exams List */}
          {(() => {
            const savedExams = regularExams.filter((ex) => ex.published === false);
            const publishedExams = regularExams.filter((ex) => ex.published !== false);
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
                      : 'ডিফল্ট ২০ মার্কের ডেমো প্রশ্নসহ প্রকাশিত সব পরীক্ষা এখানে দেখবেন।'}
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
                  <div className="p-8 text-center font-bn text-xs text-[#64748B]">
                    {hasExamFilter
                      ? 'নির্বাচিত ক্লাস ও বিষয়ের জন্য কোনো পরীক্ষা পাওয়া যায়নি।'
                      : examListTab === 'saved'
                      ? 'কোনো সংরক্ষিত (Saved) পরীক্ষা নেই।'
                      : 'কোনো প্রকাশিত (Published) পরীক্ষা নেই।'}
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E2E6EC]">
                    {shownExams.map((ex) => (
                      <li key={ex.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-[#0B1220]">{ex.title}</p>
                            {ex.published === false && (
                              <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                Saved
                              </span>
                            )}
                            {ex.isDemo && (
                              <span className="rounded bg-[#FDF6E7] border border-[#D99A26]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#92600A]">
                                Demo
                              </span>
                            )}
                            {ex.isPaid ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                <Lock className="h-2.5 w-2.5" /> Paid
                              </span>
                            ) : (
                              <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                Free
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#64748B] font-mono-num">
                            {ex.type} · {ex.studentClass} {ex.subject} · {ex.durationMinutes} min ·{' '}
                            {ex.totalMarks} marks
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {ex.published === false ? (
                            <button
                              type="button"
                              disabled={togglingExamId === ex.id}
                              onClick={() => handleToggleExamPublish(ex, true)}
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
                            !ex.isDemo && (
                              <button
                                type="button"
                                disabled={togglingExamId === ex.id}
                                onClick={() => handleToggleExamPublish(ex, false)}
                                className="rounded border border-[#E2E6EC] p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1220] disabled:opacity-60"
                                title="Move to Saved Exam"
                              >
                                <Save className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => handleEditExam(ex)}
                            className="rounded border border-[#E2E6EC] p-1.5 hover:bg-[#F1F5F9]"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {!ex.isDemo && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await deleteExamByAdmin(ex.id);
                                  await onRefresh();
                                  flash('success', 'পরীক্ষা ডিলিট করা হয়েছে।');
                                } catch (err) {
                                  flash('error', err instanceof Error ? err.message : 'ডিলিট ব্যর্থ।');
                                }
                              }}
                              className="rounded border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              title="Delete"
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
            );
          })()}

          {htmlImportOpen && (
            <McqHtmlImportModal
              onImport={(imported, mode) => {
                setMcqList((prev) => {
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
      )}

      {/* SUBTAB 2: EXAM CATEGORIES */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-[#0B1220]">
                {editingCatId ? 'Edit Exam Category' : 'Add Exam Category'}
              </h2>
              {editingCatId && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="text-xs font-medium text-[#64748B] hover:text-[#0B1220]"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name (e.g. HSC Chemistry)"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={catBnName}
              onChange={(e) => setCatBnName(e.target.value)}
              placeholder="বাংলা নাম (ঐচ্ছিক)"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                  Class
                </label>
                <select
                  value={catClass}
                  onChange={(e) => {
                    const nextClass = e.target.value as AcademicClass;
                    setCatClass(nextClass);
                    const nextSubjects = SUBJECTS_BY_EXAM_CLASS[nextClass] || [];
                    if (nextSubjects.length > 0 && !nextSubjects.includes(catSubject)) {
                      setCatSubject(nextSubjects[0]);
                      setCatCustomSubject(false);
                    }
                  }}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                >
                  {EXAM_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#64748B]">
                  Subject
                </label>
                {!catCustomSubject ? (
                  <select
                    value={
                      (SUBJECTS_BY_EXAM_CLASS[catClass] || []).includes(catSubject)
                        ? catSubject
                        : '__custom__'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setCatCustomSubject(true);
                        setCatSubject('');
                      } else {
                        setCatSubject(val);
                      }
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                  >
                    {(SUBJECTS_BY_EXAM_CLASS[catClass] || []).map((subj) => {
                      const showBn =
                        catClass === 'Class 6' ||
                        catClass === 'Class 7' ||
                        catClass === 'Class 8';
                      const bn = showBn ? SUBJECT_LABEL_BN[subj] : undefined;
                      return (
                        <option key={subj} value={subj}>
                          {bn ? `${subj} (${bn})` : subj}
                        </option>
                      );
                    })}
                    <option value="__custom__">+ Other / Custom Subject</option>
                  </select>
                ) : (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={catSubject}
                      onChange={(e) => setCatSubject(e.target.value)}
                      placeholder="Custom subject..."
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCatCustomSubject(false);
                        setCatSubject((SUBJECTS_BY_EXAM_CLASS[catClass] || ['Physics'])[0]);
                      }}
                      className="shrink-0 rounded-md border border-[#CBD5E1] px-2 text-xs text-[#475569] hover:bg-[#F1F5F9]"
                      title="Back to list"
                    >
                      List
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={catIsPaid}
                  onChange={(e) => setCatIsPaid(e.target.checked)}
                />
                Paid Category
              </label>
              {catIsPaid && (
                <input
                  type="number"
                  min={1}
                  value={catPrice}
                  onChange={(e) => setCatPrice(e.target.value)}
                  placeholder="Price ৳"
                  className="w-28 rounded border border-[#CBD5E1] px-2.5 py-1 font-mono-num text-xs"
                />
              )}
            </div>
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="সংক্ষিপ্ত বিবরণ..."
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
            />
            <button
              type="submit"
              disabled={savingCat}
              className="w-full rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {savingCat
                ? 'Saving...'
                : editingCatId
                ? 'Update Category'
                : 'Create Category'}
            </button>
          </form>

          {(() => {
            const catSubjectsForFilter = Array.from(
              new Set(
                categories
                  .filter((c) => catFilterClass === 'All' || c.studentClass === catFilterClass)
                  .map((c) => c.subject.trim())
                  .filter(Boolean)
              )
            ).sort((a, b) => a.localeCompare(b));
            const filteredCategories = categories.filter((c) => {
              if (catFilterClass !== 'All' && c.studentClass !== catFilterClass) return false;
              if (
                catFilterSubject !== 'All' &&
                c.subject.trim().toLowerCase() !== catFilterSubject.toLowerCase()
              ) {
                return false;
              }
              return true;
            });
            return (
              <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="border-b border-[#E2E6EC] px-5 py-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#0B1220]">
                      Exam Categories ({filteredCategories.length}/{categories.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={catFilterClass}
                      onChange={(e) => {
                        setCatFilterClass(e.target.value);
                        setCatFilterSubject('All');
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
                      value={catFilterSubject}
                      onChange={(e) => setCatFilterSubject(e.target.value)}
                      className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1220]"
                    >
                      <option value="All">All Subjects</option>
                      {catSubjectsForFilter.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {filteredCategories.length === 0 ? (
                  <p className="p-6 font-bn text-xs text-[#64748B]">
                    নির্বাচিত ক্লাস ও বিষয়ের জন্য কোনো ক্যাটাগরি পাওয়া যায়নি।
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E2E6EC]">
                    {filteredCategories.map((cat) => (
                      <li key={cat.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#0B1220]">
                            {cat.name}{' '}
                            <span className="font-bn text-xs font-normal text-[#64748B]">
                              · {cat.bnName}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {cat.studentClass} · {cat.subject} ·{' '}
                            {cat.isPaid ? `Paid ৳${cat.price}` : 'Free'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditCategory(cat)}
                            className="rounded border border-[#E2E6EC] p-1.5 text-[#475569] hover:border-[#C59B27] hover:bg-[#FDF6E7] hover:text-[#0B1220]"
                            title="Edit Category"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {confirmDeleteCatId === cat.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deleteExamCategory(cat.id);
                                    setConfirmDeleteCatId(null);
                                    if (editingCatId === cat.id) resetCategoryForm();
                                    await onRefresh();
                                    flash('success', 'ক্যাটাগরি ডিলিট করা হয়েছে।');
                                  } catch (err) {
                                    flash(
                                      'error',
                                      err instanceof Error ? err.message : 'ডিলিট ব্যর্থ।'
                                    );
                                  }
                                }}
                                className="rounded bg-red-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-red-700"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCatId(null)}
                                className="rounded border border-[#CBD5E1] px-2 py-1 text-[10px] font-medium text-[#475569]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(cat.id)}
                              className="rounded border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              title="Delete Category"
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
            );
          })()}
        </div>
      )}

      {/* SUBTAB 3: SEPARATE FREE/PAID & SUBJECT-WISE RESULT SHEETS + CQ GRADING + CSV EXPORT */}
      {subTab === 'results' && (
        <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="border-b border-[#E2E6EC] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setResultFilter('free');
                    setResultSubjectFilter('All');
                    setConfirmClearResults(false);
                  }}
                  className={`rounded-md px-3.5 py-1.5 font-semibold ${
                    resultFilter === 'free' ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  Free Results ({freeResults.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResultFilter('paid');
                    setResultSubjectFilter('All');
                    setConfirmClearResults(false);
                  }}
                  className={`rounded-md px-3.5 py-1.5 font-semibold ${
                    resultFilter === 'paid' ? 'bg-white text-[#0B1220] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  Paid Results ({paidResults.length})
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={displayedResults.length === 0}
                  onClick={() =>
                    exportExamResultsCsv(
                      resultFilter === 'free' ? 'Free' : 'Paid',
                      displayedResults,
                      resultSubjectFilter
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5 text-[#A66E12]" />
                  Export {resultFilter === 'free' ? 'Free' : 'Paid'}
                  {resultSubjectFilter !== 'All' ? ` (${resultSubjectFilter})` : ''} CSV
                </button>
                <button
                  type="button"
                  disabled={displayedResults.length === 0 || clearingResults}
                  onClick={() => setConfirmClearResults(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear {resultFilter === 'free' ? 'Free' : 'Paid'}
                  {resultSubjectFilter !== 'All' ? ` (${resultSubjectFilter})` : ''} Sheet
                </button>
              </div>
            </div>

            {confirmClearResults && displayedResults.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="font-bn text-xs text-red-900">
                  আপনি কি নিশ্চিত যে বর্তমান তালিকার{' '}
                  <strong className="font-mono-num">{displayedResults.length}</strong>টি{' '}
                  {resultFilter === 'free' ? 'Free' : 'Paid'}
                  {resultSubjectFilter !== 'All' ? ` (${resultSubjectFilter})` : ''} রেজাল্ট স্থায়ীভাবে মুছে ফেলবেন? (শিক্ষার্থীরা চাইলে পুনরায় পরীক্ষা দিতে পারবে।)
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={clearingResults}
                    onClick={async () => {
                      setClearingResults(true);
                      try {
                        const count = await clearExamSubmissionsByAdmin(displayedResults);
                        setConfirmClearResults(false);
                        setConfirmDeleteSubId(null);
                        await onRefresh();
                        flash('success', `${count}টি রেজাল্ট সফলভাবে ক্লিয়ার করা হয়েছে।`);
                      } catch (err) {
                        flash(
                          'error',
                          err instanceof Error ? err.message : 'রেজাল্ট শিট ক্লিয়ার করা যায়নি।'
                        );
                      } finally {
                        setClearingResults(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {clearingResults ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    disabled={clearingResults}
                    onClick={() => setConfirmClearResults(false)}
                    className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8F9FB]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Class & Subject-wise filter bar */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bn text-xs font-semibold text-[#64748B] mr-1">
                ক্লাস:
              </span>
              <select
                value={resultClassFilter}
                onChange={(e) => {
                  setResultClassFilter(e.target.value);
                  setResultSubjectFilter('All');
                  setConfirmClearResults(false);
                }}
                className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0B1220]"
              >
                <option value="All">All Classes ({tierResults.length})</option>
                {availableResultClasses.map((cls) => {
                  const count = tierResults.filter((r) => r.studentClass === cls).length;
                  return (
                    <option key={cls} value={cls}>
                      {cls} ({count})
                    </option>
                  );
                })}
              </select>

              <span className="font-bn text-xs font-semibold text-[#64748B] ml-2 mr-1">
                বিষয়ভিত্তিক শিট:
              </span>
              <button
                type="button"
                onClick={() => {
                  setResultSubjectFilter('All');
                  setConfirmClearResults(false);
                }}
                className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                  resultSubjectFilter === 'All'
                    ? 'border-[#0B1220] bg-[#0B1220] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0B1220]'
                }`}
              >
                All Subjects ({classFilteredResults.length})
              </button>
              {availableSubjects.map((subj) => {
                const count = classFilteredResults.filter(
                  (r) => (r.subject || 'General').trim().toLowerCase() === subj.toLowerCase()
                ).length;
                const active = resultSubjectFilter === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      setResultSubjectFilter(subj);
                      setConfirmClearResults(false);
                    }}
                    className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#D99A26] bg-[#FDF6E7] text-[#0B1220] font-semibold'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#D99A26]'
                    }`}
                  >
                    {subj} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {displayedResults.length === 0 ? (
            <div className="p-10 text-center font-bn text-sm text-[#64748B]">
              এই তালিকায় এখনো কোনো পরীক্ষার রেজাল্ট জমা হয়নি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Student &amp; Reg No</th>
                    {resultFilter === 'paid' && <th className="px-4 py-3">Roll No</th>}
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Marks</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {displayedResults.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1220]">{s.studentName}</p>
                        <p className="font-mono-num text-[11px] text-[#A66E12]">{s.regNo}</p>
                      </td>
                      {resultFilter === 'paid' && (
                        <td className="px-4 py-3 font-mono-num text-xs font-semibold">
                          {s.admissionRoll || '—'}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0B1220]">{s.examTitle}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {s.examType} · {s.studentClass} {s.subject}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono-num font-bold">
                        {s.status === 'graded'
                          ? `${s.obtainedMarks} / ${s.totalMarks}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {s.status === 'graded' ? (
                          <span className="text-emerald-700 font-semibold">Graded</span>
                        ) : (
                          <span className="text-amber-700 font-semibold">Needs Review</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {s.examType === 'CQ' && (
                            <button
                              type="button"
                              onClick={() => {
                                setGradeTarget(s);
                                setGradeMarks(String(s.obtainedMarks || ''));
                                setGradeFeedback(s.feedback || '');
                              }}
                              className="rounded-md bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B]"
                            >
                              {s.status === 'graded' ? 'Edit Mark' : 'Grade CQ'}
                            </button>
                          )}
                          {confirmDeleteSubId === s.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingSubId === s.id}
                                onClick={async () => {
                                  setDeletingSubId(s.id);
                                  try {
                                    await deleteExamSubmissionByAdmin(s);
                                    setConfirmDeleteSubId(null);
                                    await onRefresh();
                                    flash('success', `${s.studentName}-এর রেজাল্ট ডিলিট করা হয়েছে।`);
                                  } catch (err) {
                                    flash(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'রেজাল্ট ডিলিট করা যায়নি।'
                                    );
                                  } finally {
                                    setDeletingSubId(null);
                                  }
                                }}
                                className="rounded bg-red-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                              >
                                {deletingSubId === s.id ? '...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSubId(null)}
                                className="rounded border border-[#CBD5E1] px-2 py-1 text-[10px] font-medium text-[#475569]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSubId(s.id)}
                              className="rounded border border-[#E2E6EC] p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              title="Delete result"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: EXAM FOR SCHOLARSHIP */}
      {subTab === 'scholarship_exam' && (
        <div className="space-y-6">
          {/* Global ON/OFF Visibility Toggle Banner */}
          <div className="rounded-xl border border-[#C59B27]/60 bg-[#FDFBF5] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Award className="h-5 w-5 text-[#A66E12]" />
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  Exam for Scholarship
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    schExamEnabled
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {schExamEnabled ? 'চালু (Visible on Exam Hub)' : 'বন্ধ (Hidden from Exam Hub)'}
                </span>
              </div>
              <p className="font-bn text-xs text-[#475569]">
                চালু থাকলে Exam Hub পেজে “Exam for Scholarship” দেখাবে। শিক্ষার্থীরা শুধু <strong>Admission Roll</strong> দিয়ে পরীক্ষা দেবে। একই ক্লাসের যেকোনো কোর্স কেনা থাকলে ফি হবে মোট ফি-এর <strong>১০%</strong>, না থাকলে <strong>১০০%</strong>।
              </p>
            </div>
            <button
              type="button"
              disabled={togglingSchEnabled}
              onClick={handleToggleScholarshipExamVisibility}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-colors disabled:opacity-60 ${
                schExamEnabled
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-[#0B192C] text-[#C59B27] hover:bg-[#132947]'
              }`}
            >
              {togglingSchEnabled && <Loader2 className="h-4 w-4 animate-spin" />}
              {schExamEnabled ? 'চালু আছে — বন্ধ করুন' : 'বন্ধ আছে — চালু করুন'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
            {/* Left: Scholarship Exam Builder */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitScholarshipExam(true);
              }}
              className="xl:col-span-7 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E6EC] pb-3">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#0B192C]">
                    {schEditingExamId ? 'Edit Scholarship Exam' : 'Create Scholarship Exam'}
                  </h3>
                  <p className="font-bn text-xs text-[#64748B]">
                    এটি সবসময় Paid দেখাবে। কোর্স কেনা শিক্ষার্থীরা স্বয়ংক্রিয়ভাবে ৯০% ছাড় (১০% ফি) পাবে।
                  </p>
                </div>
                {schEditingExamId && (
                  <button
                    type="button"
                    onClick={resetSchExamForm}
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
                    value={schExamTitle}
                    onChange={(e) => setSchExamTitle(e.target.value)}
                    placeholder="e.g. SSC Scholarship Test 2027"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Bangla Subtitle
                  </label>
                  <input
                    type="text"
                    value={schExamBnTitle}
                    onChange={(e) => setSchExamBnTitle(e.target.value)}
                    placeholder="এসএসসি শিক্ষাবৃত্তি মূল্যায়ন পরীক্ষা"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Class *
                  </label>
                  <select
                    value={schExamClass}
                    onChange={(e) => {
                      const nextCls = e.target.value as Exclude<AcademicClass, 'All'>;
                      setSchExamClass(nextCls);
                      const nextSubjs = SUBJECTS_BY_EXAM_CLASS[nextCls] || [];
                      if (nextSubjs.length > 0) setSchExamSubject(nextSubjs[0]);
                    }}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium"
                  >
                    {EXAM_CLASSES.filter((c): c is Exclude<AcademicClass, 'All'> => c !== 'All').map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Subject
                  </label>
                  <select
                    value={schExamSubject}
                    onChange={(e) => setSchExamSubject(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium"
                  >
                    {(SUBJECTS_BY_EXAM_CLASS[schExamClass] || ['General']).map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                    <option value="All Subjects">All Subjects</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Type
                  </label>
                  <select
                    value={schExamType}
                    onChange={(e) => setSchExamType(e.target.value as ExamType)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-medium"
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
                    value={schExamDuration}
                    onChange={(e) => setSchExamDuration(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-2 font-mono-num text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                    Full Fee (৳) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={schExamFee}
                    onChange={(e) => setSchExamFee(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-2 font-mono-num text-xs font-bold"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-bn text-xs text-emerald-900">
                কোর্স না কেনা শিক্ষার্থী: <strong>৳{Math.max(0, Number(schExamFee || 0))}</strong> · এই ক্লাসের যেকোনো কোর্স কেনা শিক্ষার্থী (১০%):{' '}
                <strong>৳{Math.round(Math.max(0, Number(schExamFee || 0)) * 0.1)}</strong>
              </div>

              {schExamType === 'MCQ' ? (
                <div className="space-y-3 border-t border-[#E2E6EC] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      MCQ Questions ({schMcqList.length})
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSchHtmlImportOpen(true)}
                        className="inline-flex items-center gap-1 rounded border border-[#D99A26]/60 bg-[#FDF6E7] px-2.5 py-1 text-xs font-semibold text-[#92600A] hover:bg-[#FBEAC6]"
                      >
                        <Code2 className="h-3.5 w-3.5" /> Import HTML
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSchMcqList((prev) => [
                            ...prev,
                            {
                              id: `sq-${Date.now()}-${prev.length}`,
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
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {schMcqList.map((q, qi) => (
                      <div key={q.id} className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-xs font-bold text-[#A66E12]">Q{qi + 1}</span>
                          {schMcqList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setSchMcqList((prev) => prev.filter((item) => item.id !== q.id))}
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
                            setSchMcqList((prev) =>
                              prev.map((item) => (item.id === q.id ? { ...item, question: e.target.value } : item))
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
                                className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                                  isCorrect ? 'border-emerald-500 bg-emerald-50/80' : 'bg-white border-[#CBD5E1]'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`sch-correct-${q.id}`}
                                  checked={isCorrect}
                                  onChange={() =>
                                    setSchMcqList((prev) =>
                                      prev.map((item) => (item.id === q.id ? { ...item, correctIndex: oi } : item))
                                    )
                                  }
                                  className="accent-emerald-600 h-3.5 w-3.5 shrink-0"
                                />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) =>
                                    setSchMcqList((prev) =>
                                      prev.map((item) => {
                                        if (item.id !== q.id) return item;
                                        const nextOpts = [...item.options] as [string, string, string, string];
                                        nextOpts[oi] = e.target.value;
                                        return { ...item, options: nextOpts };
                                      })
                                    )
                                  }
                                  placeholder={`Option ${oi + 1}`}
                                  className="w-full bg-transparent font-bn focus:outline-none"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 border-t border-[#E2E6EC] pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      CQ Questions ({schCqList.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setSchCqList((prev) => [
                          ...prev,
                          {
                            id: `scq-${Date.now()}-${prev.length}`,
                            prompt: '',
                            subQuestions: '',
                            marks: 10,
                            answerMode: 'both',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-[#F8F9FB] px-2.5 py-1 text-xs font-semibold"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add CQ
                    </button>
                  </div>
                  {schCqList.map((cq, ci) => (
                    <div key={cq.id} className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-xs font-bold text-[#A66E12]">CQ #{ci + 1}</span>
                        {schCqList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setSchCqList((prev) => prev.filter((item) => item.id !== cq.id))}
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
                          setSchCqList((prev) =>
                            prev.map((item) => (item.id === cq.id ? { ...item, prompt: e.target.value } : item))
                          )
                        }
                        placeholder="উদ্দীপক / মূল প্রশ্ন লিখুন..."
                        className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-1.5 font-bn text-sm"
                      />
                      <textarea
                        rows={2}
                        value={cq.subQuestions || ''}
                        onChange={(e) =>
                          setSchCqList((prev) =>
                            prev.map((item) => (item.id === cq.id ? { ...item, subQuestions: e.target.value } : item))
                          )
                        }
                        placeholder="ক) ... খ) ... গ) ... ঘ) ..."
                        className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-1.5 font-bn text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="submit"
                  disabled={savingSchExam !== null}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                >
                  {savingSchExam === 'publish' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {savingSchExam === 'publish' ? 'Publishing...' : 'Publish'}
                </button>
                <button
                  type="button"
                  disabled={savingSchExam !== null}
                  onClick={() => submitScholarshipExam(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1220] hover:bg-[#F8F9FB] disabled:opacity-60"
                >
                  {savingSchExam === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Draft
                </button>
              </div>
            </form>

            {/* Right: Scholarship Exams List */}
            <div className="xl:col-span-5 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4">
                <h3 className="font-display text-lg font-semibold text-[#0B192C]">
                  Scholarship Exams ({scholarshipExams.length})
                </h3>
                <p className="font-bn text-[11px] text-[#64748B]">
                  পাবলিশ করা পরীক্ষাগুলো Roll-only মোডে ও Paid ফি-সহ Exam Hub-এ দেখাবে।
                </p>
              </div>
              {scholarshipExams.length === 0 ? (
                <div className="p-8 text-center font-bn text-xs text-[#64748B]">
                  এখনো কোনো Scholarship Exam তৈরি করা হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {scholarshipExams.map((ex) => (
                    <li key={ex.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold text-sm text-[#0B1220]">{ex.title}</p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="rounded bg-[#FDF6E7] border border-[#C59B27]/50 px-1.5 py-0.5 font-bold text-[#A66E12]">
                            Paid ৳{ex.price} (কোর্স ক্রেতা: ৳{Math.round(ex.price * 0.1)})
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-semibold ${
                              ex.published !== false
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {ex.published !== false ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B]">
                          {ex.studentClass} · {ex.subject} · {ex.type} · {ex.durationMinutes} min · {ex.totalMarks} marks
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            const { id, ...rest } = ex;
                            await saveExamByAdmin({ ...rest, published: ex.published === false }, id);
                            await onRefresh();
                            flash('success', ex.published === false ? 'পরীক্ষা প্রকাশিত হয়েছে।' : 'পরীক্ষা ড্রাফটে সরানো হয়েছে।');
                          }}
                          className="rounded border border-[#CBD5E1] px-2 py-1 text-[10px] font-semibold hover:bg-[#F1F5F9]"
                        >
                          {ex.published === false ? 'Publish' : 'Hide'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSchEditingExamId(ex.id);
                            setSchExamTitle(ex.title);
                            setSchExamBnTitle(ex.bnTitle || '');
                            setSchExamClass(
                              (ex.studentClass === 'All' ? 'SSC' : ex.studentClass) as Exclude<AcademicClass, 'All'>
                            );
                            setSchExamSubject(ex.subject || 'Physics');
                            setSchExamType(ex.type);
                            setSchExamDuration(String(ex.durationMinutes));
                            setSchExamFee(String(ex.price || 100));
                            if (ex.mcqQuestions?.length) setSchMcqList(ex.mcqQuestions);
                            if (ex.cqQuestions?.length) setSchCqList(ex.cqQuestions);
                          }}
                          className="rounded border border-[#CBD5E1] p-1 hover:bg-[#F1F5F9]"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteExamByAdmin(ex.id);
                            await onRefresh();
                            flash('success', 'Scholarship Exam ডিলিট করা হয়েছে।');
                          }}
                          className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {schHtmlImportOpen && (
            <McqHtmlImportModal
              onImport={(imported, mode) => {
                setSchMcqList((prev) => {
                  if (mode === 'replace') return imported;
                  const nonEmpty = prev.filter((item) => item.question.trim());
                  return [...nonEmpty, ...imported];
                });
                flash('success', `HTML থেকে ${imported.length}টি MCQ প্রশ্ন যোগ হয়েছে।`);
              }}
              onClose={() => setSchHtmlImportOpen(false)}
            />
          )}
        </div>
      )}

      {/* CQ Grading Modal */}
      {gradeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGradeTarget(null);
          }}
        >
          <form
            onSubmit={handleSaveGrade}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E2E6EC] pb-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                  Grade CQ Script — {gradeTarget.studentName}
                </h3>
                <p className="font-mono-num text-xs text-[#64748B]">
                  Reg: {gradeTarget.regNo} · Total Marks: {gradeTarget.totalMarks}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradeTarget(null)}
                className="rounded p-1 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Question followed directly by its uploaded photo & answer text */}
            <div className="space-y-4">
              {(() => {
                const matchedExam = exams.find((ex) => ex.id === gradeTarget.examId);
                const questionList =
                  gradeTarget.cqQuestionsSnapshot && gradeTarget.cqQuestionsSnapshot.length > 0
                    ? gradeTarget.cqQuestionsSnapshot
                    : matchedExam?.cqQuestions || [];

                if (questionList.length > 0) {
                  return questionList.map((cq, idx) => {
                    const textAns = gradeTarget.cqAnswers?.[cq.id] || '';
                    const qPhoto = gradeTarget.cqPhotos?.[cq.id] || '';
                    return (
                      <div
                        key={cq.id}
                        className="rounded-xl border border-[#CBD5E1] bg-[#F8F9FB] overflow-hidden"
                      >
                        <div className="border-b border-[#E2E6EC] bg-white p-3.5 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bn text-sm font-semibold text-[#0B1220]">
                              <span className="font-mono-num text-[#A66E12] mr-1.5">
                                CQ #{idx + 1}:
                              </span>
                              {cq.prompt}
                            </p>
                            <span className="font-mono-num text-[11px] font-semibold text-[#A66E12] shrink-0">
                              {cq.marks} marks
                            </span>
                          </div>
                          {cq.subQuestions && (
                            <p className="font-bn text-xs text-[#475569] whitespace-pre-line">
                              {cq.subQuestions}
                            </p>
                          )}
                        </div>
                        <div className="p-3.5 space-y-3">
                          {textAns && (
                            <div className="rounded-lg border border-[#E2E6EC] bg-white p-3">
                              <p className="text-[11px] font-semibold text-[#64748B] mb-1">
                                Written Text Answer
                              </p>
                              <p className="font-bn text-sm whitespace-pre-line text-[#0F172A]">
                                {textAns}
                              </p>
                            </div>
                          )}
                          {qPhoto ? (
                            <div className="space-y-1">
                              <p className="text-[11px] font-semibold text-[#0B1220]">
                                Uploaded Answer Sheet (CQ #{idx + 1})
                              </p>
                              <a
                                href={qPhoto}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block"
                              >
                                <img
                                  src={qPhoto}
                                  alt={`Student answer for CQ ${idx + 1}`}
                                  className="max-h-96 w-auto rounded-lg border border-[#CBD5E1] bg-white"
                                />
                              </a>
                            </div>
                          ) : (
                            !textAns && (
                              <p className="font-bn text-xs text-[#64748B] italic">
                                এই প্রশ্নের জন্য কোনো ছবি বা উত্তর আপলোড করা হয়নি।
                              </p>
                            )
                          )}
                        </div>
                      </div>
                    );
                  });
                }

                // Legacy fallback for submissions saved before per-question snapshots
                return Object.entries(gradeTarget.cqAnswers || {}).map(([qid, ans], idx) => (
                  <div
                    key={qid}
                    className="rounded-lg border border-[#E2E6EC] bg-[#F8F9FB] p-3"
                  >
                    <p className="text-[11px] font-semibold text-[#A66E12] mb-1">
                      Answer #{idx + 1}
                    </p>
                    <p className="font-bn text-sm whitespace-pre-line text-[#0F172A]">
                      {ans || '(ফাঁকা)'}
                    </p>
                  </div>
                ));
              })()}

              {gradeTarget.cqPhotoBase64 && (
                <div>
                  <p className="text-xs font-semibold text-[#0B1220] mb-1">
                    Uploaded Answer Sheet Photo
                  </p>
                  <img
                    src={gradeTarget.cqPhotoBase64}
                    alt="Student CQ script"
                    className="max-h-80 rounded border border-[#CBD5E1]"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E2E6EC]">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Obtained Marks *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={gradeTarget.totalMarks}
                  step="0.5"
                  value={gradeMarks}
                  onChange={(e) => setGradeMarks(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                  Teacher Feedback (Bangla)
                </label>
                <input
                  type="text"
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  placeholder="যেমন: ভালো হয়েছে, ২য় প্রশ্নের একক ঠিক করো।"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradeTarget(null)}
                className="rounded-md border border-[#E2E6EC] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGrade}
                className="rounded-md bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-50"
              >
                {savingGrade ? 'Saving...' : 'Publish Result'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==================== ADMIN USER ACCOUNTS (DEVICE LOCK RESET) ==================== */

interface AdminUsersPanelProps {
  users: UserProfile[];
  onRefresh: () => Promise<void>;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function AdminUsersPanel({ users, onRefresh, flash }: AdminUsersPanelProps) {
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  const handleClearAll = async () => {
    setClearingAll(true);
    try {
      await adminClearAllUserAccounts(users);
      setConfirmClearAll(false);
      await onRefresh();
      flash('success', 'সব User Panel অ্যাকাউন্ট হিস্ট্রি মুছে ফেলা হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ক্লিয়ার করা যায়নি।');
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
      <div className="border-b border-[#E2E6EC] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#0B1220] flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#A66E12]" />
            User Panel Accounts &amp; Single-Device Lock ({users.length})
          </h3>
          <p className="font-bn text-[11px] text-[#64748B]">
            অন্য ডিভাইসে লগইন করলে আগের ডিভাইস অটো লগআউট হয়। চাইলে যেকোনো ইউজার ব্লক, ডিলিট বা পুরো হিস্ট্রি ক্লিয়ার করতে পারবেন।
          </p>
        </div>

        {users.length > 0 && (
          <div>
            {confirmClearAll ? (
              <div className="inline-flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-red-700">Clear all {users.length}?</span>
                <button
                  type="button"
                  disabled={clearingAll}
                  onClick={handleClearAll}
                  className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {clearingAll ? 'Clearing...' : 'Confirm Clear'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All History
              </button>
            )}
          </div>
        )}
      </div>

      {users.length === 0 ? (
        <div className="p-8 text-center font-bn text-sm text-[#64748B]">
          এখনো কোনো শিক্ষার্থী User Panel অ্যাকাউন্ট খোলেনি।
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">Student</th>
                <th className="px-4 py-2.5">Reg No</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Status / Device</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC]">
              {users.map((u) => {
                const locked = Boolean(u.activeSessionId);
                const isBlocked = Boolean(u.blocked);
                return (
                  <tr key={u.uid} className={isBlocked ? 'bg-red-50/40' : ''}>
                    <td className="px-4 py-3 font-semibold text-[#0B1220]">
                      {u.studentName}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[#A66E12]">{u.regNo}</td>
                    <td className="px-4 py-3 text-[#475569]">{u.email}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      {isBlocked ? (
                        <span className="inline-flex items-center gap-1 rounded bg-red-100 border border-red-200 px-2 py-0.5 text-[10px] font-bold text-red-800">
                          <XCircle className="h-3 w-3" />
                          Blocked
                        </span>
                      ) : locked ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <AlertCircle className="h-3 w-3" />
                          {u.activeDeviceInfo || 'Active Session'}
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">Logged out</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {locked && !isBlocked && (
                          <button
                            type="button"
                            disabled={busyUid === u.uid}
                            onClick={async () => {
                              setBusyUid(u.uid);
                              try {
                                await adminResetUserDeviceLock(u.uid);
                                await onRefresh();
                                flash(
                                  'success',
                                  `${u.studentName}-এর ডিভাইস লক রিসেট করা হয়েছে।`
                                );
                              } catch (err) {
                                flash(
                                  'error',
                                  err instanceof Error ? err.message : 'রিসেট ব্যর্থ।'
                                );
                              } finally {
                                setBusyUid(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[#D99A26]/60 bg-[#FDF6E7] px-2 py-1 text-[11px] font-medium text-[#92600A] hover:bg-[#FBEAC6] disabled:opacity-50"
                          >
                            <Unlock className="h-3 w-3" />
                            Reset
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={async () => {
                            setBusyUid(u.uid);
                            try {
                              await adminSetUserBlocked(u.uid, !isBlocked);
                              await onRefresh();
                              flash(
                                'success',
                                isBlocked
                                  ? `${u.studentName}-কে আনব্লক করা হয়েছে।`
                                  : `${u.studentName}-কে ব্লক করা হয়েছে।`
                              );
                            } catch (err) {
                              flash(
                                'error',
                                err instanceof Error ? err.message : 'ব্যর্থ হয়েছে।'
                              );
                            } finally {
                              setBusyUid(null);
                            }
                          }}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold disabled:opacity-50 ${
                            isBlocked
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {isBlocked ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Unblock
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" />
                              Block
                            </>
                          )}
                        </button>
                        {confirmDeleteUid === u.uid ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={async () => {
                                setBusyUid(u.uid);
                                try {
                                  await adminDeleteUserAccount(u);
                                  setConfirmDeleteUid(null);
                                  await onRefresh();
                                  flash('success', `${u.studentName}-এর অ্যাকাউন্ট ডিলিট হয়েছে।`);
                                } catch (err) {
                                  flash(
                                    'error',
                                    err instanceof Error ? err.message : 'ডিলিট ব্যর্থ।'
                                  );
                                } finally {
                                  setBusyUid(null);
                                }
                              }}
                              className="rounded bg-red-600 px-2 py-1 text-[10px] font-bold text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUid(null)}
                              className="rounded border border-[#CBD5E1] px-1.5 py-1 text-[10px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUid(u.uid)}
                            className="inline-flex items-center rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                            title="Delete User"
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
  );
}
