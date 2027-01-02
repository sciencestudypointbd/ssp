import {
  Award,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Coins,
  CreditCard,
  Download,
  FileText,
  Hash,
  Loader2,
  Lock,
  Mail,
  MapPin,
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
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SCHOLARSHIP_CLASSES,
  SCHOLARSHIP_TYPES,
  ScholarshipClass,
  ScholarshipClassFee,
  ScholarshipNotice,
  ScholarshipPayment,
  ScholarshipSchool,
  ScholarshipSettings,
  ScholarshipStudent,
  ScholarshipWinner,
} from '../data/siteData';
import {
  attachScholarshipWinnerPhoto,
  batchAssignRollsAndCenterByAdmin,
  DEFAULT_SCHOLARSHIP_FEES,
  deleteScholarshipNoticeByAdmin,
  deleteScholarshipPaymentByAdmin,
  deleteScholarshipStudentByAdmin,
  deleteScholarshipWinnerByAdmin,
  deleteSchoolByAdmin,
  downloadScholarshipNoticeAttachment,
  fetchAllScholarshipPaymentsForAdmin,
  fetchAllScholarshipStudentsForAdmin,
  fetchAllSchoolsForAdmin,
  fetchScholarshipFeeConfig,
  fetchScholarshipNotices,
  fetchScholarshipSettings,
  fetchScholarshipWinners,
  generateScholarshipCertificateId,
  isSyntheticSchoolEmail,
  readScholarshipNoticeFile,
  saveScholarshipFeeConfig,
  saveScholarshipNoticeByAdmin,
  saveScholarshipSettings,
  saveScholarshipWinnerByAdmin,
  updateScholarshipPaymentByAdmin,
  updateScholarshipStudentByAdmin,
  updateSchoolByAdmin,
  updateSchoolEmailByAdmin,
} from '../lib/scholarshipService';
import {
  PrintableBulkScholarshipCertificates,
  PrintableScholarshipCertificate,
  UnifiedScholarshipCertificateData,
} from './AdminPrintViews';
import { PrintableScholarshipAdmitCards } from './ScholarshipAdmitCard';
import {
  compareRollSerial,
  PrintableScholarshipAttendanceSheet,
} from './ScholarshipAttendanceSheet';
import { OfficialNoticeModal } from './OfficialNoticeDocument';
import { PrintableScholarshipSummarySheet } from './ScholarshipSummarySheet';

function parseRollTemplate(
  raw: string
): { prefix: string; startNum: number; padLen: number } | null {
  const trimmed = raw.trim().toUpperCase();
  const match = trimmed.match(/^(.*?)(\d+)$/);
  if (!match) return null;
  return {
    prefix: match[1],
    startNum: parseInt(match[2], 10),
    padLen: match[2].length,
  };
}

function formatSequentialRoll(
  tpl: { prefix: string; startNum: number; padLen: number },
  offset: number
): string {
  return `${tpl.prefix}${String(tpl.startNum + offset).padStart(tpl.padLen, '0')}`;
}

interface AdminScholarshipTabProps {
  officialSignatureUrl?: string;
  controllerSignatureUrl?: string;
  coordinatorSignatureUrl?: string;
  directorSignatureUrl?: string;
  flash: (kind: 'success' | 'error', text: string) => void;
}

