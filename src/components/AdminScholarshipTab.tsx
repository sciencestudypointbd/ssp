import {
  Bell,
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Lock,
  Pencil,
  Pin,
  Printer,
  Save,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  SCHOLARSHIP_CLASSES,
  ScholarshipClass,
  ScholarshipClassFee,
  ScholarshipNotice,
  ScholarshipPayment,
  ScholarshipSchool,
  ScholarshipStudent,
} from '../data/siteData';
import {
  DEFAULT_SCHOLARSHIP_FEES,
  deleteScholarshipNoticeByAdmin,
  deleteScholarshipPaymentByAdmin,
  deleteScholarshipStudentByAdmin,
  deleteSchoolByAdmin,
  downloadScholarshipNoticeAttachment,
  fetchAllScholarshipPaymentsForAdmin,
  fetchAllScholarshipStudentsForAdmin,
  fetchAllSchoolsForAdmin,
  fetchScholarshipFeeConfig,
  fetchScholarshipNotices,
  readScholarshipNoticeFile,
  saveScholarshipFeeConfig,
  saveScholarshipNoticeByAdmin,
  updateScholarshipPaymentByAdmin,
  updateScholarshipStudentByAdmin,
  updateSchoolByAdmin,
} from '../lib/scholarshipService';
import { PrintableScholarshipAdmitCards } from './ScholarshipAdmitCard';

interface AdminScholarshipTabProps {
  signatureUrl?: string;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function AdminScholarshipTab({
  signatureUrl,
  flash,
}: AdminScholarshipTabProps) {
  const [subTab, setSubTab] = useState<
    'schools' | 'students' | 'payments' | 'fees' | 'notices'
  >('schools');
  const [loading, setLoading] = useState(true);

  const [schools, setSchools] = useState<ScholarshipSchool[]>([]);
  const [students, setStudents] = useState<ScholarshipStudent[]>([]);
  const [payments, setPayments] = useState<ScholarshipPayment[]>([]);
  const [notices, setNotices] = useState<ScholarshipNotice[]>([]);
  const [fees, setFees] = useState<Record<ScholarshipClass, ScholarshipClassFee>>(
    DEFAULT_SCHOLARSHIP_FEES
  );
  const [savingFees, setSavingFees] = useState(false);

  // Filters & inline edit states
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [rollDrafts, setRollDrafts] = useState<Record<string, string>>({});
  const [stuTypeFilter, setStuTypeFilter] = useState<'all' | 'institutional' | 'individual'>(
    'all'
  );
  const [stuClassFilter, setStuClassFilter] = useState<'all' | ScholarshipClass>('all');
  const [stuStatusFilter, setStuStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [rejectDrafts, setRejectDrafts] = useState<Record<string, string>>({});

  // Notice form
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeFileData, setNoticeFileData] = useState('');
  const [noticeFileName, setNoticeFileName] = useState('');
  const [noticeFileType, setNoticeFileType] = useState('');
  const [noticeFileUrl, setNoticeFileUrl] = useState('');
  const [readingNoticeFile, setReadingNoticeFile] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);

  // Proof document preview & print modal
  const [proofPreview, setProofPreview] = useState<{ title: string; url: string } | null>(
    null
  );
  const [printModal, setPrintModal] = useState<{
    students: ScholarshipStudent[];
    title: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sch, stu, pay, feeCfg, notList] = await Promise.all([
        fetchAllSchoolsForAdmin(),
        fetchAllScholarshipStudentsForAdmin(),
        fetchAllScholarshipPaymentsForAdmin(),
        fetchScholarshipFeeConfig(),
        fetchScholarshipNotices(),
      ]);
      setSchools(sch);
      setStudents(stu);
      setPayments(pay);
      setFees(feeCfg.fees);
      setNotices(notList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredStudents = useMemo(
    () =>
      students.filter((s) => {
        if (stuTypeFilter !== 'all' && s.type !== stuTypeFilter) return false;
        if (stuClassFilter !== 'all' && s.studentClass !== stuClassFilter) return false;
        if (stuStatusFilter !== 'all' && s.status !== stuStatusFilter) return false;
        return true;
      }),
    [students, stuTypeFilter, stuClassFilter, stuStatusFilter]
  );

  const handleSaveFees = async () => {
    setSavingFees(true);
    try {
      await saveScholarshipFeeConfig(fees);
      flash('success', 'সব ক্লাসের প্রতিষ্ঠানিক ও ব্যক্তিগত শিক্ষাবৃত্তি ফি সংরক্ষিত হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ফি সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingFees(false);
    }
  };

  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeBody('');
    setNoticePinned(false);
    setNoticeFileData('');
    setNoticeFileName('');
    setNoticeFileType('');
    setNoticeFileUrl('');
  };

  const handleNoticeFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReadingNoticeFile(true);
    try {
      const parsed = await readScholarshipNoticeFile(file);
      setNoticeFileData(parsed.fileData);
      setNoticeFileName(parsed.fileName);
      setNoticeFileType(parsed.fileType);
      setNoticeFileUrl('');
      flash('success', `ফাইল যুক্ত হয়েছে: ${parsed.fileName}`);
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'ফাইল আপলোড করা যায়নি।');
    } finally {
      setReadingNoticeFile(false);
    }
  };

  const handleNoticeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    setSavingNotice(true);
    try {
      await saveScholarshipNoticeByAdmin(
        {
          title: noticeTitle,
          contentBn: noticeBody,
          date: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          pinned: noticePinned,
          fileData: noticeFileData,
          fileName: noticeFileName,
          fileType: noticeFileType,
          fileUrl: noticeFileUrl,
        },
        editingNoticeId || undefined
      );
      resetNoticeForm();
      await loadAll();
      flash('success', 'শিক্ষাবৃত্তি নোটিশ সংরক্ষিত হয়েছে।');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'নোটিশ সেভ করা যায়নি।');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleBulkPrint = () => {
    const approved = filteredStudents.filter((s) => s.status === 'approved');
    if (approved.length === 0) {
      flash('error', 'ফিল্টারকৃত তালিকায় কোনো Approved শিক্ষার্থী নেই।');
      return;
    }
    setPrintModal({
      students: approved,
      title: `Scholarship Admit Cards (${stuClassFilter === 'all' ? 'All Classes' : `Class ${stuClassFilter}`})`,
    });
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation exclusively inside Scholarship Tab */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white p-1.5">
        <div className="flex flex-wrap gap-1">
          {[
            {
              id: 'schools',
              label: `Institutions (${schools.filter((s) => s.status === 'pending').length}/${schools.length})`,
              icon: Building2,
            },
            {
              id: 'students',
              label: `Students & Applicants (${students.filter((s) => s.status === 'pending').length}/${students.length})`,
              icon: Users,
            },
            {
              id: 'payments',
              label: `Payments (${payments.filter((p) => p.status === 'pending').length})`,
              icon: CreditCard,
            },
            { id: 'fees', label: 'Fee Settings', icon: Coins },
            { id: 'notices', label: `Notices (${notices.length})`, icon: Bell },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  subTab === t.id
                    ? 'bg-[#0B192C] text-white'
                    : 'text-[#475569] hover:bg-[#F1F5F9]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#C59B27]" />
                {t.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="px-3 py-1.5 text-xs font-semibold text-[#A66E12] hover:underline"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-12 text-center text-sm text-[#64748B]">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#C59B27]" />
          Loading Scholarship Data...
        </div>
      ) : (
        <>
          {/* ==================== 1. INSTITUTIONS ==================== */}
          {subTab === 'schools' && (
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4">
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  Institutional Scholarship Accounts ({schools.length})
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  Approve করলে প্রতিষ্ঠানের সব ফিচার আনলক হবে। School Code (যেমন SSP-5432) যেকোনো সময় এডিট করতে পারবেন।
                </p>
              </div>
              {schools.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  এখনো কোনো প্রতিষ্ঠান অ্যাকাউন্ট খোলেনি।
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3">Institution</th>
                        <th className="px-3 py-3">School Code</th>
                        <th className="px-3 py-3">Classes</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EC]">
                      {schools.map((sch) => (
                        <tr key={sch.uid}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0B192C]">{sch.schoolName}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {sch.address} · <span className="font-mono-num">{sch.phone}</span>
                              {sch.email ? ` · ${sch.email}` : ''}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={codeDrafts[sch.uid] ?? sch.schoolCode}
                                onChange={(e) =>
                                  setCodeDrafts((prev) => ({
                                    ...prev,
                                    [sch.uid]: e.target.value.toUpperCase(),
                                  }))
                                }
                                className="w-24 rounded border border-[#CBD5E1] px-2 py-1 font-mono-num text-xs uppercase"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const next = (codeDrafts[sch.uid] ?? sch.schoolCode).trim();
                                  if (!next) return;
                                  await updateSchoolByAdmin(
                                    sch.uid,
                                    { schoolCode: next },
                                    sch.schoolCode
                                  );
                                  await loadAll();
                                  flash('success', `School Code আপডেট হয়েছে: ${next}`);
                                }}
                                className="rounded border border-[#CBD5E1] px-2 py-1 text-[10px] font-semibold hover:bg-[#F1F5F9]"
                              >
                                Save
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            {sch.classFrom} – {sch.classTo}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                sch.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : sch.status === 'rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {sch.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {sch.status !== 'approved' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateSchoolByAdmin(sch.uid, { status: 'approved' });
                                    await loadAll();
                                    flash('success', `${sch.schoolName} অ্যাপ্রুভ হয়েছে।`);
                                  }}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Approve
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateSchoolByAdmin(sch.uid, { status: 'pending' });
                                    await loadAll();
                                    flash('success', `${sch.schoolName} পুনরায় লক (Pending) করা হয়েছে।`);
                                  }}
                                  className="inline-flex items-center gap-1 rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  <Lock className="h-3 w-3" />
                                  Lock
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteSchoolByAdmin(sch);
                                  await loadAll();
                                  flash('success', `${sch.schoolName} ডিলিট করা হয়েছে।`);
                                }}
                                className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                                title="Delete school"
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
          )}

          {/* ==================== 2. STUDENTS & INDIVIDUAL APPLICANTS ==================== */}
          {subTab === 'students' && (
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                    Scholarship Candidates ({filteredStudents.length})
                  </h2>
                  <p className="font-bn text-xs text-[#64748B]">
                    রোল নম্বর দিয়ে Approve করুন। Approve হলে শিক্ষার্থী/প্রতিষ্ঠান অ্যাডমিট কার্ড ডাউনলোড করতে পারবে।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={stuTypeFilter}
                    onChange={(e) => setStuTypeFilter(e.target.value as typeof stuTypeFilter)}
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Types</option>
                    <option value="institutional">Institutional</option>
                    <option value="individual">Individual</option>
                  </select>
                  <select
                    value={stuClassFilter}
                    onChange={(e) => setStuClassFilter(e.target.value as typeof stuClassFilter)}
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Classes</option>
                    {SCHOLARSHIP_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        Class {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={stuStatusFilter}
                    onChange={(e) => setStuStatusFilter(e.target.value as typeof stuStatusFilter)}
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleBulkPrint}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
                    Bulk Print Admit Cards
                  </button>
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  কোনো প্রার্থী পাওয়া যায়নি।
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3">Candidate</th>
                        <th className="px-3 py-3">Type / School</th>
                        <th className="px-3 py-3">Class</th>
                        <th className="px-3 py-3">Roll No</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EC]">
                      {filteredStudents.map((s) => (
                        <tr key={s.id}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              {s.photoBase64 && (
                                <img
                                  src={s.photoBase64}
                                  alt={s.studentName}
                                  className="h-11 w-9 rounded object-cover border border-[#CBD5E1] shrink-0"
                                />
                              )}
                              <div>
                                <p className="font-semibold text-[#0B192C]">{s.studentName}</p>
                                <p className="text-[11px] text-[#64748B]">
                                  F: {s.fatherName} · M: {s.motherName}
                                </p>
                                <p className="text-[10px] text-[#64748B] font-mono-num">
                                  DOB: {s.dateOfBirth} · {s.phone}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-semibold capitalize text-[#0B192C]">{s.type}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {s.schoolName ? `${s.schoolName} (${s.schoolCode})` : 'Personal'}
                            </p>
                            {s.proofDocBase64 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setProofPreview({
                                    title: `Class Proof — ${s.studentName}`,
                                    url: s.proofDocBase64!,
                                  })
                                }
                                className="mt-1 text-[10px] font-semibold text-blue-700 hover:underline"
                              >
                                View Class Proof
                              </button>
                            )}
                          </td>
                          <td className="px-3 py-3 font-medium">Class {s.studentClass}</td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={rollDrafts[s.id] ?? s.rollNo}
                              onChange={(e) =>
                                setRollDrafts((prev) => ({
                                  ...prev,
                                  [s.id]: e.target.value,
                                }))
                              }
                              placeholder="Enter Roll"
                              className="w-24 rounded border border-[#CBD5E1] px-2 py-1 font-mono-num text-xs"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                s.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : s.status === 'rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  const roll = (rollDrafts[s.id] ?? s.rollNo).trim();
                                  if (!roll) {
                                    flash('error', 'Approve করার আগে Roll No লিখুন।');
                                    return;
                                  }
                                  await updateScholarshipStudentByAdmin(s.id, {
                                    rollNo: roll,
                                    status: 'approved',
                                    rejectReason: '',
                                  });
                                  await loadAll();
                                  flash('success', `${s.studentName}-কে Roll ${roll} দিয়ে অ্যাপ্রুভ করা হয়েছে।`);
                                }}
                                className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Approve
                              </button>
                              {s.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPrintModal({
                                      students: [s],
                                      title: `Admit Card — ${s.studentName} (${s.rollNo})`,
                                    })
                                  }
                                  className="rounded border border-[#C59B27] bg-[#FDF6E7] p-1 text-[#0B192C]"
                                  title="Print Admit Card"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateScholarshipStudentByAdmin(s.id, {
                                    status: 'rejected',
                                  });
                                  await loadAll();
                                  flash('success', `${s.studentName}-এর আবেদন Reject করা হয়েছে।`);
                                }}
                                className="rounded border border-amber-200 p-1 text-amber-800 hover:bg-amber-50"
                                title="Reject"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteScholarshipStudentByAdmin(s.id);
                                  await loadAll();
                                  flash('success', `${s.studentName} ডিলিট করা হয়েছে।`);
                                }}
                                className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                                title="Delete"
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
          )}

          {/* ==================== 3. PAYMENTS ==================== */}
          {subTab === 'payments' && (
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] px-5 py-4">
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  Institutional Scholarship Payments ({payments.length})
                </h2>
              </div>
              {payments.length === 0 ? (
                <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                  কোনো পেমেন্ট রিকোয়েস্ট এখনো জমা হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E6EC]">
                  {payments.map((p) => (
                    <li key={p.id} className="p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1 text-xs">
                        <p className="text-sm font-bold text-[#0B192C]">
                          {p.schoolName}{' '}
                          <span className="font-mono-num text-[#A66E12]">({p.schoolCode})</span>
                        </p>
                        <p className="font-mono-num text-[#334155]">
                          Total: <strong>৳{p.totalAmount}</strong> ({p.studentCount} students) ·{' '}
                          {p.method} · Sender: {p.senderPhone} · TxID: <strong>{p.txId}</strong>
                        </p>
                        <p className="text-[#64748B]">Submitted: {p.submittedAt}</p>
                        {p.rejectReason && (
                          <p className="font-bn text-red-700">Reject Reason: {p.rejectReason}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            p.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : p.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await updateScholarshipPaymentByAdmin(p.id, {
                                  status: 'approved',
                                  rejectReason: '',
                                });
                                await loadAll();
                                flash('success', `${p.schoolName}-এর পেমেন্ট Approve হয়েছে।`);
                              }}
                              className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Approve
                            </button>
                            <input
                              type="text"
                              value={rejectDrafts[p.id] || ''}
                              onChange={(e) =>
                                setRejectDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                              }
                              placeholder="Reject reason"
                              className="w-36 rounded border border-[#CBD5E1] px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await updateScholarshipPaymentByAdmin(p.id, {
                                  status: 'rejected',
                                  rejectReason: rejectDrafts[p.id] || 'TxID যাচাইয়ে মেলেনি।',
                                });
                                await loadAll();
                                flash('success', `${p.schoolName}-এর পেমেন্ট Reject করা হয়েছে।`);
                              }}
                              className="rounded bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteScholarshipPaymentByAdmin(p.id);
                            await loadAll();
                            flash('success', 'পেমেন্ট রেকর্ড ডিলিট করা হয়েছে।');
                          }}
                          className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* ==================== 4. FEE SETTINGS (Institutional vs Individual per Class) ==================== */}
          {subTab === 'fees' && (
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                    Scholarship Fee Settings (Class One – Ten)
                  </h2>
                  <p className="font-bn text-xs text-[#64748B]">
                    প্রতিটি ক্লাসের জন্য প্রতিষ্ঠানিক ও ব্যক্তিগত ফি আলাদাভাবে নির্ধারণ করুন।
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingFees}
                  onClick={handleSaveFees}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#C59B27] px-5 py-2 text-xs font-bold text-[#0B192C] disabled:opacity-60"
                >
                  {savingFees ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save All Fees
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="px-5 py-3">Class</th>
                      <th className="px-5 py-3">Institutional Fee (৳ / student)</th>
                      <th className="px-5 py-3">Individual Fee (৳ / student)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {SCHOLARSHIP_CLASSES.map((cls) => (
                      <tr key={cls}>
                        <td className="px-5 py-2.5 font-semibold text-[#0B192C]">Class {cls}</td>
                        <td className="px-5 py-2.5">
                          <input
                            type="number"
                            min={0}
                            value={fees[cls]?.institutionalFee ?? 0}
                            onChange={(e) =>
                              setFees((prev) => ({
                                ...prev,
                                [cls]: {
                                  ...prev[cls],
                                  institutionalFee: Math.max(0, Number(e.target.value) || 0),
                                },
                              }))
                            }
                            className="w-32 rounded border border-[#CBD5E1] px-3 py-1.5 font-mono-num text-sm"
                          />
                        </td>
                        <td className="px-5 py-2.5">
                          <input
                            type="number"
                            min={0}
                            value={fees[cls]?.individualFee ?? 0}
                            onChange={(e) =>
                              setFees((prev) => ({
                                ...prev,
                                [cls]: {
                                  ...prev[cls],
                                  individualFee: Math.max(0, Number(e.target.value) || 0),
                                },
                              }))
                            }
                            className="w-32 rounded border border-[#CBD5E1] px-3 py-1.5 font-mono-num text-sm"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 5. SCHOLARSHIP NOTICES ==================== */}
          {subTab === 'notices' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <form
                onSubmit={handleNoticeSubmit}
                className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                  {editingNoticeId ? 'Edit Scholarship Notice' : 'Publish Scholarship Notice'}
                </h2>
                <input
                  type="text"
                  required
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="নোটিশের শিরোনাম"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
                />
                <textarea
                  rows={4}
                  required
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="শিক্ষাবৃত্তি সংক্রান্ত বিস্তারিত..."
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-bn text-sm"
                />
                <div className="rounded-lg border border-[#E2E6EC] bg-[#FAF8F3] p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-[#0B192C]">
                    Attach File (Optional) · PDF / Image (Max 700 KB)
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132947]">
                      {readingNoticeFile ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-[#C59B27]" />
                      )}
                      {noticeFileData ? 'Change File' : 'Upload File'}
                      <input
                        type="file"
                        accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
                        onChange={handleNoticeFileUpload}
                        className="sr-only"
                      />
                    </label>
                    {noticeFileData && (
                      <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 max-w-full">
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate max-w-[160px]">
                          {noticeFileName || 'Attached file'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setNoticeFileData('');
                            setNoticeFileName('');
                            setNoticeFileType('');
                          }}
                          className="text-emerald-700 hover:text-red-600"
                          aria-label="Remove attached file"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    type="url"
                    value={noticeFileUrl}
                    onChange={(e) => {
                      setNoticeFileUrl(e.target.value);
                      if (e.target.value.trim()) {
                        setNoticeFileData('');
                        setNoticeFileName('');
                        setNoticeFileType('');
                      }
                    }}
                    placeholder="Or paste PDF / Google Drive link (https://...)"
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#A66E12]">
                    <input
                      type="checkbox"
                      checked={noticePinned}
                      onChange={(e) => setNoticePinned(e.target.checked)}
                      className="h-4 w-4 accent-[#C59B27]"
                    />
                    <Pin className="h-3.5 w-3.5" />
                    Pin Notice
                  </label>
                  {editingNoticeId && (
                    <button
                      type="button"
                      onClick={resetNoticeForm}
                      className="text-xs font-medium text-[#64748B] hover:text-[#0B192C]"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={savingNotice || readingNoticeFile}
                  className="w-full rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {savingNotice ? 'Saving...' : editingNoticeId ? 'Update Notice' : 'Publish Notice'}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="border-b border-[#E2E6EC] px-5 py-4">
                  <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                    Scholarship Notices ({notices.length})
                  </h2>
                </div>
                {notices.length === 0 ? (
                  <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                    কোনো নোটিশ প্রকাশিত হয়নি।
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E2E6EC]">
                    {notices.map((n) => {
                      const hasAttachment = Boolean(n.fileData || n.fileUrl);
                      return (
                        <li key={n.id} className="p-4 flex items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                              {n.pinned && <Pin className="h-3 w-3 fill-[#C59B27] text-[#A66E12]" />}
                              <span className="font-mono-num">{n.date}</span>
                            </div>
                            <p className="font-bn text-sm font-semibold text-[#0B192C]">{n.title}</p>
                            <p className="font-bn text-xs text-[#475569] whitespace-pre-line">
                              {n.contentBn}
                            </p>
                            {hasAttachment && (
                              <button
                                type="button"
                                onClick={() => downloadScholarshipNoticeAttachment(n)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27]/60 bg-[#FDF6E7] px-2.5 py-1 text-[11px] font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
                              >
                                <Download className="h-3 w-3 text-[#A66E12]" />
                                {n.fileName || 'Download / Open Attachment'}
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoticeId(n.id);
                                setNoticeTitle(n.title);
                                setNoticeBody(n.contentBn);
                                setNoticePinned(Boolean(n.pinned));
                                setNoticeFileData(n.fileData || '');
                                setNoticeFileName(n.fileName || '');
                                setNoticeFileType(n.fileType || '');
                                setNoticeFileUrl(n.fileUrl || '');
                              }}
                              className="rounded border border-[#CBD5E1] p-1.5"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                            type="button"
                            onClick={async () => {
                              await deleteScholarshipNoticeByAdmin(n.id);
                              await loadAll();
                              flash('success', 'নোটিশ ডিলিট করা হয়েছে।');
                            }}
                            className="rounded border border-red-200 p-1.5 text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Proof Document Preview Modal */}
      {proofPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setProofPreview(null);
          }}
        >
          <div className="max-w-xl w-full rounded-xl bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0B192C]">{proofPreview.title}</h3>
              <button
                type="button"
                onClick={() => setProofPreview(null)}
                className="text-xs font-semibold text-[#64748B]"
              >
                Close
              </button>
            </div>
            <img
              src={proofPreview.url}
              alt={proofPreview.title}
              className="max-h-[70vh] w-full rounded object-contain border border-[#E2E6EC]"
            />
          </div>
        </div>
      )}

      {printModal && (
        <PrintableScholarshipAdmitCards
          students={printModal.students}
          title={printModal.title}
          signatureUrl={signatureUrl}
          onClose={() => setPrintModal(null)}
        />
      )}
    </div>
  );
}