export function AdminScholarshipTab({
  officialSignatureUrl,
  controllerSignatureUrl,
  coordinatorSignatureUrl,
  directorSignatureUrl,
  flash,
}: AdminScholarshipTabProps) {
  const [subTab, setSubTab] = useState<
    'schools' | 'students' | 'rolls' | 'payments' | 'fees' | 'winners' | 'notices'
  >('schools');
  const [loading, setLoading] = useState(true);

  const [schools, setSchools] = useState<ScholarshipSchool[]>([]);
  const [students, setStudents] = useState<ScholarshipStudent[]>([]);
  const [payments, setPayments] = useState<ScholarshipPayment[]>([]);
  const [notices, setNotices] = useState<ScholarshipNotice[]>([]);
  const [winners, setWinners] = useState<ScholarshipWinner[]>([]);
  const [settings, setSettings] = useState<ScholarshipSettings>({
    applicationOpen: true,
    startDate: '',
    endDate: '',
    examDate: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [fees, setFees] = useState<Record<ScholarshipClass, ScholarshipClassFee>>(
    DEFAULT_SCHOLARSHIP_FEES
  );
  const [savingFees, setSavingFees] = useState(false);

  // Filters & inline edit states
  const [schoolViewTab, setSchoolViewTab] = useState<'accounts' | 'emails'>('accounts');
  const [emailDrafts, setEmailDrafts] = useState<Record<string, string>>({});
  const [savingEmailUid, setSavingEmailUid] = useState<string | null>(null);
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [rollDrafts, setRollDrafts] = useState<Record<string, string>>({});
  const [stuTypeFilter, setStuTypeFilter] = useState<'all' | 'institutional' | 'individual'>(
    'all'
  );
  const [stuSchoolFilter, setStuSchoolFilter] = useState<string>('all');
  const [stuClassFilter, setStuClassFilter] = useState<'all' | ScholarshipClass>('all');
  const [stuStatusFilter, setStuStatusFilter] = useState<
    'all' | 'draft' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [rejectDrafts, setRejectDrafts] = useState<Record<string, string>>({});
  const [rejectingStudent, setRejectingStudent] = useState<ScholarshipStudent | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectingBusy, setRejectingBusy] = useState(false);

  // Rolls & Centers sub-tab state
  const [rollClass, setRollClass] = useState<ScholarshipClass>('Five');
  const [schoolStartRolls, setSchoolStartRolls] = useState<Record<string, string>>({});
  const [schoolCenters, setSchoolCenters] = useState<Record<string, string>>({});
  const [assigningSchoolKey, setAssigningSchoolKey] = useState<string | null>(null);
  const [lastRollSummary, setLastRollSummary] = useState<{
    schoolName: string;
    studentClass: ScholarshipClass;
    startRoll: string;
    endRoll: string;
    nextRoll: string;
    count: number;
    center: string;
  } | null>(null);
  const [indRollDrafts, setIndRollDrafts] = useState<Record<string, string>>({});
  const [indCenterDrafts, setIndCenterDrafts] = useState<Record<string, string>>({});
  const [savingIndId, setSavingIndId] = useState<string | null>(null);
  const [indClassFilter, setIndClassFilter] = useState<'all' | ScholarshipClass>('all');
  const [attCenterFilter, setAttCenterFilter] = useState<string>('all');
  const [attClassFilter, setAttClassFilter] = useState<'all' | ScholarshipClass>('all');
  const [attendanceModal, setAttendanceModal] = useState<{
    students: ScholarshipStudent[];
    centerLabel: string;
    classLabel: string;
  } | null>(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [sumSchoolFilter, setSumSchoolFilter] = useState<string>('all');
  const [sumClassFilter, setSumClassFilter] = useState<'all' | ScholarshipClass>('all');
  const [sumStatusFilter, setSumStatusFilter] = useState<
    'all' | 'draft' | 'pending' | 'approved' | 'rejected'
  >('all');

  // Winners / Results form
  const [editingWinnerId, setEditingWinnerId] = useState<string | null>(null);
  const [winCertificateId, setWinCertificateId] = useState('');
  const [winRoll, setWinRoll] = useState('');
  const [winName, setWinName] = useState('');
  const [winClass, setWinClass] = useState<ScholarshipClass>('Five');
  const [winYear, setWinYear] = useState(String(new Date().getFullYear()));
  const [winType, setWinType] = useState<string>(SCHOLARSHIP_TYPES[0]);
  const [winCustomType, setWinCustomType] = useState('');
  const [winSchoolCode, setWinSchoolCode] = useState('');
  const [winSchoolName, setWinSchoolName] = useState('');
  const [winNote, setWinNote] = useState('');
  const [savingWinner, setSavingWinner] = useState(false);
  const [winSchoolFilter, setWinSchoolFilter] = useState<string>('all');
  const [winClassFilter, setWinClassFilter] = useState<'all' | ScholarshipClass>('all');
  const [winTypeFilter, setWinTypeFilter] = useState<string>('all');
  const [certPreview, setCertPreview] = useState<UnifiedScholarshipCertificateData | null>(
    null
  );
  const [bulkCertPreview, setBulkCertPreview] = useState<{
    title: string;
    items: UnifiedScholarshipCertificateData[];
  } | null>(null);

  // Notice form
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [selectedNoticeView, setSelectedNoticeView] = useState<ScholarshipNotice | null>(null);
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
      const [sch, stu, pay, feeCfg, notList, setCfg, winList] = await Promise.all([
        fetchAllSchoolsForAdmin(),
        fetchAllScholarshipStudentsForAdmin(),
        fetchAllScholarshipPaymentsForAdmin(),
        fetchScholarshipFeeConfig(),
        fetchScholarshipNotices(),
        fetchScholarshipSettings(),
        fetchScholarshipWinners(),
      ]);
      setSchools(sch);
      setStudents(stu);
      setPayments(pay);
      setFees(feeCfg.fees);
      setNotices(notList);
      setSettings(setCfg);
      setWinners(winList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Silently sync missing admit card photos from scholarshipStudents into existing public winner records
  const syncedWinnerPhotoIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (loading || students.length === 0 || winners.length === 0) return;
    const toBackfill = winners
      .filter((w) => !w.photoBase64 && !syncedWinnerPhotoIdsRef.current.has(w.id))
      .map((w) => {
        const cleanRoll = (w.rollNo || '').trim().toUpperCase();
        if (!cleanRoll) return null;
        const match = students.find(
          (s) => s.rollNo && s.rollNo.trim().toUpperCase() === cleanRoll && s.photoBase64
        );
        if (!match?.photoBase64) return null;
        return { id: w.id, photoBase64: match.photoBase64 };
      })
      .filter((item): item is { id: string; photoBase64: string } => Boolean(item));

    if (toBackfill.length === 0) return;
    toBackfill.forEach((item) => syncedWinnerPhotoIdsRef.current.add(item.id));
    Promise.all(
      toBackfill.map((item) =>
        attachScholarshipWinnerPhoto(item.id, item.photoBase64).catch(() => null)
      )
    ).then(() => {
      setWinners((prev) =>
        prev.map((w) => {
          const hit = toBackfill.find((item) => item.id === w.id);
          return hit ? { ...w, photoBase64: hit.photoBase64 } : w;
        })
      );
    });
  }, [loading, students, winners]);

  const schoolFilterOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string; schoolName: string }>();
    schools.forEach((sch) => {
      const key = sch.uid || sch.schoolCode || sch.schoolName;
      if (!key) return;
      map.set(key, {
        key,
        schoolName: sch.schoolName,
        label: sch.schoolCode ? `${sch.schoolName} (${sch.schoolCode})` : sch.schoolName,
      });
    });
    students
      .filter((s) => s.type === 'institutional')
      .forEach((s) => {
        const key = s.schoolUid || s.schoolCode || s.schoolName || '';
        if (!key || map.has(key)) return;
        const name = s.schoolName || 'Unnamed Institution';
        map.set(key, {
          key,
          schoolName: name,
          label: s.schoolCode ? `${name} (${s.schoolCode})` : name,
        });
      });
    return Array.from(map.values()).sort((a, b) =>
      a.schoolName.localeCompare(b.schoolName)
    );
  }, [schools, students]);

  const filteredStudents = useMemo(
    () =>
      students.filter((s) => {
        if (stuTypeFilter !== 'all' && s.type !== stuTypeFilter) return false;
        if (stuSchoolFilter !== 'all') {
          const sKey = s.schoolUid || s.schoolCode || s.schoolName || '';
          if (s.type !== 'institutional' || sKey !== stuSchoolFilter) return false;
        }
        if (stuClassFilter !== 'all' && s.studentClass !== stuClassFilter) return false;
        if (stuStatusFilter !== 'all' && s.status !== stuStatusFilter) return false;
        return true;
      }),
    [students, stuTypeFilter, stuSchoolFilter, stuClassFilter, stuStatusFilter]
  );

  const summaryFilteredStudents = useMemo(
    () =>
      students.filter((s) => {
        if (sumSchoolFilter === '__individual__') {
          if (s.type !== 'individual') return false;
        } else if (sumSchoolFilter !== 'all') {
          const sKey = s.schoolUid || s.schoolCode || s.schoolName || '';
          if (s.type !== 'institutional' || sKey !== sumSchoolFilter) return false;
        }
        if (sumClassFilter !== 'all' && s.studentClass !== sumClassFilter) return false;
        if (sumStatusFilter !== 'all' && s.status !== sumStatusFilter) return false;
        return true;
      }),
    [students, sumSchoolFilter, sumClassFilter, sumStatusFilter]
  );

  const summarySchoolLabel =
    sumSchoolFilter === 'all'
      ? 'All Institutions'
      : sumSchoolFilter === '__individual__'
      ? 'Individual Applicants'
      : schoolFilterOptions.find((o) => o.key === sumSchoolFilter)?.label ||
        sumSchoolFilter;
  const summaryClassLabel =
    sumClassFilter === 'all' ? 'All Classes' : `Class ${sumClassFilter}`;
  const summaryStatusLabel =
    sumStatusFilter === 'all'
      ? 'All Status'
      : sumStatusFilter === 'approved'
      ? 'Approved'
      : sumStatusFilter === 'pending'
      ? 'Pending'
      : sumStatusFilter === 'draft'
      ? 'Draft'
      : 'Rejected';

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      await saveScholarshipSettings(settings);
      flash(
        'success',
        settings.applicationOpen
          ? 'শিক্ষাবৃত্তির আবেদন চালু (Open) করা হয়েছে।'
          : 'শিক্ষাবৃত্তির আবেদন বন্ধ (Closed) করা হয়েছে।'
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি।');
    } finally {
      setSavingSettings(false);
    }
  };

  // Roll & Center grouping for selected class (Approved students only)
  const approvedInRollClass = useMemo(
    () =>
      students.filter((s) => s.status === 'approved' && s.studentClass === rollClass),
    [students, rollClass]
  );

  const rollClassSchoolGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        schoolName: string;
        schoolCode: string;
        students: ScholarshipStudent[];
      }
    >();
    approvedInRollClass
      .filter((s) => s.type === 'institutional')
      .forEach((s) => {
        const key = s.schoolUid || s.schoolCode || s.schoolName || 'unknown';
        const existing = map.get(key);
        if (existing) {
          existing.students.push(s);
        } else {
          map.set(key, {
            key,
            schoolName: s.schoolName || 'Unnamed Institution',
            schoolCode: s.schoolCode || '',
            students: [s],
          });
        }
      });
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        students: [...g.students].sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)),
      }))
      .sort((a, b) => a.schoolName.localeCompare(b.schoolName));
  }, [approvedInRollClass]);

  const allApprovedIndividuals = useMemo(
    () =>
      students
        .filter((s) => s.status === 'approved' && s.type === 'individual')
        .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)),
    [students]
  );

  const individualClassGroups = useMemo(() => {
    const classesToShow =
      indClassFilter === 'all' ? SCHOLARSHIP_CLASSES : [indClassFilter];
    return classesToShow
      .map((cls) => ({
        studentClass: cls,
        students: allApprovedIndividuals.filter((s) => s.studentClass === cls),
      }))
      .filter((g) => g.students.length > 0);
  }, [allApprovedIndividuals, indClassFilter]);

  // Attendance Sheet options (approved students grouped by Exam Center & Class, sorted by roll serial)
  const attendanceCenterOptions = useMemo(() => {
    const centers = new Set<string>();
    students.forEach((s) => {
      if (s.status !== 'approved') return;
      const c = (s.examCenter || '').trim();
      if (c) centers.add(c);
    });
    return Array.from(centers).sort((a, b) => a.localeCompare(b));
  }, [students]);

  const attendanceStudentsByCenter = useMemo(() => {
    return students.filter((s) => {
      if (s.status !== 'approved') return false;
      const c = (s.examCenter || '').trim();
      if (attCenterFilter === 'all') return true;
      return c === attCenterFilter;
    });
  }, [students, attCenterFilter]);

  const attendanceCandidates = useMemo(() => {
    return attendanceStudentsByCenter
      .filter((s) => attClassFilter === 'all' || s.studentClass === attClassFilter)
      .sort(compareRollSerial);
  }, [attendanceStudentsByCenter, attClassFilter]);

  // Auto-match Scholarship Student by Roll in Winners form
  const matchedWinnerStudent = useMemo(() => {
    const clean = winRoll.trim().toUpperCase();
    if (!clean) return null;
    return (
      students.find((s) => s.rollNo && s.rollNo.trim().toUpperCase() === clean) || null
    );
  }, [students, winRoll]);

  const handleWinRollChange = (raw: string) => {
    const upper = raw.toUpperCase();
    setWinRoll(upper);
    const clean = upper.trim();
    if (!clean) return;
    const found = students.find(
      (s) => s.rollNo && s.rollNo.trim().toUpperCase() === clean
    );
    if (found) {
      setWinName(found.studentName);
      setWinClass(found.studentClass);
      setWinSchoolCode(found.schoolCode || '');
      setWinSchoolName(found.schoolName || found.institutionName || '');
    }
  };

  const resetWinnerForm = () => {
    setEditingWinnerId(null);
    setWinCertificateId('');
    setWinRoll('');
    setWinName('');
    setWinClass('Five');
    setWinYear(String(new Date().getFullYear()));
    setWinType(SCHOLARSHIP_TYPES[0]);
    setWinCustomType('');
    setWinSchoolCode('');
    setWinSchoolName('');
    setWinNote('');
  };

  const effectiveWinType =
    winType === '__custom__' ? winCustomType.trim() : winType.trim();

  const winnerSchoolOptions = useMemo(() => {
    const names = new Set<string>();
    let hasBlank = false;
    winners.forEach((w) => {
      const name = (w.schoolName || '').trim();
      if (name) names.add(name);
      else hasBlank = true;
    });
    return {
      list: Array.from(names).sort((a, b) => a.localeCompare(b)),
      hasBlank,
    };
  }, [winners]);

  const winnerTypeOptions = useMemo(() => {
    const types = new Set<string>();
    winners.forEach((w) => {
      const t = (w.scholarshipType || '').trim();
      if (t) types.add(t);
    });
    return Array.from(types).sort((a, b) => a.localeCompare(b));
  }, [winners]);

  const filteredWinners = useMemo(() => {
    return winners.filter((w) => {
      const sName = (w.schoolName || '').trim();
      if (winSchoolFilter === '__none__' && sName) return false;
      if (winSchoolFilter !== 'all' && winSchoolFilter !== '__none__' && sName !== winSchoolFilter) {
        return false;
      }
      if (winClassFilter !== 'all' && w.studentClass !== winClassFilter) return false;
      if (winTypeFilter !== 'all' && (w.scholarshipType || '').trim() !== winTypeFilter) {
        return false;
      }
      return true;
    });
  }, [winners, winSchoolFilter, winClassFilter, winTypeFilter]);

  const handleWinnerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveWinType) {
      flash('error', 'বৃত্তির ধরন নির্বাচন বা লিখুন।');
      return;
    }
    setSavingWinner(true);
    try {
      const saved = await saveScholarshipWinnerByAdmin(
        {
          certificateId: winCertificateId.trim().toUpperCase() || undefined,
          rollNo: winRoll,
          studentName: winName,
          studentClass: winClass,
          year: winYear,
          scholarshipType: effectiveWinType,
          schoolCode: winSchoolCode,
          schoolName: winSchoolName,
          photoBase64: matchedWinnerStudent?.photoBase64 || undefined,
          note: winNote,
        },
        editingWinnerId || undefined
      );
      resetWinnerForm();
      await loadAll();
      flash(
        'success',
        `বৃত্তিপ্রাপ্ত শিক্ষার্থীর তথ্য সংরক্ষিত হয়েছে। Certificate ID: ${saved.certificateId}`
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingWinner(false);
    }
  };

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
    const selectedSchoolLabel =
      stuSchoolFilter !== 'all'
        ? schoolFilterOptions.find((o) => o.key === stuSchoolFilter)?.label || ''
        : '';
    setPrintModal({
      students: approved,
      title: `Scholarship Admit Cards (${selectedSchoolLabel ? `${selectedSchoolLabel} · ` : ''}${stuClassFilter === 'all' ? 'All Classes' : `Class ${stuClassFilter}`})`,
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
              id: 'rolls',
              label: 'Rolls & Centers',
              icon: Hash,
            },
            {
              id: 'payments',
              label: `Payments (${payments.filter((p) => p.status === 'pending').length})`,
              icon: CreditCard,
            },
            { id: 'fees', label: 'Fees & Settings', icon: Coins },
            { id: 'winners', label: `Winners (${winners.length})`, icon: Award },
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

      {/* Prominent Application Window & Exam Date Bar (Always visible under sub-tabs) */}
      <div className="rounded-xl border border-[#E2E6EC] bg-[#FAF8F3] px-4 py-3.5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          {/* Left: Apply Open/Close + Start Date + End Date */}
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Scholarship Apply
              </label>
              <label className="inline-flex h-[34px] items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.applicationOpen}
                  disabled={savingSettings}
                  onChange={async (e) => {
                    const nextOpen = e.target.checked;
                    const nextSettings = { ...settings, applicationOpen: nextOpen };
                    setSettings(nextSettings);
                    setSavingSettings(true);
                    try {
                      await saveScholarshipSettings(nextSettings);
                      flash(
                        'success',
                        nextOpen
                          ? 'শিক্ষাবৃত্তির আবেদন চালু (OPEN) করা হয়েছে।'
                          : 'শিক্ষাবৃত্তির আবেদন বন্ধ (CLOSED) করা হয়েছে—এখন ব্যক্তিগত আবেদন বন্ধ থাকবে।'
                      );
                    } catch (err) {
                      setSettings(settings);
                      flash('error', err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি।');
                    } finally {
                      setSavingSettings(false);
                    }
                  }}
                  className="h-3.5 w-3.5 accent-[#0B192C]"
                />
                <span className={settings.applicationOpen ? 'text-emerald-700' : 'text-red-700'}>
                  {settings.applicationOpen ? 'OPEN (চালু)' : 'CLOSED (বন্ধ)'}
                </span>
              </label>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Start Date (শুরু)
              </label>
              <input
                type="date"
                value={settings.startDate}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className="h-[34px] rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                End Date (শেষ)
              </label>
              <input
                type="date"
                value={settings.endDate}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className="h-[34px] rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs"
              />
            </div>
          </div>

          {/* Right: Exam Date + Save button */}
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#A66E12]">
                Exam Date (পরীক্ষার তারিখ)
              </label>
              <input
                type="date"
                value={settings.examDate || ''}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, examDate: e.target.value }))
                }
                className="h-[34px] rounded-md border border-[#D99A26]/70 bg-white px-2.5 text-xs font-medium text-[#0B192C]"
              />
            </div>

            <button
              type="button"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-md bg-[#0B192C] px-4 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5 text-[#C59B27]" />
              {savingSettings ? 'Saving...' : 'Save Dates'}
            </button>
          </div>
        </div>
        <p className="mt-2 font-bn text-[11px] text-[#64748B]">
          আবেদন বন্ধ (Closed) থাকলে ব্যক্তিগত আবেদন বন্ধ থাকবে এবং প্রতিষ্ঠানগুলো Draft সেভ করতে পারবে। <strong>Exam Date</strong> সেভ করলে সকল শিক্ষার্থীর Admit Card-এ স্বয়ংক্রিয়ভাবে বসে যাবে।
        </p>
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
              <div className="border-b border-[#E2E6EC] px-5 py-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                    Institutional Scholarship Accounts ({schools.length})
                  </h2>
                  <p className="font-bn text-xs text-[#64748B]">
                    Approve করলে প্রতিষ্ঠানের সব ফিচার আনলক হবে। School Code (যেমন SSP-5432) যেকোনো সময় এডিট করতে পারবেন।
                  </p>
                </div>
                <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] p-1 self-start lg:self-auto">
                  <button
                    type="button"
                    onClick={() => setSchoolViewTab('accounts')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      schoolViewTab === 'accounts'
                        ? 'bg-[#0B192C] text-white'
                        : 'text-[#475569] hover:text-[#0B192C]'
                    }`}
                  >
                    Accounts ({schools.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchoolViewTab('emails')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      schoolViewTab === 'emails'
                        ? 'bg-[#0B192C] text-white'
                        : 'text-[#475569] hover:text-[#0B192C]'
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5 text-[#C59B27]" />
                    School Emails
                  </button>
                </div>
              </div>

              {schoolViewTab === 'accounts' && (
                schools.length === 0 ? (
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
                )
              )}

              {schoolViewTab === 'emails' && (
                <div className="overflow-x-auto">
                  <div className="border-b border-[#E2E6EC] bg-[#FAF8F3] px-5 py-3 font-bn text-xs text-[#64748B] space-y-1">
                    <p>
                      স্কুলের যোগাযোগের ইমেইল দেখুন বা আপডেট করুন। (পাসওয়ার্ড রিসেট ইমেইল পাঠাতে প্রতিষ্ঠানের আসল <strong className="text-[#0B192C]">Login Auth Email</strong> থাকা আবশ্যক।)
                    </p>
                    <p className="text-[11px] text-amber-800">
                      নোট: এই অ্যাপটি সার্ভারবিহীন (client-side) হওয়ায় Firebase Auth-এর নিরাপত্তার কারণে অ্যাডমিন প্যানেল থেকে অন্য অ্যাকাউন্টের আসল <strong>Login Auth Email</strong> সরাসরি পরিবর্তন করা সম্ভব নয়। এখানে সেভ করলে শুধু <strong>Contact Email</strong> আপডেট হবে এবং রিসেট লিংক আসল Login Auth Email-এ যাবে। (লগইন ইমেইল বদলাতে Firebase Admin SDK/Backend প্রয়োজন।)
                    </p>
                  </div>
                  {schools.length === 0 ? (
                    <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                      কোনো প্রতিষ্ঠান পাওয়া যায়নি।
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th className="px-4 py-3">Institution</th>
                          <th className="px-3 py-3">School Code</th>
                          <th className="px-3 py-3">Login Auth Email</th>
                          <th className="px-4 py-3">Contact Email (Editable)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6EC]">
                        {schools.map((sch) => {
                          const isSynthetic = isSyntheticSchoolEmail(sch.authEmail);
                          return (
                            <tr key={sch.uid}>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-[#0B192C]">{sch.schoolName}</p>
                                <p className="font-mono-num text-[11px] text-[#64748B]">{sch.phone}</p>
                              </td>
                              <td className="px-3 py-3 font-mono-num font-semibold text-[#A66E12]">
                                {sch.schoolCode}
                              </td>
                              <td className="px-3 py-3 text-[11px]">
                                <span className={isSynthetic ? 'text-amber-700' : 'text-[#0B192C]'}>
                                  {sch.authEmail}
                                </span>
                                {isSynthetic && (
                                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                                    No Real Auth Email
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-1.5 max-w-sm">
                                  <input
                                    type="email"
                                    value={emailDrafts[sch.uid] ?? sch.email ?? ''}
                                    onChange={(e) =>
                                      setEmailDrafts((prev) => ({
                                        ...prev,
                                        [sch.uid]: e.target.value,
                                      }))
                                    }
                                    placeholder="school@example.com"
                                    className="w-full rounded border border-[#CBD5E1] px-2.5 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    disabled={savingEmailUid === sch.uid}
                                    onClick={async () => {
                                      const next = (emailDrafts[sch.uid] ?? sch.email ?? '').trim();
                                      setSavingEmailUid(sch.uid);
                                      try {
                                        await updateSchoolEmailByAdmin(sch.uid, next);
                                        await loadAll();
                                        flash(
                                          'success',
                                          `${sch.schoolName}-এর Contact Email আপডেট হয়েছে: ${next}${
                                            isSynthetic
                                              ? ' (নোট: Firebase Auth Login ইমেইল বদলাতে Backend/Admin SDK প্রয়োজন।)'
                                              : ''
                                          }`
                                        );
                                      } catch (err) {
                                        flash('error', err instanceof Error ? err.message : 'ইমেইল সেভ করা যায়নি।');
                                      } finally {
                                        setSavingEmailUid(null);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded bg-[#0B192C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#132947] disabled:opacity-60 shrink-0"
                                  >
                                    <Save className="h-3 w-3 text-[#C59B27]" />
                                    Save
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== 2. STUDENTS & INDIVIDUAL APPLICANTS ==================== */}
          {subTab === 'students' && (
            <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
              <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                    Scholarship Candidates ({filteredStudents.length})
                  </h2>
                  <p className="font-bn text-xs text-[#64748B]">
                    রোল নম্বর দিয়ে Approve করুন। Approve হলে শিক্ষার্থী/প্রতিষ্ঠান অ্যাডমিট কার্ড ডাউনলোড করতে পারবে।
                  </p>
                </div>
                <div className="flex flex-col items-start xl:items-end gap-2 shrink-0">
                  {/* Summary List Download Bar: Institution -> Class -> Status -> Download */}
                  <div className="flex flex-wrap lg:flex-nowrap items-center justify-end gap-2 w-full rounded-lg border border-[#C59B27]/50 bg-[#FDFBF5] px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#92600A] shrink-0 pr-1">
                      <FileText className="h-3.5 w-3.5 text-[#A66E12]" />
                      Summary
                    </span>
                    <select
                      aria-label="Summary Institution"
                      value={sumSchoolFilter}
                      onChange={(e) => setSumSchoolFilter(e.target.value)}
                      className="max-w-[175px] rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0B192C]"
                    >
                      <option value="all">All Institutions</option>
                      <option value="__individual__">Individual Applicants</option>
                      {schoolFilterOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Summary Class"
                      value={sumClassFilter}
                      onChange={(e) =>
                        setSumClassFilter(e.target.value as 'all' | ScholarshipClass)
                      }
                      className="rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0B192C] shrink-0"
                    >
                      <option value="all">All Classes</option>
                      {SCHOLARSHIP_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          Class {c}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Summary Status"
                      value={sumStatusFilter}
                      onChange={(e) =>
                        setSumStatusFilter(
                          e.target.value as
                            | 'all'
                            | 'draft'
                            | 'pending'
                            | 'approved'
                            | 'rejected'
                        )
                      }
                      className="rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0B192C] shrink-0"
                    >
                      <option value="all">All Status</option>
                      <option value="draft">Draft (Saved)</option>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <button
                      type="button"
                      disabled={summaryFilteredStudents.length === 0}
                      onClick={() => setSummaryModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#132947] disabled:opacity-45 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Download className="h-3 w-3 text-[#C59B27]" />
                      Download List ({summaryFilteredStudents.length})
                    </button>
                  </div>

                  <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
                  <select
                    aria-label="Filter by Type"
                    value={stuTypeFilter}
                    onChange={(e) => {
                      const next = e.target.value as typeof stuTypeFilter;
                      setStuTypeFilter(next);
                      if (next === 'individual') {
                        setStuSchoolFilter('all');
                      }
                    }}
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs shrink-0"
                  >
                    <option value="all">All Types</option>
                    <option value="institutional">Institutional</option>
                    <option value="individual">Individual</option>
                  </select>
                  <select
                    aria-label="Filter by Institution"
                    value={stuSchoolFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStuSchoolFilter(val);
                      if (val !== 'all' && stuTypeFilter === 'individual') {
                        setStuTypeFilter('institutional');
                      }
                    }}
                    className="max-w-[175px] rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Institutions</option>
                    {schoolFilterOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Class"
                    value={stuClassFilter}
                    onChange={(e) => setStuClassFilter(e.target.value as typeof stuClassFilter)}
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs shrink-0"
                  >
                    <option value="all">All Classes</option>
                    {SCHOLARSHIP_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        Class {c}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by Status"
                    value={stuStatusFilter}
                    onChange={(e) => setStuStatusFilter(e.target.value as typeof stuStatusFilter)}
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs shrink-0"
                  >
                    <option value="all">All Status</option>
                    <option value="draft">Draft (Saved)</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleBulkPrint}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#132947] transition-colors"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
                    Print Admit Cards
                  </button>
                </div>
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
                              {s.schoolName
                                ? `${s.schoolName} (${s.schoolCode})`
                                : s.institutionName
                                ? s.institutionName
                                : 'Personal'}
                            </p>
                            {s.presentAddress && (
                              <p className="mt-0.5 flex items-start gap-1 text-[10px] font-bn text-[#334155]">
                                <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-[#A66E12]" />
                                <span>ঠিকানা: {s.presentAddress}</span>
                              </p>
                            )}
                            {s.paymentTxId && (
                              <p className="text-[10px] font-mono-num text-emerald-800">
                                {s.paymentMethod || 'Pay'}: ৳{s.feeAmount || 0} · {s.paymentTxId}
                              </p>
                            )}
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
                            {s.status === 'rejected' && s.rejectReason && (
                              <p className="mt-1 max-w-[160px] font-bn text-[10px] leading-snug text-red-700">
                                কারণ: {s.rejectReason}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  const roll = (rollDrafts[s.id] ?? s.rollNo).trim();
                                  await updateScholarshipStudentByAdmin(s.id, {
                                    rollNo: roll,
                                    status: 'approved',
                                    rejectReason: '',
                                  });
                                  await loadAll();
                                  flash(
                                    'success',
                                    roll
                                      ? `${s.studentName}-কে Roll ${roll} দিয়ে অ্যাপ্রুভ করা হয়েছে।`
                                      : `${s.studentName}-এর আবেদন অ্যাপ্রুভ করা হয়েছে (রোল পরে যুক্ত করা যাবে)।`
                                  );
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
                                onClick={() => {
                                  setRejectingStudent(s);
                                  setRejectReasonInput(s.rejectReason || '');
                                }}
                                className="rounded border border-amber-200 p-1 text-amber-800 hover:bg-amber-50"
                                title="Reject with reason"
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

          {/* ==================== 2B. ROLLS & EXAM CENTERS ==================== */}
          {subTab === 'rolls' && (
            <div className="space-y-5">
              {/* Attendance Sheet Download Bar (Center + Class, continuous roll-serial A4 sheet) */}
              <div className="rounded-xl border border-[#C59B27]/50 bg-[#FDFBF5] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#A66E12] shrink-0" />
                    <h3 className="font-display text-base font-semibold text-[#0B192C]">
                      Attendance Sheet Download
                    </h3>
                  </div>
                  <p className="font-bn text-[11px] text-[#475569] mt-0.5">
                    কেন্দ্র ও ক্লাস সিলেক্ট করলে ওই কেন্দ্রের সব Approved শিক্ষার্থীর রোলের সিরিয়াল অনুযায়ী A4 Attendance Sheet ডাউনলোড / প্রিন্ট হবে।
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label="Select Exam Center for Attendance Sheet"
                    value={attCenterFilter}
                    onChange={(e) => setAttCenterFilter(e.target.value)}
                    className="max-w-[210px] rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#0B192C]"
                  >
                    <option value="all">
                      All Centers ({attendanceCenterOptions.length})
                    </option>
                    {attendanceCenterOptions.map((center) => (
                      <option key={center} value={center}>
                        {center}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Select Class for Attendance Sheet"
                    value={attClassFilter}
                    onChange={(e) =>
                      setAttClassFilter(e.target.value as 'all' | ScholarshipClass)
                    }
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#0B192C]"
                  >
                    <option value="all">
                      All Classes ({attendanceStudentsByCenter.length})
                    </option>
                    {SCHOLARSHIP_CLASSES.map((c) => {
                      const cnt = attendanceStudentsByCenter.filter(
                        (s) => s.studentClass === c
                      ).length;
                      return (
                        <option key={c} value={c}>
                          Class {c} ({cnt})
                        </option>
                      );
                    })}
                  </select>

                  <button
                    type="button"
                    disabled={attendanceCandidates.length === 0}
                    onClick={() => {
                      if (attendanceCandidates.length === 0) {
                        flash('error', 'এই কেন্দ্র ও ক্লাসে কোনো Approved শিক্ষার্থী পাওয়া যায়নি।');
                        return;
                      }
                      setAttendanceModal({
                        students: attendanceCandidates,
                        centerLabel:
                          attCenterFilter === 'all' ? 'All Exam Centers' : attCenterFilter,
                        classLabel:
                          attClassFilter === 'all'
                            ? 'All Classes'
                            : `Class ${attClassFilter}`,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 text-[#C59B27]" />
                    Attendance Sheet ({attendanceCandidates.length})
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E6EC] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                      Roll Number &amp; Exam Center Allocation
                    </h2>
                    <p className="font-bn text-xs text-[#64748B] mt-0.5">
                      প্রথমে ক্লাস সিলেক্ট করুন। এরপর প্রতিটি স্কুলের জন্য <strong>শুরুর রোল</strong> ও <strong>পরীক্ষা কেন্দ্রের নাম</strong> দিয়ে সেভ করলেই ওই ক্লাসের সকল Approved শিক্ষার্থীর রোল অটোমেটিক বসে যাবে এবং শেষ রোল জানিয়ে দেওয়া হবে। ব্যক্তিগত শিক্ষার্থীদের রোল ও কেন্দ্র নিচে আলাদাভাবে হাতে সেভ করতে পারবেন।
                    </p>
                  </div>
                </div>

                {/* Class Selector Pills */}
                <div className="flex flex-wrap gap-2">
                  {SCHOLARSHIP_CLASSES.map((c) => {
                    const count = students.filter(
                      (s) => s.status === 'approved' && s.studentClass === c
                    ).length;
                    const active = rollClass === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setRollClass(c);
                          setLastRollSummary(null);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#0B192C] bg-[#0B192C] text-white'
                            : 'border-[#CBD5E1] bg-[#F8F9FB] text-[#334155] hover:bg-[#EDF2F7]'
                        }`}
                      >
                        Class {c}{' '}
                        <span
                          className={`ml-1 font-mono-num text-[10px] ${
                            active ? 'text-[#F3D98B]' : 'text-[#64748B]'
                          }`}
                        >
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {lastRollSummary && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 font-bn text-xs text-emerald-950">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>
                        <strong>{lastRollSummary.schoolName}</strong> (Class{' '}
                        {lastRollSummary.studentClass}):{' '}
                        <strong className="font-mono-num">{lastRollSummary.startRoll}</strong>{' '}
                        থেকে{' '}
                        <strong className="font-mono-num">{lastRollSummary.endRoll}</strong>{' '}
                        পর্যন্ত মোট <strong>{lastRollSummary.count}</strong> জন শিক্ষার্থীর রোল ও
                        কেন্দ্র (<strong>{lastRollSummary.center}</strong>) সেভ হয়েছে।{' '}
                        <span className="underline font-semibold">
                          শেষ রোল: {lastRollSummary.endRoll}
                        </span>{' '}
                        · পরবর্তী স্কুলের জন্য প্রস্তাবিত শুরুর রোল:{' '}
                        <strong className="font-mono-num">{lastRollSummary.nextRoll}</strong>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* School-wise Auto Roll Assignment */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="border-b border-[#E2E6EC] px-5 py-3.5 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0B192C] flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#C59B27]" />
                    Institutions in Class {rollClass} ({rollClassSchoolGroups.length})
                  </h3>
                  {lastRollSummary && (
                    <span className="text-[11px] font-bn text-[#475569]">
                      সর্বশেষ শেষ রোল:{' '}
                      <strong className="font-mono-num text-[#0B192C]">
                        {lastRollSummary.endRoll}
                      </strong>
                    </span>
                  )}
                </div>

                {rollClassSchoolGroups.length === 0 ? (
                  <div className="p-8 text-center font-bn text-sm text-[#64748B]">
                    Class {rollClass}-এ কোনো প্রতিষ্ঠানের Approved শিক্ষার্থী পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E6EC]">
                    {rollClassSchoolGroups.map((group) => {
                      const existingRolls = group.students
                        .map((s) => s.rollNo)
                        .filter(Boolean);
                      const existingCenter =
                        group.students.find((s) => s.examCenter)?.examCenter || '';
                      const startVal =
                        schoolStartRolls[group.key] ??
                        (lastRollSummary?.nextRoll || '');
                      const centerVal = schoolCenters[group.key] ?? existingCenter;
                      const tpl = parseRollTemplate(startVal);
                      const previewEnd =
                        tpl && group.students.length > 0
                          ? formatSequentialRoll(tpl, group.students.length - 1)
                          : null;
                      const isBusy = assigningSchoolKey === group.key;

                      return (
                        <div key={group.key} className="p-5 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-[#0B192C]">
                                {group.schoolName}{' '}
                                {group.schoolCode && (
                                  <span className="font-mono-num text-xs font-semibold text-[#8E6D15]">
                                    ({group.schoolCode})
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-[#64748B] font-bn mt-0.5">
                                Approved শিক্ষার্থী:{' '}
                                <strong className="font-mono-num text-[#0B192C]">
                                  {group.students.length}
                                </strong>{' '}
                                জন · রোল দেওয়া হয়েছে:{' '}
                                <strong className="font-mono-num text-emerald-700">
                                  {existingRolls.length}/{group.students.length}
                                </strong>
                                {existingRolls.length > 0 && (
                                  <>
                                    {' '}
                                    (বর্তমান রেঞ্জ:{' '}
                                    <span className="font-mono-num font-semibold text-[#0B192C]">
                                      {existingRolls[0]} –{' '}
                                      {existingRolls[existingRolls.length - 1]}
                                    </span>
                                    )
                                  </>
                                )}
                                {existingCenter && (
                                  <>
                                    {' '}
                                    · কেন্দ্র:{' '}
                                    <strong className="text-[#0B192C]">
                                      {existingCenter}
                                    </strong>
                                  </>
                                )}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setPrintModal({
                                  students: group.students,
                                  title: `${group.schoolName} — Class ${rollClass} Admit Cards`,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27] bg-[#FDF6E7] px-3 py-1.5 text-[11px] font-semibold text-[#0B192C] hover:bg-[#F9ECCB]"
                            >
                              <Printer className="h-3.5 w-3.5 text-[#A66E12]" />
                              Print School Admits
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                            <div className="sm:col-span-3">
                              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                Starting Roll (শুরুর রোল) *
                              </label>
                              <input
                                type="text"
                                value={startVal}
                                onChange={(e) =>
                                  setSchoolStartRolls((prev) => ({
                                    ...prev,
                                    [group.key]: e.target.value.toUpperCase(),
                                  }))
                                }
                                placeholder="e.g. 1001"
                                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-xs font-semibold uppercase"
                              />
                              {previewEnd && (
                                <p className="mt-1 font-bn text-[10px] text-[#475569]">
                                  শেষ রোল হবে:{' '}
                                  <strong className="font-mono-num text-[#0B192C]">
                                    {previewEnd}
                                  </strong>
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-6">
                              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                Exam Center Name (পরীক্ষা কেন্দ্রের নাম) *
                              </label>
                              <div className="relative">
                                <MapPin className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8E6D15]" />
                                <input
                                  type="text"
                                  value={centerVal}
                                  onChange={(e) =>
                                    setSchoolCenters((prev) => ({
                                      ...prev,
                                      [group.key]: e.target.value,
                                    }))
                                  }
                                  placeholder="e.g. Science Study Point Main Campus, Kurigram"
                                  className="w-full rounded-md border border-[#CBD5E1] pl-8 pr-3 py-2 text-xs"
                                />
                              </div>
                            </div>

                            <div className="sm:col-span-3">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  const parsed = parseRollTemplate(startVal);
                                  if (!parsed) {
                                    flash(
                                      'error',
                                      'সঠিক শুরুর রোল দিন (শেষে সংখ্যা থাকতে হবে, যেমন 1001 বা SSP101)।'
                                    );
                                    return;
                                  }
                                  if (!centerVal.trim()) {
                                    flash('error', 'পরীক্ষা কেন্দ্রের নাম লিখুন।');
                                    return;
                                  }
                                  setAssigningSchoolKey(group.key);
                                  try {
                                    const assignments = group.students.map((st, idx) => ({
                                      studentId: st.id,
                                      rollNo: formatSequentialRoll(parsed, idx),
                                      examCenter: centerVal.trim(),
                                    }));
                                    await batchAssignRollsAndCenterByAdmin(assignments);
                                    const startRoll = assignments[0].rollNo;
                                    const endRoll =
                                      assignments[assignments.length - 1].rollNo;
                                    const nextRoll = formatSequentialRoll(
                                      parsed,
                                      assignments.length
                                    );
                                    setLastRollSummary({
                                      schoolName: group.schoolName,
                                      studentClass: rollClass,
                                      startRoll,
                                      endRoll,
                                      nextRoll,
                                      count: assignments.length,
                                      center: centerVal.trim(),
                                    });
                                    await loadAll();
                                    flash(
                                      'success',
                                      `${group.schoolName}: ${startRoll} থেকে ${endRoll} পর্যন্ত ${assignments.length} জন শিক্ষার্থীর রোল ও কেন্দ্র সেভ হয়েছে। শেষ রোল: ${endRoll}`
                                    );
                                  } catch (err) {
                                    flash(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'রোল অ্যাসাইন করা যায়নি।'
                                    );
                                  } finally {
                                    setAssigningSchoolKey(null);
                                  }
                                }}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Save className="h-3.5 w-3.5 text-[#C59B27]" />
                                )}
                                {isBusy ? 'Saving...' : 'Assign & Save'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Individual Approved Students (Grouped Class-by-Class, Manual Roll & Center Entry) */}
              <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="border-b border-[#E2E6EC] px-5 py-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B192C] flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#C59B27]" />
                        Individual Approved Candidates ({allApprovedIndividuals.length})
                      </h3>
                      <p className="font-bn text-[11px] text-[#64748B]">
                        ব্যক্তিগত Approved শিক্ষার্থীরা ক্লাস অনুযায়ী আলাদাভাবে সাজানো আছে। অ্যাডমিন হাতে রোল নম্বর ও পরীক্ষা কেন্দ্রের নাম লিখে সেভ করবেন।
                      </p>
                    </div>
                  </div>

                  {/* Individual Class Filter Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIndClassFilter('all')}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        indClassFilter === 'all'
                          ? 'border-[#0B192C] bg-[#0B192C] text-white'
                          : 'border-[#CBD5E1] bg-[#F8F9FB] text-[#334155] hover:bg-[#EDF2F7]'
                      }`}
                    >
                      All Classes{' '}
                      <span
                        className={`ml-0.5 font-mono-num text-[10px] ${
                          indClassFilter === 'all' ? 'text-[#F3D98B]' : 'text-[#64748B]'
                        }`}
                      >
                        ({allApprovedIndividuals.length})
                      </span>
                    </button>
                    {SCHOLARSHIP_CLASSES.map((c) => {
                      const count = allApprovedIndividuals.filter(
                        (s) => s.studentClass === c
                      ).length;
                      const active = indClassFilter === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setIndClassFilter(c)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#0B192C] bg-[#0B192C] text-white'
                              : 'border-[#CBD5E1] bg-[#F8F9FB] text-[#334155] hover:bg-[#EDF2F7]'
                          }`}
                        >
                          Class {c}{' '}
                          <span
                            className={`ml-0.5 font-mono-num text-[10px] ${
                              active ? 'text-[#F3D98B]' : 'text-[#64748B]'
                            }`}
                          >
                            ({count})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {individualClassGroups.length === 0 ? (
                  <div className="p-8 text-center font-bn text-sm text-[#64748B]">
                    {indClassFilter === 'all'
                      ? 'কোনো ব্যক্তিগত Approved শিক্ষার্থী নেই।'
                      : `Class ${indClassFilter}-এ কোনো ব্যক্তিগত Approved শিক্ষার্থী নেই।`}
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E6EC]">
                    {individualClassGroups.map((group) => (
                      <div key={group.studentClass}>
                        <div className="bg-[#FAF8F3] border-b border-[#E2E6EC] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B192C]">
                            Class {group.studentClass}{' '}
                            <span className="ml-1 font-mono-num text-[#8E6D15]">
                              ({group.students.length})
                            </span>
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              setPrintModal({
                                students: group.students,
                                title: `Individual Candidates — Class ${group.studentClass} Admit Cards`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#C59B27] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#0B192C] hover:bg-[#FDF6E7]"
                          >
                            <Printer className="h-3 w-3 text-[#A66E12]" />
                            Print Class {group.studentClass} Admits
                          </button>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                              <tr>
                                <th className="px-4 py-2.5">Candidate</th>
                                <th className="px-3 py-2.5">Roll No</th>
                                <th className="px-3 py-2.5">Exam Center</th>
                                <th className="px-4 py-2.5 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2E6EC]">
                              {group.students.map((st) => {
                                const rVal = indRollDrafts[st.id] ?? st.rollNo ?? '';
                                const cVal =
                                  indCenterDrafts[st.id] ?? st.examCenter ?? '';
                                const saving = savingIndId === st.id;
                                return (
                                  <tr key={st.id}>
                                    <td className="px-4 py-3">
                                      <p className="font-semibold text-[#0B192C]">
                                        {st.studentName}
                                      </p>
                                      <p className="text-[10px] text-[#64748B]">
                                        {st.institutionName || 'Individual'} ·{' '}
                                        <span className="font-mono-num">{st.phone}</span>
                                      </p>
                                      {st.presentAddress && (
                                        <p className="mt-0.5 flex items-start gap-1 text-[10px] font-bn text-[#334155]">
                                          <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-[#A66E12]" />
                                          <span>{st.presentAddress}</span>
                                        </p>
                                      )}
                                    </td>
                                    <td className="px-3 py-3">
                                      <input
                                        type="text"
                                        value={rVal}
                                        onChange={(e) =>
                                          setIndRollDrafts((prev) => ({
                                            ...prev,
                                            [st.id]: e.target.value.toUpperCase(),
                                          }))
                                        }
                                        placeholder="Roll No"
                                        className="w-28 rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono-num text-xs font-semibold uppercase"
                                      />
                                    </td>
                                    <td className="px-3 py-3">
                                      <input
                                        type="text"
                                        value={cVal}
                                        onChange={(e) =>
                                          setIndCenterDrafts((prev) => ({
                                            ...prev,
                                            [st.id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Exam Center Name"
                                        className="w-full min-w-[200px] rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                                      />
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={saving}
                                          onClick={async () => {
                                            setSavingIndId(st.id);
                                            try {
                                              await updateScholarshipStudentByAdmin(
                                                st.id,
                                                {
                                                  rollNo: rVal.trim().toUpperCase(),
                                                  examCenter: cVal.trim(),
                                                }
                                              );
                                              await loadAll();
                                              flash(
                                                'success',
                                                `${st.studentName}-এর রোল ও কেন্দ্র সেভ হয়েছে।`
                                              );
                                            } catch (err) {
                                              flash(
                                                'error',
                                                err instanceof Error
                                                  ? err.message
                                                  : 'সেভ করা যায়নি।'
                                              );
                                            } finally {
                                              setSavingIndId(null);
                                            }
                                          }}
                                          className="inline-flex items-center gap-1 rounded bg-[#0B192C] px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60"
                                        >
                                          <Save className="h-3 w-3 text-[#C59B27]" />
                                          {saving ? '...' : 'Save'}
                                        </button>
                                        <button
                                          type="button"
                                          title="Print Admit Card"
                                          onClick={() =>
                                            setPrintModal({
                                              students: [st],
                                              title: `Admit Card — ${st.studentName} (${st.rollNo || 'PENDING'})`,
                                            })
                                          }
                                          className="rounded border border-[#C59B27] bg-[#FDF6E7] p-1.5 text-[#A66E12]"
                                        >
                                          <Printer className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== 4B. SCHOLARSHIP WINNERS / RESULTS ==================== */}
          {subTab === 'winners' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <form
                onSubmit={handleWinnerSubmit}
                className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-3.5"
              >
                <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
                  <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                    {editingWinnerId ? 'Edit Winner' : 'Add Scholarship Winner'}
                  </h2>
                  {editingWinnerId && (
                    <button
                      type="button"
                      onClick={resetWinnerForm}
                      className="text-xs text-[#64748B]"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Roll Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={winRoll}
                      onChange={(e) => handleWinRollChange(e.target.value)}
                      placeholder="e.g. 1001"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Exam Year / Session *
                    </label>
                    <input
                      type="text"
                      required
                      value={winYear}
                      onChange={(e) => setWinYear(e.target.value)}
                      placeholder="e.g. 2026"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                    />
                  </div>
                </div>

                {/* Auto-Lookup Match Banner + Automatic Certificate Button */}
                {matchedWinnerStudent && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-bn text-emerald-950">
                      <p className="font-bold">
                        ✓ পাওয়া গেছে: {matchedWinnerStudent.studentName}
                      </p>
                      <p className="text-emerald-800">
                        Class {matchedWinnerStudent.studentClass} ·{' '}
                        {matchedWinnerStudent.schoolName ||
                          matchedWinnerStudent.institutionName ||
                          'Individual'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCertPreview({
                          certificateId: winCertificateId.trim().toUpperCase() || undefined,
                          rollNo: winRoll.trim().toUpperCase(),
                          studentName: winName.trim() || matchedWinnerStudent.studentName,
                          classOrBatchLabel: `Class ${winClass}`,
                          institution:
                            winSchoolName.trim() ||
                            matchedWinnerStudent.schoolName ||
                            matchedWinnerStudent.institutionName ||
                            '',
                          scholarshipType: effectiveWinType || SCHOLARSHIP_TYPES[0],
                          year: winYear.trim() || String(new Date().getFullYear()),
                          note: winNote.trim() || undefined,
                          sourceLabel: 'Annual Scholarship Examination',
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
                    value={winName}
                    onChange={(e) => setWinName(e.target.value)}
                    placeholder="Auto-filled from Roll or enter manually"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Class *
                    </label>
                    <select
                      value={winClass}
                      onChange={(e) => setWinClass(e.target.value as ScholarshipClass)}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                    >
                      {SCHOLARSHIP_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          Class {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Scholarship Type *
                    </label>
                    <select
                      value={winType}
                      onChange={(e) => setWinType(e.target.value)}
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
                </div>

                {winType === '__custom__' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Custom Scholarship Type *
                    </label>
                    <input
                      type="text"
                      required
                      value={winCustomType}
                      onChange={(e) => setWinCustomType(e.target.value)}
                      placeholder="e.g. Special Merit Award"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      School Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={winSchoolCode}
                      onChange={(e) => setWinSchoolCode(e.target.value.toUpperCase())}
                      placeholder="e.g. SSP-5432"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-xs uppercase"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      School Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={winSchoolName}
                      onChange={(e) => setWinSchoolName(e.target.value)}
                      placeholder="e.g. ABC Govt. College"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Certificate Note / Stipend Info (Optional)
                  </label>
                  <input
                    type="text"
                    value={winNote}
                    onChange={(e) => setWinNote(e.target.value)}
                    placeholder="e.g. 1st Position · Medal & Stipend"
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
                          winners
                            .map((w) => (w.certificateId || '').trim().toUpperCase())
                            .filter(Boolean)
                        );
                        setWinCertificateId(generateScholarshipCertificateId(existingIds));
                      }}
                      className="text-[11px] font-semibold text-[#A66E12] hover:underline"
                    >
                      Generate ID
                    </button>
                  </div>
                  <input
                    type="text"
                    value={winCertificateId}
                    onChange={(e) => setWinCertificateId(e.target.value.toUpperCase())}
                    placeholder="খালি রাখলে আপলোডের সময় অটো তৈরি হবে (যেমন: SCSSP-2456742)"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-xs uppercase"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={savingWinner}
                    className="flex-1 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {savingWinner
                      ? 'Saving...'
                      : editingWinnerId
                      ? 'Update Winner'
                      : 'Save Winner'}
                  </button>
                  {winRoll.trim() && winName.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        setCertPreview({
                          certificateId: winCertificateId.trim().toUpperCase() || undefined,
                          rollNo: winRoll.trim().toUpperCase(),
                          studentName: winName.trim(),
                          classOrBatchLabel: `Class ${winClass}`,
                          institution: winSchoolName.trim() || undefined,
                          scholarshipType: effectiveWinType || SCHOLARSHIP_TYPES[0],
                          year: winYear.trim() || String(new Date().getFullYear()),
                          note: winNote.trim() || undefined,
                          sourceLabel: 'Annual Scholarship Examination',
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
                <div className="border-b border-[#E2E6EC] px-5 py-4 space-y-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                      Published Scholarship Winners ({filteredWinners.length}
                      {filteredWinners.length !== winners.length ? ` / ${winners.length}` : ''})
                    </h2>
                    <p className="font-bn text-xs text-[#64748B]">
                      এখানে যুক্ত রোল নম্বরগুলো Check Scholarship Result ও প্রতিষ্ঠানের Scholarship ট্যাবে স্বয়ংক্রিয়ভাবে দেখাবে এবং এক ক্লিকে ইউনিফাইড সার্টিফিকেট প্রিন্ট করা যাবে।
                    </p>
                  </div>

                  {/* Institution / Class / Scholarship Type Filter & Bulk Print Certificates */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <select
                      aria-label="Filter winners by institution"
                      value={winSchoolFilter}
                      onChange={(e) => setWinSchoolFilter(e.target.value)}
                      className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B192C] max-w-[190px]"
                    >
                      <option value="all">All Institutions</option>
                      {winnerSchoolOptions.list.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      {winnerSchoolOptions.hasBlank && (
                        <option value="__none__">No Institution</option>
                      )}
                    </select>

                    <select
                      aria-label="Filter winners by class"
                      value={winClassFilter}
                      onChange={(e) =>
                        setWinClassFilter(e.target.value as 'all' | ScholarshipClass)
                      }
                      className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B192C]"
                    >
                      <option value="all">All Classes</option>
                      {SCHOLARSHIP_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          Class {c}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter winners by scholarship type"
                      value={winTypeFilter}
                      onChange={(e) => setWinTypeFilter(e.target.value)}
                      className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B192C] max-w-[210px]"
                    >
                      <option value="all">All Types</option>
                      {winnerTypeOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={filteredWinners.length === 0}
                      onClick={() => {
                        const parts = [
                          winSchoolFilter === 'all'
                            ? 'All Institutions'
                            : winSchoolFilter === '__none__'
                            ? 'No Institution'
                            : winSchoolFilter,
                          winClassFilter === 'all' ? 'All Classes' : `Class ${winClassFilter}`,
                          winTypeFilter === 'all' ? 'All Types' : winTypeFilter,
                        ];
                        setBulkCertPreview({
                          title: `Bulk Certificates — ${parts.join(' · ')}`,
                          items: filteredWinners.map((w) => ({
                            certificateId: w.certificateId || undefined,
                            rollNo: w.rollNo,
                            studentName: w.studentName,
                            classOrBatchLabel: `Class ${w.studentClass}`,
                            institution: w.schoolName || undefined,
                            scholarshipType: w.scholarshipType,
                            year: w.year,
                            issueDate: w.issuedAt || undefined,
                            note: w.note || undefined,
                            sourceLabel: 'Annual Scholarship Examination',
                          })),
                        });
                      }}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
                      Print All ({filteredWinners.length})
                    </button>
                  </div>
                </div>
                {winners.length === 0 ? (
                  <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                    এখনো কোনো বৃত্তিপ্রাপ্ত শিক্ষার্থীর তথ্য যোগ করা হয়নি।
                  </div>
                ) : filteredWinners.length === 0 ? (
                  <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                    নির্বাচিত ফিল্টার অনুযায়ী কোনো বৃত্তিপ্রাপ্ত শিক্ষার্থী পাওয়া যায়নি।
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E6EC] bg-[#F8F9FB] text-[10px] uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th className="px-4 py-3">Roll</th>
                          <th className="px-3 py-3">Certificate ID</th>
                          <th className="px-3 py-3">Student</th>
                          <th className="px-3 py-3">Class / Year</th>
                          <th className="px-3 py-3">Scholarship Type</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E6EC]">
                        {filteredWinners.map((w) => (
                          <tr key={w.id}>
                            <td className="px-4 py-3 font-mono-num font-bold text-[#0B192C]">
                              {w.rollNo}
                            </td>
                            <td className="px-3 py-3 font-mono-num text-[11px] font-semibold text-[#8E6D15] whitespace-nowrap">
                              {w.certificateId || '—'}
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-semibold text-[#0B192C]">{w.studentName}</p>
                              {(w.schoolName || w.schoolCode) && (
                                <p className="text-[10px] text-[#64748B]">
                                  {w.schoolName} {w.schoolCode ? `(${w.schoolCode})` : ''}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              Class {w.studentClass} ·{' '}
                              <span className="font-mono-num">{w.year}</span>
                            </td>
                            <td className="px-3 py-3">
                              <span className="inline-block rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                {w.scholarshipType}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  title="Generate Scholarship Certificate"
                                  onClick={() =>
                                    setCertPreview({
                                      certificateId: w.certificateId || undefined,
                                      rollNo: w.rollNo,
                                      studentName: w.studentName,
                                      classOrBatchLabel: `Class ${w.studentClass}`,
                                      institution: w.schoolName || undefined,
                                      scholarshipType: w.scholarshipType,
                                      year: w.year,
                                      issueDate: w.issuedAt || undefined,
                                      note: w.note || undefined,
                                      sourceLabel: 'Annual Scholarship Examination',
                                    })
                                  }
                                  className="rounded border border-[#C59B27] bg-[#FDF6E7] p-1 text-[#A66E12] hover:bg-[#F9ECCB]"
                                >
                                  <Award className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Edit winner / Certificate ID"
                                  onClick={() => {
                                    setEditingWinnerId(w.id);
                                    setWinCertificateId(w.certificateId || '');
                                    setWinRoll(w.rollNo);
                                    setWinName(w.studentName);
                                    setWinClass(w.studentClass);
                                    setWinYear(w.year);
                                    if (
                                      (SCHOLARSHIP_TYPES as readonly string[]).includes(
                                        w.scholarshipType
                                      )
                                    ) {
                                      setWinType(w.scholarshipType);
                                      setWinCustomType('');
                                    } else {
                                      setWinType('__custom__');
                                      setWinCustomType(w.scholarshipType);
                                    }
                                    setWinSchoolCode(w.schoolCode || '');
                                    setWinSchoolName(w.schoolName || '');
                                    setWinNote(w.note || '');
                                  }}
                                  className="rounded border border-[#CBD5E1] p-1"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteScholarshipWinnerByAdmin(w.id);
                                    await loadAll();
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
                        <li
                          key={n.id}
                          className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAF8F3] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedNoticeView(n)}
                            className="min-w-0 flex-1 text-left space-y-1 group"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                              {n.pinned && <Pin className="h-3 w-3 fill-[#C59B27] text-[#A66E12]" />}
                              <span className="font-mono-num">{n.date}</span>
                              {hasAttachment && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] border border-[#C59B27]/50 px-1.5 py-0.5 text-[10px] font-semibold text-[#A66E12]">
                                  <FileText className="h-2.5 w-2.5" />
                                  Attachment
                                </span>
                              )}
                            </div>
                            <p className="font-bn text-sm font-semibold text-[#0B192C] group-hover:text-[#A66E12] transition-colors">
                              {n.title}
                            </p>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              title="Edit Notice"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingNoticeId(n.id);
                                setNoticeTitle(n.title);
                                setNoticeBody(n.contentBn);
                                setNoticePinned(Boolean(n.pinned));
                                setNoticeFileData(n.fileData || '');
                                setNoticeFileName(n.fileName || '');
                                setNoticeFileType(n.fileType || '');
                                setNoticeFileUrl(n.fileUrl || '');
                              }}
                              className="rounded border border-[#CBD5E1] bg-white p-1.5 hover:bg-[#F1F5F9]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete Notice"
                              onClick={async (e) => {
                                e.stopPropagation();
                                await deleteScholarshipNoticeByAdmin(n.id);
                                if (selectedNoticeView?.id === n.id) {
                                  setSelectedNoticeView(null);
                                }
                                await loadAll();
                                flash('success', 'নোটিশ ডিলিট করা হয়েছে।');
                              }}
                              className="rounded border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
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

      {rejectingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !rejectingBusy) setRejectingStudent(null);
          }}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2E6EC] pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0B192C]">
                  Reject Application
                </h3>
                <p className="font-bn text-xs text-[#64748B]">
                  {rejectingStudent.studentName} (Class {rejectingStudent.studentClass})
                </p>
              </div>
              <button
                type="button"
                disabled={rejectingBusy}
                onClick={() => setRejectingStudent(null)}
                className="rounded p-1 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block font-bn text-xs font-semibold text-[#0B192C]">
                রিজেক্টের কারণ লিখুন *
              </label>
              <textarea
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                placeholder="যেমন: TxID সঠিক নয় / ছবি অস্পষ্ট / ক্লাস প্রমাণের নথি সঠিক নয়..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={rejectingBusy}
                onClick={() => setRejectingStudent(null)}
                className="rounded-md border border-[#CBD5E1] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={rejectingBusy || !rejectReasonInput.trim()}
                onClick={async () => {
                  setRejectingBusy(true);
                  try {
                    await updateScholarshipStudentByAdmin(rejectingStudent.id, {
                      status: 'rejected',
                      rejectReason: rejectReasonInput.trim(),
                    });
                    setRejectingStudent(null);
                    setRejectReasonInput('');
                    await loadAll();
                    flash('success', `${rejectingStudent.studentName}-এর আবেদন কারণসহ Reject করা হয়েছে।`);
                  } finally {
                    setRejectingBusy(false);
                  }
                }}
                className="rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {rejectingBusy ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {printModal && (
        <PrintableScholarshipAdmitCards
          students={printModal.students}
          title={printModal.title}
          signatureUrl={controllerSignatureUrl}
          examDate={settings.examDate}
          onClose={() => setPrintModal(null)}
        />
      )}

      {attendanceModal && (
        <PrintableScholarshipAttendanceSheet
          students={attendanceModal.students}
          centerLabel={attendanceModal.centerLabel}
          classLabel={attendanceModal.classLabel}
          examDate={settings.examDate}
          signatureUrl={controllerSignatureUrl}
          onClose={() => setAttendanceModal(null)}
        />
      )}

      {summaryModalOpen && (
        <PrintableScholarshipSummarySheet
          students={summaryFilteredStudents}
          institutionLabel={summarySchoolLabel}
          classLabel={summaryClassLabel}
          statusLabel={summaryStatusLabel}
          examDate={settings.examDate}
          signatureUrl={controllerSignatureUrl}
          onClose={() => setSummaryModalOpen(false)}
        />
      )}

      {certPreview && (
        <PrintableScholarshipCertificate
          data={certPreview}
          signatureUrl=""
          coordinatorSignatureUrl={coordinatorSignatureUrl}
          directorSignatureUrl={directorSignatureUrl}
          onClose={() => setCertPreview(null)}
        />
      )}

      {bulkCertPreview && (
        <PrintableBulkScholarshipCertificates
          items={bulkCertPreview.items}
          title={bulkCertPreview.title}
          coordinatorSignatureUrl={coordinatorSignatureUrl}
          directorSignatureUrl={directorSignatureUrl}
          onClose={() => setBulkCertPreview(null)}
        />
      )}

      {selectedNoticeView && (
        <OfficialNoticeModal
          heading={selectedNoticeView.title}
          date={selectedNoticeView.date}
          body={selectedNoticeView.contentBn}
          pinned={selectedNoticeView.pinned}
          officialSignatureUrl={officialSignatureUrl}
          attachment={
            selectedNoticeView.fileData || selectedNoticeView.fileUrl ? (
              <button
                type="button"
                onClick={() => downloadScholarshipNoticeAttachment(selectedNoticeView)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27]/60 bg-[#FDF6E7] px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
              >
                <Download className="h-3.5 w-3.5 text-[#A66E12]" />
                {selectedNoticeView.fileName || 'Download / Open Attachment'}
              </button>
            ) : undefined
          }
          onClose={() => setSelectedNoticeView(null)}
        />
      )}
    </div>
  );
}
