import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Pin,
  Printer,
  RefreshCw,
  Search,
  Send,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { PAYMENT_CHANNELS } from '../data/examDefaults';
import {
  PaymentMethod,
  SCHOLARSHIP_CLASSES,
  ScholarshipClass,
  ScholarshipFeeConfig,
  ScholarshipNotice,
  ScholarshipPayment,
  ScholarshipSchool,
  ScholarshipSettings,
  ScholarshipStudent,
  ScholarshipWinner,
  SITE_INFO,
} from '../data/siteData';
import { auth } from '../lib/firebase';
import {
  compressImageToMax60KB,
  fetchSiteConfigFromFirestore,
} from '../lib/firebaseService';
import {
  DEFAULT_SCHOLARSHIP_FEES,
  downloadScholarshipNoticeAttachment,
  fetchScholarshipFeeConfig,
  fetchScholarshipNotices,
  fetchScholarshipSettings,
  fetchScholarshipWinners,
  fetchSchoolPayments,
  fetchSchoolProfile,
  fetchSchoolStudents,
  getAllowedClassesForRange,
  loginInstitutionAccount,
  lookupIndividualApplications,
  lookupScholarshipResultByRoll,
  registerInstitutionAccount,
  resubmitScholarshipPayment,
  resubmitIndividualScholarshipApplication,
  submitDraftStudentsForRegistration,
  submitIndividualScholarshipApplication,
  submitInstitutionalStudent,
  submitScholarshipPayment,
  sendSchoolPasswordResetLink,
  updateInstitutionalStudent,
} from '../lib/scholarshipService';
import { DobPicker } from './DobPicker';
import PhotoCropper50KB from './PhotoCropper50KB';
import { PrintableScholarshipAdmitCards } from './ScholarshipAdmitCard';
import {
  OfficialNoticeDocument,
  PrintableOfficialNotice,
} from './OfficialNoticeDocument';
import { PrintableScholarshipRecipientsSheet } from './ScholarshipRecipientsSheet';

export function ScholarshipPage() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [school, setSchool] = useState<ScholarshipSchool | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string>('');
  const [officialSignatureUrl, setOfficialSignatureUrl] = useState<string>('');
  const [feeConfig, setFeeConfig] = useState<ScholarshipFeeConfig>({
    fees: DEFAULT_SCHOLARSHIP_FEES,
  });
  const [notices, setNotices] = useState<ScholarshipNotice[]>([]);
  const [settings, setSettings] = useState<ScholarshipSettings>({
    applicationOpen: true,
    startDate: '',
    endDate: '',
    examDate: '',
  });
  const [winners, setWinners] = useState<ScholarshipWinner[]>([]);

  // Logged-out view mode
  const [viewMode, setViewMode] = useState<
    'login' | 'signup' | 'result' | 'individual' | 'lookup' | 'forgot'
  >('login');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [createdSchoolCode, setCreatedSchoolCode] = useState<string | null>(null);

  // Forgot Password direct email reset link state
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSentTo, setForgotSentTo] = useState<string | null>(null);

  // Check Scholarship Result state
  const [resultRoll, setResultRoll] = useState('');
  const [resultBusy, setResultBusy] = useState(false);
  const [resultChecked, setResultChecked] = useState(false);
  const [resultWinner, setResultWinner] = useState<ScholarshipWinner | null>(null);

  // Login form
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Institution signup form
  const [schoolName, setSchoolName] = useState('');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [classFrom, setClassFrom] = useState<ScholarshipClass>('One');
  const [classTo, setClassTo] = useState<ScholarshipClass>('Ten');
  const [signupPass, setSignupPass] = useState('');

  // Individual application form (2-step: info -> payment)
  const [indStep, setIndStep] = useState<'info' | 'payment'>('info');
  const [indClass, setIndClass] = useState<ScholarshipClass>('Five');
  const [indName, setIndName] = useState('');
  const [indInstitution, setIndInstitution] = useState('');
  const [indPresentAddress, setIndPresentAddress] = useState('');
  const [indFather, setIndFather] = useState('');
  const [indMother, setIndMother] = useState('');
  const [indDob, setIndDob] = useState('');
  const [indPhone, setIndPhone] = useState('');
  const [indPhoto, setIndPhoto] = useState('');
  const [indProof, setIndProof] = useState('');
  const [indPayMethod, setIndPayMethod] = useState<PaymentMethod>('bKash');
  const [indPaySender, setIndPaySender] = useState('');
  const [indPayTxId, setIndPayTxId] = useState('');
  const [indProofBusy, setIndProofBusy] = useState(false);
  const [indBusy, setIndBusy] = useState(false);
  const [indSuccess, setIndSuccess] = useState<ScholarshipStudent | null>(null);
  const [indError, setIndError] = useState<string | null>(null);
  const [indEditingId, setIndEditingId] = useState<string | null>(null);

  // Individual Admit Card Lookup
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResults, setLookupResults] = useState<ScholarshipStudent[] | null>(null);

  // Institution Dashboard state
  const [dashTab, setDashTab] = useState<
    'students' | 'payment' | 'scholarship' | 'notices'
  >('students');
  const [students, setStudents] = useState<ScholarshipStudent[]>([]);
  const [payments, setPayments] = useState<ScholarshipPayment[]>([]);
  const [loadingDash, setLoadingDash] = useState(false);
  const [winnerYearFilter, setWinnerYearFilter] = useState('all');
  const [winnerClassFilter, setWinnerClassFilter] = useState('all');
  const [winnerTypeFilter, setWinnerTypeFilter] = useState('all');
  const [printingWinnersSheet, setPrintingWinnersSheet] = useState<{
    winners: ScholarshipWinner[];
    yearLabel: string;
    classLabel: string;
    typeLabel: string;
  } | null>(null);
  const [selectedSchoolNoticeId, setSelectedSchoolNoticeId] = useState<string | null>(null);
  const [printingNotice, setPrintingNotice] = useState<ScholarshipNotice | null>(null);
  const [winnerDetail, setWinnerDetail] = useState<ScholarshipWinner | null>(null);
  const [sendingDrafts, setSendingDrafts] = useState(false);

  // Institutional class-first student add / edit wizard
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [selectedAddClass, setSelectedAddClass] = useState<ScholarshipClass>('Five');
  const [addStep, setAddStep] = useState<'class' | 'form'>('class');
  const [stuName, setStuName] = useState('');
  const [stuFather, setStuFather] = useState('');
  const [stuMother, setStuMother] = useState('');
  const [stuDob, setStuDob] = useState('');
  const [stuPhone, setStuPhone] = useState('');
  const [stuPhoto, setStuPhoto] = useState('');
  const [stuBusy, setStuBusy] = useState(false);
  const [stuMsg, setStuMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );
  const [filterListClass, setFilterListClass] = useState<'all' | ScholarshipClass>('all');

  // Payment form state
  const [payMethod, setPayMethod] = useState<PaymentMethod>('bKash');
  const [paySender, setPaySender] = useState('');
  const [payTxId, setPayTxId] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [payMsg, setPayMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );
  const [resubmitPayId, setResubmitPayId] = useState<string | null>(null);

  // Admit card print modal
  const [printModal, setPrintModal] = useState<{
    students: ScholarshipStudent[];
    title: string;
  } | null>(null);

  const loadSharedMeta = useCallback(async () => {
    const [cfg, nList, siteCfg, setCfg, winList] = await Promise.all([
      fetchScholarshipFeeConfig(),
      fetchScholarshipNotices(),
      fetchSiteConfigFromFirestore(),
      fetchScholarshipSettings(),
      fetchScholarshipWinners(),
    ]);
    setFeeConfig(cfg);
    setNotices(nList);
    setSignatureUrl(siteCfg.controllerSignatureBase64 || '');
    setOfficialSignatureUrl(siteCfg.adminSignatureBase64 || '');
    setSettings(setCfg);
    setWinners(winList);
  }, []);

  const loadSchoolDashboard = useCallback(async (uid: string) => {
    setLoadingDash(true);
    try {
      const [stuList, payList, sch] = await Promise.all([
        fetchSchoolStudents(uid),
        fetchSchoolPayments(uid),
        fetchSchoolProfile(uid),
      ]);
      setStudents(stuList);
      setPayments(payList);
      if (sch) setSchool(sch);
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    loadSharedMeta();
  }, [loadSharedMeta]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setSchool(null);
        setAuthReady(true);
        return;
      }
      const sch = await fetchSchoolProfile(u.uid);
      if (!sch) {
        setUser(null);
        setSchool(null);
        setAuthReady(true);
        return;
      }
      setUser(u);
      setSchool(sch);
      setPaySender((prev) => prev || sch.phone);
      const allowed = getAllowedClassesForRange(sch.classFrom, sch.classTo);
      setSelectedAddClass(allowed[0]);
      setAuthReady(true);
      if (sch.status === 'approved') {
        loadSchoolDashboard(u.uid);
      }
    });
    return () => unsub();
  }, [loadSchoolDashboard]);

  const allowedClasses = useMemo(
    () =>
      school
        ? getAllowedClassesForRange(school.classFrom, school.classTo)
        : [...SCHOLARSHIP_CLASSES],
    [school]
  );

  const filteredStudents = useMemo(
    () =>
      filterListClass === 'all'
        ? students
        : students.filter((s) => s.studentClass === filterListClass),
    [students, filterListClass]
  );

  const classFeeSummary = useMemo(() => {
    const map: Record<string, { count: number; feePerStudent: number; subtotal: number }> =
      {};
    let total = 0;
    students.forEach((s) => {
      const fee = feeConfig.fees[s.studentClass]?.institutionalFee || 0;
      if (!map[s.studentClass]) {
        map[s.studentClass] = { count: 0, feePerStudent: fee, subtotal: 0 };
      }
      map[s.studentClass].count += 1;
      map[s.studentClass].subtotal += fee;
      total += fee;
    });
    return { map, total };
  }, [students, feeConfig]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await loginInstitutionAccount({ identifier: loginId, password: loginPass });
      setUser(res.user);
      setSchool(res.school);
      setPaySender(res.school.phone);
      const allowed = getAllowedClassesForRange(res.school.classFrom, res.school.classTo);
      setSelectedAddClass(allowed[0]);
      if (res.school.status === 'approved') {
        await loadSchoolDashboard(res.user.uid);
      }
      setLoginPass('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'লগইন করা যায়নি।');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await registerInstitutionAccount({
        schoolName,
        address: schoolAddress,
        phone: schoolPhone,
        email: schoolEmail || undefined,
        classFrom,
        classTo,
        password: signupPass,
      });
      setCreatedSchoolCode(res.school.schoolCode);
      setUser(res.user);
      setSchool(res.school);
      setSignupPass('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'অ্যাকাউন্ট তৈরি করা যায়নি।');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleProofFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIndError(null);
    setIndProofBusy(true);
    try {
      const res = await compressImageToMax60KB(file);
      setIndProof(res.dataUrl);
    } catch (err) {
      setIndError(err instanceof Error ? err.message : 'নথির ছবি আপলোড করা যায়নি।');
    } finally {
      setIndProofBusy(false);
    }
  };

  const handleCheckResult = async (e: FormEvent) => {
    e.preventDefault();
    setResultBusy(true);
    setResultChecked(false);
    setResultWinner(null);
    try {
      const winner = await lookupScholarshipResultByRoll(resultRoll);
      setResultWinner(winner);
      setResultChecked(true);
    } finally {
      setResultBusy(false);
    }
  };

  const handleIndividualContinue = () => {
    setIndError(null);
    if (
      !indName.trim() ||
      !indInstitution.trim() ||
      !indPresentAddress.trim() ||
      !indFather.trim() ||
      !indMother.trim() ||
      !indDob ||
      !indPhone.trim()
    ) {
      setIndError('অনুগ্রহ করে অধ্যায়নরত প্রতিষ্ঠানের নাম ও বর্তমান ঠিকানাসহ সকল প্রয়োজনীয় তথ্য পূরণ করুন।');
      return;
    }
    if (!indPhoto) {
      setIndError('প্রার্থীর ছবি ক্রপ ও লক (Max 50 KB) করুন।');
      return;
    }
    if (!indProof) {
      setIndError('ক্লাস প্রমাণের জন্য যেকোনো নথির ছবি আপলোড করুন।');
      return;
    }
    setIndPaySender((prev) => prev || indPhone);
    setIndStep('payment');
  };

  const handleIndividualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIndError(null);
    if (!indPaySender.trim() || indPaySender.trim().length < 8) {
      setIndError('সঠিক Sender Phone নম্বর দিন।');
      return;
    }
    if (!indPayTxId.trim() || indPayTxId.trim().length < 4) {
      setIndError('সঠিক Transaction ID (TxID) লিখুন।');
      return;
    }
    setIndBusy(true);
    try {
      const feeAmount = feeConfig.fees[indClass]?.individualFee || 0;
      const saved = indEditingId
        ? await resubmitIndividualScholarshipApplication(indEditingId, {
            studentClass: indClass,
            studentName: indName,
            institutionName: indInstitution,
            presentAddress: indPresentAddress,
            fatherName: indFather,
            motherName: indMother,
            dateOfBirth: indDob,
            phone: indPhone,
            photoBase64: indPhoto,
            proofDocBase64: indProof,
            paymentMethod: indPayMethod,
            paymentSenderPhone: indPaySender,
            paymentTxId: indPayTxId,
            feeAmount,
          })
        : await submitIndividualScholarshipApplication({
            studentClass: indClass,
            studentName: indName,
            institutionName: indInstitution,
            presentAddress: indPresentAddress,
            fatherName: indFather,
            motherName: indMother,
            dateOfBirth: indDob,
            phone: indPhone,
            photoBase64: indPhoto,
            proofDocBase64: indProof,
            paymentMethod: indPayMethod,
            paymentSenderPhone: indPaySender,
            paymentTxId: indPayTxId,
            feeAmount,
          });
      setIndSuccess(saved);
      setIndEditingId(null);
      setIndStep('info');
      setIndName('');
      setIndInstitution('');
      setIndPresentAddress('');
      setIndFather('');
      setIndMother('');
      setIndDob('');
      setIndPhone('');
      setIndPhoto('');
      setIndProof('');
      setIndPaySender('');
      setIndPayTxId('');
    } catch (err) {
      setIndError(err instanceof Error ? err.message : 'আবেদন জমা দেওয়া যায়নি।');
    } finally {
      setIndBusy(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupBusy(true);
    try {
      const found = await lookupIndividualApplications(lookupQuery);
      setLookupResults(found);
    } finally {
      setLookupBusy(false);
    }
  };

  const resetStudentForm = () => {
    setEditingStudentId(null);
    setStuName('');
    setStuFather('');
    setStuMother('');
    setStuDob('');
    setStuPhone('');
    setStuPhoto('');
  };

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setStuMsg(null);
    if (!stuName.trim() || !stuFather.trim() || !stuMother.trim() || !stuDob || !stuPhone.trim()) {
      setStuMsg({ kind: 'error', text: 'শিক্ষার্থীর সকল তথ্য পূরণ করুন।' });
      return;
    }
    if (!editingStudentId && !stuPhoto) {
      setStuMsg({ kind: 'error', text: 'প্রথমে ছবি সিলেক্ট করে Crop & Lock (Max 50 KB) করুন।' });
      return;
    }
    setStuBusy(true);
    try {
      if (editingStudentId) {
        await updateInstitutionalStudent(editingStudentId, {
          studentClass: selectedAddClass,
          studentName: stuName,
          fatherName: stuFather,
          motherName: stuMother,
          dateOfBirth: stuDob,
          phone: stuPhone,
          photoBase64: stuPhoto || undefined,
        });
        setStuMsg({
          kind: 'success',
          text: `"${stuName.trim()}"-এর তথ্য সফলভাবে আপডেট করা হয়েছে।`,
        });
      } else {
        const initStatus = settings.applicationOpen ? 'pending' : 'draft';
        await submitInstitutionalStudent({
          school,
          studentClass: selectedAddClass,
          studentName: stuName,
          fatherName: stuFather,
          motherName: stuMother,
          dateOfBirth: stuDob,
          phone: stuPhone,
          photoBase64: stuPhoto,
          initialStatus: initStatus,
        });
        setStuMsg({
          kind: 'success',
          text: settings.applicationOpen
            ? `Class ${selectedAddClass}-এ "${stuName.trim()}"-এর আবেদন জমা হয়েছে (Pending)।`
            : `Class ${selectedAddClass}-এ "${stuName.trim()}"-এর তথ্য Draft হিসেবে সেভ করা হয়েছে। আবেদন শুরু হলে প্রেরণ করতে পারবেন।`,
        });
      }
      resetStudentForm();
      await loadSchoolDashboard(school.uid);
    } catch (err) {
      setStuMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'শিক্ষার্থী যোগ করা যায়নি।',
      });
    } finally {
      setStuBusy(false);
    }
  };

  const handleSendDrafts = async () => {
    if (!school) return;
    const draftIds = students.filter((s) => s.status === 'draft').map((s) => s.id);
    if (draftIds.length === 0) return;
    setSendingDrafts(true);
    try {
      await submitDraftStudentsForRegistration(draftIds);
      await loadSchoolDashboard(school.uid);
      setStuMsg({
        kind: 'success',
        text: `${draftIds.length} জন শিক্ষার্থীর তথ্য Registration-এর জন্য সফলভাবে প্রেরণ করা হয়েছে!`,
      });
    } catch (err) {
      setStuMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'প্রেরণ করা যায়নি।',
      });
    } finally {
      setSendingDrafts(false);
    }
  };

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setPayMsg(null);
    setPayBusy(true);
    try {
      if (resubmitPayId) {
        await resubmitScholarshipPayment({
          paymentId: resubmitPayId,
          method: payMethod,
          senderPhone: paySender,
          txId: payTxId,
        });
        setPayMsg({
          kind: 'success',
          text: 'সংশোধিত পেমেন্ট আবার জমা দেওয়া হয়েছে (Pending)।',
        });
        setResubmitPayId(null);
      } else {
        await submitScholarshipPayment({
          school,
          students,
          feeConfig,
          method: payMethod,
          senderPhone: paySender,
          txId: payTxId,
        });
        setPayMsg({
          kind: 'success',
          text: 'শিক্ষাবৃত্তি ফি পেমেন্ট জমা হয়েছে (Pending — যাচাই চলছে)।',
        });
      }
      setPayTxId('');
      await loadSchoolDashboard(school.uid);
    } catch (err) {
      setPayMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'পেমেন্ট জমা দেওয়া যায়নি।',
      });
    } finally {
      setPayBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setSchool(null);
    setCreatedSchoolCode(null);
  };

  const handlePrintClassAdmitCards = (targetClass: 'all' | ScholarshipClass) => {
    const pool = students.filter(
      (s) =>
        s.status === 'approved' &&
        (targetClass === 'all' || s.studentClass === targetClass)
    );
    if (pool.length === 0) {
      setStuMsg({
        kind: 'error',
        text: 'এই ক্লাসে এখনো কোনো অ্যাপ্রুভড শিক্ষার্থী নেই (রোল নম্বরসহ)।',
      });
      return;
    }
    setPrintModal({
      students: pool,
      title:
        targetClass === 'all'
          ? `${school?.schoolName || ''} — All Approved Admit Cards`
          : `${school?.schoolName || ''} — Class ${targetClass} Admit Cards`,
    });
  };

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#C59B27]" />
      </div>
    );
  }

  /* ==================== INSTITUTION LOGGED IN ==================== */
  if (user && school) {
    const isApproved = school.status === 'approved';
    return (
      <div className="pb-16">
        <section className="border-b border-[#E2E6EC] bg-white physics-grid">
          <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0B192C] text-[#C59B27]">
                <Building2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDashTab('students');
                      setAddStep('class');
                      setFilterListClass('all');
                      resetStudentForm();
                    }}
                    className="font-display text-2xl sm:text-3xl font-semibold text-[#0B192C] hover:text-[#A66E12] transition-colors text-left"
                    title="Go to account home"
                  >
                    {school.schoolName}
                  </button>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      school.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : school.status === 'rejected'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {school.status === 'approved'
                      ? 'Approved'
                      : school.status === 'rejected'
                      ? 'Rejected'
                      : 'Pending Approval'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#475569] font-mono-num">
                  School Code: <strong className="text-[#A66E12]">{school.schoolCode}</strong> ·
                  Class: <strong>{school.classFrom} – {school.classTo}</strong> · Phone:{' '}
                  <strong>{school.phone}</strong>
                </p>
                <p className="text-xs text-[#64748B]">{school.address}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  loadSharedMeta();
                  loadSchoolDashboard(user.uid);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0B192C]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white"
              >
                <LogOut className="h-3.5 w-3.5 text-[#C59B27]" />
                Logout
              </button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
          {createdSchoolCode && (
            <div className="rounded-xl border border-[#C59B27] bg-[#FDF6E7] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bn text-sm font-bold text-[#0B192C]">
                  অভিনন্দন! আপনার প্রতিষ্ঠানের স্কুল কোড:{' '}
                  <span className="font-mono-num text-[#A66E12]">{createdSchoolCode}</span>
                </p>
                <p className="font-bn text-xs text-[#475569]">
                  এই কোড অথবা মোবাইল নম্বর দিয়ে পরবর্তীতে লগইন করতে পারবেন।
                </p>
              </div>
            </div>
          )}

          {/* Pending Account Lock Wall */}
          {!isApproved ? (
            <div className="rounded-2xl border border-amber-200 bg-white p-10 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <Lock className="h-7 w-7" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0B192C]">
                Please wait for approval by Admin.
              </h2>
              <div className="pt-2">
                <a
                  href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                    `Hello SSP! Please approve our Scholarship Institution Account: ${school.schoolName} (Code: ${school.schoolCode}, Phone: ${school.phone}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-5 py-2.5 text-xs font-semibold text-white"
                >
                  Contact Support on WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <>
              {/* Application Closed Notice for Institutions */}
              {!settings.applicationOpen && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 font-bn text-sm font-medium text-amber-900 flex items-start gap-2.5">
                  <Clock className="h-4.5 w-4.5 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    Scholarship এর জন্য শিক্ষার্থীদের তথ্য ইনপুট করে সেভ করে রাখুন। আবেদন শুরু হলে Registration এর জন্য প্রেরণ করতে পারবেন।
                    {settings.startDate ? ` (শুরুর তারিখ: ${settings.startDate})` : ''}
                  </span>
                </div>
              )}

              {/* Institution Tabs */}
              <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E2E6EC] bg-white p-1">
                {[
                  { id: 'students', label: `Students (${students.length})`, icon: Users },
                  {
                    id: 'payment',
                    label: `Payment (৳${classFeeSummary.total})`,
                    icon: CreditCard,
                  },
                  { id: 'scholarship', label: 'Scholarship', icon: Award },
                  { id: 'notices', label: `Notice Board (${notices.length})`, icon: Bell },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDashTab(t.id as typeof dashTab)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold ${
                        dashTab === t.id
                          ? 'bg-[#0B192C] text-white'
                          : 'text-[#475569] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-[#C59B27]" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB: STUDENTS */}
              {dashTab === 'students' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                  {/* Left: Class -> Next -> Student Form */}
                  <div className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-5 sm:p-6 space-y-4">
                    <div className="border-b border-[#E2E6EC] pb-3">
                      <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                        Register Scholarship Student
                      </h2>
                      <p className="font-bn text-xs text-[#64748B]">
                        ধাপ {addStep === 'class' ? '১/২: ক্লাস নির্বাচন করুন' : `২/২: Class ${selectedAddClass}-এর তথ্য দিন`}
                      </p>
                    </div>

                    {addStep === 'class' ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {allowedClasses.map((cls) => (
                            <button
                              key={cls}
                              type="button"
                              onClick={() => setSelectedAddClass(cls)}
                              className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${
                                selectedAddClass === cls
                                  ? 'border-[#C59B27] bg-[#0B192C] text-[#C59B27]'
                                  : 'border-[#CBD5E1] bg-white text-[#0B192C] hover:bg-[#FAF8F3]'
                              }`}
                            >
                              Class {cls}
                              <span className="block text-[10px] font-normal opacity-80">
                                Fee: ৳{feeConfig.fees[cls]?.institutionalFee || 0}
                              </span>
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setStuMsg(null);
                            setFilterListClass(selectedAddClass);
                            setAddStep('form');
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white"
                        >
                          Next (Class {selectedAddClass})
                          <ArrowRight className="h-4 w-4 text-[#C59B27]" />
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleAddStudent} className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              resetStudentForm();
                              setAddStep('class');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A66E12] hover:underline"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Change Class (Current: Class {selectedAddClass})
                          </button>
                          {editingStudentId && (
                            <button
                              type="button"
                              onClick={resetStudentForm}
                              className="text-xs font-medium text-[#64748B] hover:text-[#0B192C]"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                            Student Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={stuName}
                            onChange={(e) => setStuName(e.target.value)}
                            placeholder="e.g. Nazmul Rana"
                            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                            Father&apos;s Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={stuFather}
                            onChange={(e) => setStuFather(e.target.value)}
                            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                            Mother&apos;s Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={stuMother}
                            onChange={(e) => setStuMother(e.target.value)}
                            className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                              Date of Birth *
                            </label>
                            <DobPicker required value={stuDob} onChange={setStuDob} />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                              Phone Number *
                            </label>
                            <input
                              type="tel"
                              required
                              value={stuPhone}
                              onChange={(e) => setStuPhone(e.target.value)}
                              placeholder="01XXXXXXXXX"
                              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                            />
                          </div>
                        </div>

                        <PhotoCropper50KB
                          label={
                            editingStudentId
                              ? 'Update Photo (Optional · 300×350, Max 50 KB)'
                              : 'Student Photo (300×350, Max 50 KB) *'
                          }
                          initialPreview={stuPhoto}
                          fileNamePrefix={`${school.schoolCode}_${selectedAddClass}`}
                          onCropped={({ dataUrl }: { dataUrl: string }) => setStuPhoto(dataUrl)}
                        />

                        {stuMsg && (
                          <p
                            className={`rounded-md px-3 py-2 font-bn text-xs ${
                              stuMsg.kind === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-red-50 text-red-800 border border-red-200'
                            }`}
                          >
                            {stuMsg.text}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={stuBusy}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#C59B27] px-4 py-2.5 text-sm font-bold text-[#0B192C] hover:bg-[#b58d21] disabled:opacity-60"
                        >
                          {stuBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserPlus className="h-4 w-4" />
                          )}
                          {editingStudentId
                            ? `Update Student (Class ${selectedAddClass})`
                            : settings.applicationOpen
                            ? `Submit Student (Class ${selectedAddClass})`
                            : `Save Draft (Class ${selectedAddClass})`}
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Right: Registered Students List + Bulk Class Print */}
                  <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                    <div className="border-b border-[#E2E6EC] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                          {filterListClass === 'all'
                            ? `Registered Students (${filteredStudents.length})`
                            : `Class ${filterListClass} Students (${filteredStudents.length})`}
                        </h2>
                        <p className="font-bn text-xs text-[#64748B]">
                          রোল নম্বর যুক্ত হয়ে অ্যাপ্রুভ হওয়ার আগ পর্যন্ত শিক্ষার্থীর তথ্য এডিট করতে পারবেন।
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={filterListClass}
                          onChange={(e) =>
                            setFilterListClass(e.target.value as 'all' | ScholarshipClass)
                          }
                          className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium"
                        >
                          <option value="all">All Classes</option>
                          {allowedClasses.map((cls) => (
                            <option key={cls} value={cls}>
                              Class {cls}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handlePrintClassAdmitCards(filterListClass)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132947]"
                        >
                          <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
                          Print All {filterListClass === 'all' ? 'Approved' : `Class ${filterListClass}`}
                        </button>
                      </div>
                    </div>

                    {filteredStudents.length === 0 ? (
                      <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                        এখনো কোনো শিক্ষার্থী রেজিস্ট্রেশন করা হয়নি।
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#F8F9FB] border-b border-[#E2E6EC] text-[10px] uppercase tracking-wider text-[#64748B]">
                            <tr>
                              <th className="px-4 py-3">Student</th>
                              <th className="px-3 py-3">Class</th>
                              <th className="px-3 py-3">Roll</th>
                              <th className="px-3 py-3">Status</th>
                              <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E6EC]">
                            {filteredStudents.map((s) => {
                              const canEdit = !(s.status === 'approved' && Boolean(s.rollNo));
                              return (
                                <tr key={s.id}>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-2.5">
                                      {s.photoBase64 && (
                                        <img
                                          src={s.photoBase64}
                                          alt={s.studentName}
                                          className="h-10 w-8 rounded object-cover border border-[#CBD5E1] shrink-0"
                                        />
                                      )}
                                      <div>
                                        <p className="font-semibold text-[#0B192C]">
                                          {s.studentName}
                                        </p>
                                        <p className="text-[11px] text-[#64748B] font-mono-num">
                                          {s.phone}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-3 py-3 font-medium">Class {s.studentClass}</td>
                                  <td className="px-3 py-3 font-mono-num font-bold text-[#0B192C]">
                                    {s.rollNo || '—'}
                                  </td>
                                  <td className="px-3 py-3">
                                    {s.status === 'approved' ? (
                                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Approved
                                      </span>
                                    ) : s.status === 'rejected' ? (
                                      <span className="inline-flex items-center gap-1 rounded bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-bold text-red-800">
                                        <XCircle className="h-3 w-3" />
                                        Rejected
                                      </span>
                                    ) : s.status === 'draft' ? (
                                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 border border-slate-300 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                        Draft
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                        <Clock className="h-3 w-3" />
                                        Pending
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      {canEdit && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingStudentId(s.id);
                                            setSelectedAddClass(s.studentClass);
                                            setFilterListClass(s.studentClass);
                                            setAddStep('form');
                                            setStuName(s.studentName);
                                            setStuFather(s.fatherName);
                                            setStuMother(s.motherName);
                                            setStuDob(s.dateOfBirth);
                                            setStuPhone(s.phone);
                                            setStuPhoto(s.photoBase64 || '');
                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                          }}
                                          className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#0B192C] hover:bg-[#F1F5F9]"
                                        >
                                          <Pencil className="h-3 w-3" />
                                          Edit
                                        </button>
                                      )}
                                      {s.status === 'approved' && s.rollNo ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPrintModal({
                                              students: [s],
                                              title: `Admit Card — ${s.studentName} (${s.rollNo})`,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 rounded-md border border-[#C59B27]/60 bg-[#FDF6E7] px-2.5 py-1 text-[11px] font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
                                        >
                                          <Printer className="h-3 w-3 text-[#A66E12]" />
                                          Download
                                        </button>
                                      ) : !canEdit ? (
                                        <span className="text-[11px] text-[#94A3B8]">Locked</span>
                                      ) : null}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Send Drafts Button when application is open */}
                    {settings.applicationOpen &&
                      students.some((s) => s.status === 'draft') && (
                        <div className="border-t border-[#E2E6EC] bg-[#FDF6E7] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                          <p className="font-bn text-xs font-medium text-[#0B192C]">
                            আপনার{' '}
                            <strong>{students.filter((s) => s.status === 'draft').length}</strong>{' '}
                            জন শিক্ষার্থীর তথ্য Draft হিসেবে সেভ করা আছে।
                          </p>
                          <button
                            type="button"
                            disabled={sendingDrafts}
                            onClick={handleSendDrafts}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-bold text-white hover:bg-[#132947] disabled:opacity-60"
                          >
                            <Send className="h-3.5 w-3.5 text-[#C59B27]" />
                            {sendingDrafts
                              ? 'Sending...'
                              : 'Send for Scholarship Registration'}
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              )}

              {/* TAB: SCHOLARSHIP WINNERS (FOR THIS INSTITUTION) */}
              {dashTab === 'scholarship' && (() => {
                const schoolRolls = new Set(
                  students.map((s) => s.rollNo.trim().toUpperCase()).filter(Boolean)
                );
                const schoolWinners = winners.filter(
                  (w) =>
                    (w.schoolCode &&
                      w.schoolCode.trim().toUpperCase() ===
                        school.schoolCode.trim().toUpperCase()) ||
                    schoolRolls.has(w.rollNo.trim().toUpperCase())
                );
                const availableYears = Array.from(
                  new Set(schoolWinners.map((w) => w.year))
                ).sort((a, b) => b.localeCompare(a));
                const availableClasses = Array.from(
                  new Set(
                    schoolWinners
                      .filter((w) => winnerYearFilter === 'all' || w.year === winnerYearFilter)
                      .map((w) => w.studentClass)
                  )
                );
                const availableTypes = Array.from(
                  new Set(
                    schoolWinners
                      .filter(
                        (w) =>
                          (winnerYearFilter === 'all' || w.year === winnerYearFilter) &&
                          (winnerClassFilter === 'all' || w.studentClass === winnerClassFilter)
                      )
                      .map((w) => (w.scholarshipType || '').trim())
                      .filter(Boolean)
                  )
                ).sort((a, b) => a.localeCompare(b));

                const filteredWinners = schoolWinners.filter((w) => {
                  if (winnerYearFilter !== 'all' && w.year !== winnerYearFilter) return false;
                  if (winnerClassFilter !== 'all' && w.studentClass !== winnerClassFilter) return false;
                  if (
                    winnerTypeFilter !== 'all' &&
                    (w.scholarshipType || '').trim().toLowerCase() !==
                      winnerTypeFilter.toLowerCase()
                  ) {
                    return false;
                  }
                  return true;
                });

                const yearLabel =
                  winnerYearFilter === 'all' ? 'All Years' : `Year ${winnerYearFilter}`;
                const classLabel =
                  winnerClassFilter === 'all' ? 'All Classes' : `Class ${winnerClassFilter}`;
                const typeLabel =
                  winnerTypeFilter === 'all' ? 'All Types' : winnerTypeFilter;

                return (
                  <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                    <div className="border-b border-[#E2E6EC] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-[#0B192C] flex items-center gap-2">
                          <Award className="h-5 w-5 text-[#A66E12]" />
                          Scholarship Recipients ({filteredWinners.length})
                        </h2>
                        <p className="font-bn text-xs text-[#64748B]">
                          পরীক্ষার সাল, শ্রেণি ও বৃত্তির ধরন সিলেক্ট করে আপনার প্রতিষ্ঠানের তালিকা দেখুন ও প্রিন্ট করুন।
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Filter recipients by year"
                          value={winnerYearFilter}
                          onChange={(e) => {
                            setWinnerYearFilter(e.target.value);
                            setWinnerClassFilter('all');
                            setWinnerTypeFilter('all');
                          }}
                          className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C]"
                        >
                          <option value="all">All Years</option>
                          {availableYears.map((yr) => (
                            <option key={yr} value={yr}>
                              Year {yr}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Filter recipients by class"
                          value={winnerClassFilter}
                          onChange={(e) => {
                            setWinnerClassFilter(e.target.value);
                            setWinnerTypeFilter('all');
                          }}
                          className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C]"
                        >
                          <option value="all">All Class</option>
                          {availableClasses.map((cls) => (
                            <option key={cls} value={cls}>
                              Class {cls}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Filter recipients by scholarship type"
                          value={winnerTypeFilter}
                          onChange={(e) => setWinnerTypeFilter(e.target.value)}
                          className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0B192C]"
                        >
                          <option value="all">All Type</option>
                          {availableTypes.map((tp) => (
                            <option key={tp} value={tp}>
                              {tp}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={filteredWinners.length === 0}
                          onClick={() =>
                            setPrintingWinnersSheet({
                              winners: filteredWinners,
                              yearLabel,
                              classLabel,
                              typeLabel,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#132947] disabled:opacity-50"
                        >
                          <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
                          Print Scholarship List
                        </button>
                      </div>
                    </div>

                    {filteredWinners.length === 0 ? (
                      <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                        নির্বাচিত ফিল্টারে আপনার প্রতিষ্ঠানের কোনো বৃত্তিপ্রাপ্ত শিক্ষার্থীর তথ্য পাওয়া যায়নি।
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E2E6EC]">
                        {filteredWinners.map((w) => (
                          <li
                            key={w.id}
                            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="font-mono-num text-sm font-bold text-[#0B192C]">
                                Roll: {w.rollNo}
                              </span>
                              <span className="text-sm font-semibold text-[#334155]">
                                {w.studentName}
                              </span>
                              <span className="text-xs text-[#64748B]">
                                Class {w.studentClass} · Year {w.year}
                              </span>
                              {w.scholarshipType && (
                                <span className="rounded bg-[#FDF6E7] border border-[#D99A26]/40 px-2 py-0.5 font-bn text-[11px] font-semibold text-[#92600A]">
                                  {w.scholarshipType}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setWinnerDetail(w)}
                              className="rounded-md border border-[#C59B27]/70 bg-[#FDF6E7] px-3 py-1 text-xs font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
                            >
                              Details
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })()}

              {/* TAB: PAYMENT (Auto Total Calculation) */}
              {dashTab === 'payment' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                  <div className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4">
                    <div className="border-b border-[#E2E6EC] pb-3">
                      <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                        Total Scholarship Fee
                      </h2>
                      <p className="font-bn text-xs text-[#64748B]">
                        সব ক্লাসের মোট শিক্ষার্থীর ফি স্বয়ংক্রিয়ভাবে হিসাব করা হয়েছে।
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#E2E6EC] overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8F9FB] text-[#64748B]">
                          <tr>
                            <th className="px-3 py-2 text-left">Class</th>
                            <th className="px-3 py-2 text-center">Students</th>
                            <th className="px-3 py-2 text-right">Rate</th>
                            <th className="px-3 py-2 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E6EC]">
                          {Object.entries(classFeeSummary.map).length === 0 ? (
                            <tr>
                              <td colSpan={4} className="p-4 text-center text-[#94A3B8]">
                                কোনো শিক্ষার্থী যুক্ত করা হয়নি।
                              </td>
                            </tr>
                          ) : (
                            Object.entries(classFeeSummary.map).map(([cls, row]) => (
                              <tr key={cls}>
                                <td className="px-3 py-2 font-semibold">Class {cls}</td>
                                <td className="px-3 py-2 text-center font-mono-num">{row.count}</td>
                                <td className="px-3 py-2 text-right font-mono-num">
                                  ৳{row.feePerStudent}
                                </td>
                                <td className="px-3 py-2 text-right font-mono-num font-bold">
                                  ৳{row.subtotal}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        <tfoot className="bg-[#0B192C] text-white">
                          <tr>
                            <td colSpan={3} className="px-3 py-2.5 text-xs font-semibold">
                              Total Payable ({students.length} students)
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono-num text-sm font-bold text-[#C59B27]">
                              ৳{classFeeSummary.total}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    <form onSubmit={handlePaymentSubmit} className="space-y-3 pt-2">
                      <div className="grid grid-cols-3 gap-2">
                        {(['bKash', 'Nagad', 'Rocket'] as PaymentMethod[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPayMethod(m)}
                            className={`rounded-md border py-2 text-xs font-bold ${
                              payMethod === m
                                ? 'border-[#0B192C] bg-[#0B192C] text-[#C59B27]'
                                : 'border-[#CBD5E1] text-[#475569]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <div className="rounded-md border border-[#E2E6EC] bg-[#FAF8F3] px-3 py-2 text-xs font-mono-num">
                        {PAYMENT_CHANNELS[payMethod].label}:{' '}
                        <strong>{PAYMENT_CHANNELS[payMethod].number}</strong> (Send Money)
                      </div>
                      <input
                        type="tel"
                        required
                        value={paySender}
                        onChange={(e) => setPaySender(e.target.value)}
                        placeholder="Sender Phone (01XXXXXXXXX)"
                        className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={payTxId}
                        onChange={(e) => setPayTxId(e.target.value.toUpperCase())}
                        placeholder="Transaction ID (TxID)"
                        className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm uppercase"
                      />
                      {payMsg && (
                        <p
                          className={`rounded-md px-3 py-2 font-bn text-xs ${
                            payMsg.kind === 'success'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-red-50 text-red-800 border border-red-200'
                          }`}
                        >
                          {payMsg.text}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={payBusy || students.length === 0}
                        className="w-full rounded-md bg-[#C59B27] px-4 py-2.5 text-sm font-bold text-[#0B192C] disabled:opacity-50"
                      >
                        {payBusy
                          ? 'Submitting...'
                          : resubmitPayId
                          ? 'Resubmit Corrected Payment'
                          : `Submit Payment (৳${classFeeSummary.total})`}
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                    <div className="border-b border-[#E2E6EC] px-5 py-4">
                      <h2 className="font-display text-xl font-semibold text-[#0B192C]">
                        Payment History ({payments.length})
                      </h2>
                    </div>
                    {payments.length === 0 ? (
                      <div className="p-10 text-center font-bn text-sm text-[#64748B]">
                        এখনো কোনো পেমেন্ট জমা দেওয়া হয়নি।
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E2E6EC]">
                        {payments.map((p) => (
                          <li key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <p className="font-mono-num text-sm font-bold text-[#0B192C]">
                                ৳{p.totalAmount} · {p.method} · {p.txId}
                              </p>
                              <p className="text-xs text-[#64748B]">
                                {p.studentCount} students · Sender: {p.senderPhone} · {p.submittedAt}
                              </p>
                              {p.rejectReason && (
                                <p className="font-bn text-xs text-red-700">
                                  কারণ: {p.rejectReason}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                  p.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : p.status === 'rejected'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {p.status}
                              </span>
                              {p.status === 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResubmitPayId(p.id);
                                    setPayMethod(p.method);
                                    setPaySender(p.senderPhone);
                                    setPayTxId(p.txId);
                                  }}
                                  className="rounded-md bg-[#0B192C] px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  সংশোধন করুন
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

              {/* TAB: SCHOLARSHIP NOTICE BOARD (Headings list left + Official Notice viewer right) */}
              {dashTab === 'notices' && (() => {
                const activeNotice =
                  notices.find((n) => n.id === selectedSchoolNoticeId) || notices[0] || null;
                return (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                    {/* Left: Clickable Notice Headings Only */}
                    <div className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                      <div className="border-b border-[#E2E6EC] bg-[#F8F9FB] px-5 py-4">
                        <h2 className="font-display text-xl font-semibold text-[#0B192C] flex items-center gap-2">
                          <Bell className="h-4.5 w-4.5 text-[#A66E12]" />
                          Scholarship Notice Board ({notices.length})
                        </h2>
                        <p className="font-bn text-xs text-[#64748B]">
                          বিস্তারিত দেখতে যেকোনো নোটিশের শিরোনামে ক্লিক করুন।
                        </p>
                      </div>
                      {notices.length === 0 ? (
                        <div className="p-8 text-center font-bn text-sm text-[#64748B]">
                          এখনো কোনো শিক্ষাবৃত্তি নোটিশ প্রকাশিত হয়নি।
                        </div>
                      ) : (
                        <ul className="divide-y divide-[#E2E6EC] max-h-[600px] overflow-y-auto ssp-thin-scroll">
                          {notices.map((n) => {
                            const isSelected = activeNotice?.id === n.id;
                            return (
                              <li key={n.id}>
                                <button
                                  type="button"
                                  onClick={() => setSelectedSchoolNoticeId(n.id)}
                                  className={`w-full px-5 py-3.5 text-left transition-colors border-l-3 ${
                                    isSelected
                                      ? 'bg-[#FDF6E7]/70 border-[#D99A26]'
                                      : 'border-transparent hover:bg-[#F8F9FB]'
                                  }`}
                                >
                                  <p
                                    className={`font-bn text-sm font-semibold leading-snug flex items-start gap-2 ${
                                      isSelected ? 'text-[#0B192C]' : 'text-[#334155]'
                                    }`}
                                  >
                                    {n.pinned && (
                                      <Pin className="h-3.5 w-3.5 shrink-0 mt-0.5 fill-[#C59B27] text-[#A66E12]" />
                                    )}
                                    <span>{n.title}</span>
                                  </p>
                                  <p className="mt-1 font-mono-num text-[11px] text-[#64748B]">
                                    {n.date}
                                  </p>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {/* Right: Selected Official Notice Preview + Print Button */}
                    <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                      {!activeNotice ? (
                        <div className="p-12 text-center font-bn text-sm text-[#64748B]">
                          পাশের বোর্ড থেকে একটি নোটিশ নির্বাচন করুন।
                        </div>
                      ) : (
                        <>
                          <div className="max-h-[640px] overflow-y-auto ssp-thin-scroll p-6 sm:p-8">
                            <OfficialNoticeDocument
                              heading={activeNotice.title}
                              date={activeNotice.date}
                              body={activeNotice.contentBn}
                              pinned={activeNotice.pinned}
                              officialSignatureUrl={officialSignatureUrl}
                              attachment={
                                activeNotice.fileData || activeNotice.fileUrl ? (
                                  <button
                                    type="button"
                                    onClick={() => downloadScholarshipNoticeAttachment(activeNotice)}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#C59B27]/70 bg-[#FDF6E7] px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
                                  >
                                    <Download className="h-3.5 w-3.5 text-[#A66E12]" />
                                    {activeNotice.fileName || 'Download / Open Attachment'}
                                  </button>
                                ) : undefined
                              }
                            />
                          </div>
                          <div className="border-t border-[#E2E6EC] bg-[#F8F9FB] px-6 py-3.5 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setPrintingNotice(activeNotice)}
                              className="inline-flex items-center gap-2 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132947]"
                            >
                              <Printer className="h-3.5 w-3.5 text-[#C59B27]" />
                              Print Notice
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </section>

        {printModal && (
          <PrintableScholarshipAdmitCards
            students={printModal.students}
            title={printModal.title}
            signatureUrl={signatureUrl}
            examDate={settings.examDate}
            onClose={() => setPrintModal(null)}
          />
        )}

        {printingWinnersSheet && (
          <PrintableScholarshipRecipientsSheet
            winners={printingWinnersSheet.winners}
            schoolName={school.schoolName}
            schoolCode={school.schoolCode}
            yearLabel={printingWinnersSheet.yearLabel}
            classLabel={printingWinnersSheet.classLabel}
            typeLabel={printingWinnersSheet.typeLabel}
            signatureUrl={officialSignatureUrl || signatureUrl}
            onClose={() => setPrintingWinnersSheet(null)}
          />
        )}

        {printingNotice && (
          <PrintableOfficialNotice
            heading={printingNotice.title}
            date={printingNotice.date}
            body={printingNotice.contentBn}
            officialSignatureUrl={officialSignatureUrl}
            onClose={() => setPrintingNotice(null)}
          />
        )}

        {winnerDetail && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/75 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setWinnerDetail(null);
            }}
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
                <h3 className="font-display text-lg font-semibold text-[#0B192C] flex items-center gap-2">
                  <Award className="h-5 w-5 text-[#A66E12]" />
                  Scholarship Details
                </h3>
                <button
                  type="button"
                  onClick={() => setWinnerDetail(null)}
                  className="text-[#64748B] hover:text-[#0B192C]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Name</span>
                  <strong className="text-[#0B192C]">{winnerDetail.studentName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Roll No</span>
                  <strong className="font-mono-num text-[#0B192C]">{winnerDetail.rollNo}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Class</span>
                  <strong>Class {winnerDetail.studentClass}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Exam Year</span>
                  <strong className="font-mono-num">{winnerDetail.year}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Scholarship Type</span>
                  <strong className="font-bn text-emerald-800">
                    {winnerDetail.scholarshipType}
                  </strong>
                </div>
                {winnerDetail.certificateId && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Certificate ID</span>
                    <strong className="font-mono-num text-[#0B192C]">
                      {winnerDetail.certificateId}
                    </strong>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setWinnerDetail(null)}
                className="w-full rounded-md bg-[#0B192C] py-2 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== LOGGED OUT: INSTITUTION AUTH + RESULT CHECK + INDIVIDUAL ==================== */
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 physics-grid min-h-[75vh]">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A66E12]">
            {SITE_INFO.shortName} · শিক্ষাবৃত্তি পোর্টাল
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B192C]">
            Scholarship Program
          </h1>
          <p className="font-bn text-sm text-[#475569]">
            প্রতিষ্ঠানিক অ্যাকাউন্টে লগইন করে ক্লাস-ভিত্তিক রেজিস্ট্রেশন ও অ্যাডমিট কার্ড ডাউনলোড করুন, ফলাফল দেখুন অথবা ব্যক্তিগতভাবে আবেদন করুন।
          </p>
        </div>

        {/* INSTITUTION SIGN IN / CREATE ACCOUNT / CHECK SCHOLARSHIP RESULT */}
        {(viewMode === 'login' || viewMode === 'signup' || viewMode === 'result' || viewMode === 'forgot') && (
          <div className="mx-auto max-w-xl rounded-2xl border border-[#E2E6EC] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  setViewMode('login');
                  setAuthError(null);
                }}
                className={`rounded-md py-2 px-2 font-semibold ${
                  viewMode === 'login' ? 'bg-white text-[#0B192C] shadow-xs' : 'text-[#475569]'
                }`}
              >
                Institution Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('signup');
                  setAuthError(null);
                }}
                className={`rounded-md py-2 px-2 font-semibold ${
                  viewMode === 'signup' ? 'bg-white text-[#0B192C] shadow-xs' : 'text-[#475569]'
                }`}
              >
                Create Institution Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('result');
                  setResultChecked(false);
                  setResultWinner(null);
                }}
                className={`rounded-md py-2 px-2 font-semibold ${
                  viewMode === 'result' ? 'bg-white text-[#0B192C] shadow-xs' : 'text-[#475569]'
                }`}
              >
                Check Scholarship Result
              </button>
            </div>

            {viewMode === 'result' ? (
              <div className="space-y-4">
                <form onSubmit={handleCheckResult} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Roll Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={resultRoll}
                      onChange={(e) => setResultRoll(e.target.value.toUpperCase())}
                      placeholder="Enter your Roll Number"
                      className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-mono-num text-sm uppercase"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resultBusy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
                  >
                    {resultBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4 text-[#C59B27]" />
                    )}
                    Check Result
                  </button>
                </form>

                {resultChecked && (
                  <div className="space-y-3 pt-1">
                    {resultWinner ? (
                      <div className="rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-50 to-[#FDF6E7] p-5 font-bn text-sm leading-relaxed text-emerald-950 space-y-1.5">
                        <p className="text-base font-bold text-emerald-900">
                          অভিনন্দন, {resultWinner.studentName}!
                        </p>
                        <p>
                          আপনি <strong>{resultWinner.year}</strong>-এর বৃত্তি পরীক্ষায়{' '}
                          <strong>{resultWinner.scholarshipType}</strong> বৃত্তির জন্য নির্বাচিত হয়েছেন।
                          আপনার উজ্জ্বল ভবিষ্যতের জন্য শুভকামনা।
                        </p>
                        <p className="pt-1 text-xs text-emerald-800">
                          Roll: <strong className="font-mono-num">{resultWinner.rollNo}</strong> · Class {resultWinner.studentClass}
                          {resultWinner.certificateId ? (
                            <>
                              {' '}· Certificate ID:{' '}
                              <strong className="font-mono-num">{resultWinner.certificateId}</strong>
                            </>
                          ) : null}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-orange-300 bg-orange-50 p-5 font-bn text-sm leading-relaxed text-orange-950">
                        দুঃখিত, এবারের বৃত্তির তালিকায় আপনার রোল নম্বরটি পাওয়া যায়নি। হতাশ না হয়ে পড়াশোনা চালিয়ে যান, পরবর্তী সুযোগের জন্য শুভকামনা।
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setResultChecked(false);
                        setResultWinner(null);
                        setResultRoll('');
                      }}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B192C] hover:bg-[#F8F9FB]"
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            ) : viewMode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Mobile Number / School Code (SSP-XXXX) / Email *
                  </label>
                  <input
                    type="text"
                    required
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="017XXXXXXXX অথবা SSP-5432"
                    className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#0B192C]">
                      Password *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotError(null);
                        setForgotSentTo(null);
                        setForgotIdentifier(loginId || '');
                        setAuthError(null);
                        setViewMode('forgot');
                      }}
                      className="text-[11px] font-semibold text-[#A66E12] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                  />
                </div>
                {authError && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-800">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
                >
                  {authBusy ? 'Signing In...' : 'Submit'}
                </button>

                {/* Small button RIGHT BELOW Sign In for Individual Application */}
                <div className="pt-2 flex flex-col items-center gap-2 border-t border-[#E2E6EC]">
                  <button
                    type="button"
                    onClick={() => {
                      setIndEditingId(null);
                      setIndSuccess(null);
                      setIndError(null);
                      setIndStep('info');
                      setViewMode('individual');
                      fetchScholarshipSettings()
                        .then(setSettings)
                        .catch(() => {});
                    }}
                    className="rounded-md border border-[#C59B27]/70 bg-[#FDF6E7] px-3.5 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#FBEAC6]"
                  >
                    Individual Application
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLookupResults(null);
                      setViewMode('lookup');
                    }}
                    className="text-[11px] font-medium text-[#475569] hover:text-[#0B192C] hover:underline font-bn"
                  >
                    আবেদনের অবস্থা যাচাই ও Admit ডাউনলোড করুন →
                  </button>
                </div>
              </form>
            ) : viewMode === 'forgot' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#E2E6EC] pb-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#0B192C]">
                      Reset Password via Email
                    </h3>
                    <p className="font-bn text-[11px] text-[#64748B]">
                      আপনার নিবন্ধিত ইমেইল অথবা স্কুল কোড দিন। সরাসরি আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হবে।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewMode('login')}
                    className="text-xs font-semibold text-[#475569] hover:text-[#0B192C] shrink-0"
                  >
                    ← Login
                  </button>
                </div>

                {forgotSentTo ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 font-bn text-xs text-emerald-900 space-y-1.5">
                      <p className="font-bold text-emerald-800">
                        পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে!
                      </p>
                      <p>
                        <strong className="font-mono-num">{forgotSentTo}</strong> ঠিকানায় একটি পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। ইমেইলের ইনবক্স (বা Spam/Junk ফোল্ডার) চেক করে লিংকে ক্লিক করুন এবং নতুন পাসওয়ার্ড সেট করুন।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewMode('login')}
                      className="w-full rounded-md bg-[#0B192C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#132947]"
                    >
                      Back to Institution Sign In
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setForgotError(null);
                      setForgotBusy(true);
                      try {
                        const res = await sendSchoolPasswordResetLink(forgotIdentifier);
                        setForgotSentTo(res.sentTo);
                      } catch (err) {
                        setForgotError(
                          err instanceof Error ? err.message : 'রিসেট লিংক পাঠানো যায়নি।'
                        );
                      } finally {
                        setForgotBusy(false);
                      }
                    }}
                    className="space-y-3.5"
                  >
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                        Email / School Code (SSP-XXXX) *
                      </label>
                      <input
                        type="text"
                        required
                        value={forgotIdentifier}
                        onChange={(e) => setForgotIdentifier(e.target.value)}
                        placeholder="school@example.com অথবা SSP-5432"
                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                      />
                      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50/80 px-3 py-2 font-bn text-[11px] text-amber-900">
                        আপনার অ্যাকাউন্ট এ ইমেইল যোগ করা না থাকলে অ্যাডমিনের সাথে যোগাযোগ করুন।{' '}
                        <a
                          href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                            `Hello SSP Admin! Our Scholarship Institution account has no email linked for password reset.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-emerald-700 underline"
                        >
                          WhatsApp
                        </a>
                      </p>
                    </div>
                    {forgotError && (
                      <div className="space-y-2">
                        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-800">
                          {forgotError}
                        </p>
                        <a
                          href={`https://wa.me/${SITE_INFO.whatsappIntl}?text=${encodeURIComponent(
                            `Hello SSP Admin! We need help resetting our Scholarship Institution password. Identifier: ${forgotIdentifier.trim()}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Contact Admin on WhatsApp
                        </a>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={forgotBusy}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132947] disabled:opacity-60"
                    >
                      {forgotBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                      Send Reset Link to Email
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <form onSubmit={handleSignup} className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Institution Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="e.g. ABC Government College"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolAddress}
                    onChange={(e) => setSchoolAddress(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={schoolPhone}
                      onChange={(e) => setSchoolPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Email Address (Recommended for password reset)
                    </label>
                    <input
                      type="email"
                      value={schoolEmail}
                      onChange={(e) => setSchoolEmail(e.target.value)}
                      placeholder="Official email (পাসওয়ার্ড রিসেটের জন্য আসল ইমেইল দিন)"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Starting Class (Min: Class 1)
                    </label>
                    <select
                      value={classFrom}
                      onChange={(e) => setClassFrom(e.target.value as ScholarshipClass)}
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
                      Ending Class (Max: Class 10)
                    </label>
                    <select
                      value={classTo}
                      onChange={(e) => setClassTo(e.target.value as ScholarshipClass)}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                    >
                      {SCHOLARSHIP_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          Class {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Password (Min. 6 characters) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={signupPass}
                    onChange={(e) => setSignupPass(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                {authError && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-800">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-md bg-[#C59B27] px-4 py-2.5 text-sm font-bold text-[#0B192C] disabled:opacity-60"
                >
                  {authBusy ? 'Creating Account...' : 'Create Institution Account'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* INDIVIDUAL APPLICATION FORM */}
        {viewMode === 'individual' && (
          <div className="rounded-2xl border border-[#E2E6EC] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B192C]">
                  Individual Scholarship Application
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  প্রতিষ্ঠান ছাড়াই ব্যক্তিগতভাবে শিক্ষাবৃত্তি পরীক্ষার জন্য আবেদন করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIndEditingId(null);
                  setViewMode('login');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-medium"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>

            {!settings.applicationOpen && !indEditingId ? (
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-6 text-center space-y-2">
                <Clock className="mx-auto h-9 w-9 text-orange-700" />
                <h3 className="font-bn text-base font-bold text-orange-950">
                  বর্তমানে ব্যক্তিগত শিক্ষাবৃত্তি আবেদন বন্ধ আছে।
                </h3>
                <p className="font-bn text-xs text-orange-900">
                  {settings.startDate || settings.endDate
                    ? `আবেদনের সময়সূচি: ${settings.startDate || 'শীঘ্রই ঘোষণা'} থেকে ${settings.endDate || 'পরবর্তী নির্দেশ না দেওয়া পর্যন্ত'}।`
                    : 'আবেদন শুরু হলে এখানে ফর্মটি চালু হবে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।'}
                </p>
              </div>
            ) : indSuccess ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
                <h3 className="font-bn text-lg font-bold text-[#0B192C]">
                  আবেদন সফলভাবে জমা হয়েছে!
                </h3>
                <p className="font-bn text-sm text-[#334155]">
                  আপনার আবেদনটি বর্তমানে <strong>Pending</strong> অবস্থায় আছে। অ্যাডমিন অ্যাপ্রুভ করার পর মোবাইল নম্বর (<strong>{indSuccess.phone}</strong>) দিয়ে স্ট্যাটাস ও অ্যাডমিট কার্ড দেখতে পারবেন।
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('lookup')}
                    className="rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Check Admit Card Status
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIndEditingId(null);
                      setIndSuccess(null);
                      setIndStep('info');
                      fetchScholarshipSettings()
                        .then(setSettings)
                        .catch(() => {});
                    }}
                    className="rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold"
                  >
                    Apply Another
                  </button>
                </div>
              </div>
            ) : indStep === 'info' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      Class *
                    </label>
                    <select
                      value={indClass}
                      onChange={(e) => setIndClass(e.target.value as ScholarshipClass)}
                      className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                    >
                      {SCHOLARSHIP_CLASSES.map((c) => (
                        <option key={c} value={c}>
                          Class {c} (Fee: ৳{feeConfig.fees[c]?.individualFee || 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      প্রার্থীর নাম (Student Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={indName}
                      onChange={(e) => setIndName(e.target.value)}
                      placeholder="e.g. Nazmul Rana"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    অধ্যায়নরত প্রতিষ্ঠানের নাম (Current Institution) *
                  </label>
                  <input
                    type="text"
                    required
                    value={indInstitution}
                    onChange={(e) => setIndInstitution(e.target.value)}
                    placeholder="e.g. ABC Government College"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    বর্তমান ঠিকানা (Present Address) *
                  </label>
                  <input
                    type="text"
                    required
                    value={indPresentAddress}
                    onChange={(e) => setIndPresentAddress(e.target.value)}
                    placeholder="যেমন: গ্রাম/মহল্লা, ডাকঘর, উপজেলা, জেলা"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                  />
                  <p className="mt-1 font-bn text-[11px] text-[#64748B]">
                    এই ঠিকানার উপর ভিত্তি করে পরীক্ষার কেন্দ্র নির্ধারণ করা হবে।
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      পিতার নাম (Father&apos;s Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={indFather}
                      onChange={(e) => setIndFather(e.target.value)}
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      মাতার নাম (Mother&apos;s Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={indMother}
                      onChange={(e) => setIndMother(e.target.value)}
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      জন্ম তারিখ (Date of Birth) *
                    </label>
                    <DobPicker required value={indDob} onChange={setIndDob} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                      ফোন নম্বর (Phone Number) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={indPhone}
                      onChange={(e) => setIndPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                    />
                  </div>
                </div>

                <PhotoCropper50KB
                  label="প্রার্থীর ছবি (300×350, Max 50 KB) *"
                  initialPreview={indPhoto}
                  fileNamePrefix="ssp_individual"
                  onCropped={({ dataUrl }: { dataUrl: string }) => setIndPhoto(dataUrl)}
                />

                {/* Class Proof Document Upload */}
                <div className="rounded-xl border border-[#E2E6EC] bg-[#FAF8F3] p-4 space-y-2.5">
                  <label className="block text-xs font-semibold text-[#0B192C]">
                    ক্লাস প্রমাণের নথির ছবি (Class Proof Document) *
                  </label>
                  <p className="font-bn text-[11px] text-[#64748B]">
                    আইডি কার্ড, প্রত্যয়নপত্র বা মার্কশিটের পরিষ্কার ছবি আপলোড করুন (PNG/JPG/WebP)।
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-white">
                      {indProofBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-[#C59B27]" />
                      )}
                      {indProof ? 'Change Document' : 'Upload Proof Photo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleProofFileChange}
                        className="sr-only"
                      />
                    </label>
                    {indProof && (
                      <img
                        src={indProof}
                        alt="Class proof preview"
                        className="h-14 w-auto rounded border border-[#CBD5E1] bg-white object-contain"
                      />
                    )}
                  </div>
                </div>

                {indError && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-800 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {indError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={indProofBusy}
                  onClick={handleIndividualContinue}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B192C] px-4 py-3 text-sm font-bold text-white hover:bg-[#132947] disabled:opacity-60"
                >
                  Continue
                  <ArrowRight className="h-4 w-4 text-[#C59B27]" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleIndividualSubmit} className="space-y-4">
                <button
                  type="button"
                  onClick={() => setIndStep('info')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#A66E12] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Information
                </button>

                <div className="rounded-xl border border-[#C59B27]/50 bg-[#FDF6E7] p-4 space-y-1">
                  <p className="text-xs text-[#64748B]">
                    Applicant: <strong className="text-[#0B192C]">{indName}</strong> · Class {indClass}
                  </p>
                  <p className="text-sm font-semibold text-[#0B192C]">
                    Scholarship Fee:{' '}
                    <span className="font-mono-num text-[#A66E12]">
                      ৳{feeConfig.fees[indClass]?.individualFee || 0}
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['bKash', 'Nagad', 'Rocket'] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setIndPayMethod(m)}
                      className={`rounded-md border py-2 text-xs font-bold ${
                        indPayMethod === m
                          ? 'border-[#0B192C] bg-[#0B192C] text-[#C59B27]'
                          : 'border-[#CBD5E1] text-[#475569]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="rounded-md border border-[#E2E6EC] bg-[#FAF8F3] px-3 py-2 text-xs font-mono-num">
                  {PAYMENT_CHANNELS[indPayMethod].label}:{' '}
                  <strong>{PAYMENT_CHANNELS[indPayMethod].number}</strong> (Send Money)
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Sender Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={indPaySender}
                    onChange={(e) => setIndPaySender(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#0B192C]">
                    Transaction ID (TxID) *
                  </label>
                  <input
                    type="text"
                    required
                    value={indPayTxId}
                    onChange={(e) => setIndPayTxId(e.target.value.toUpperCase())}
                    placeholder="e.g. BGH7K29M1P"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono-num text-sm uppercase"
                  />
                </div>

                {indError && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-800 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {indError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={indBusy}
                  className="w-full rounded-md bg-[#C59B27] px-4 py-3 text-sm font-bold text-[#0B192C] disabled:opacity-60"
                >
                  {indBusy
                    ? 'Submitting...'
                    : indEditingId
                    ? 'Resubmit Application'
                    : 'Submit Application'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* INDIVIDUAL ADMIT CARD LOOKUP */}
        {viewMode === 'lookup' && (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E6EC] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] pb-3">
              <div>
                <h2 className="font-bn text-lg sm:text-xl font-bold leading-snug text-[#0B192C]">
                  আবেদনের অবস্থা যাচাই ও Admit ডাউনলোড করুন
                </h2>
                <p className="font-bn text-xs text-[#64748B]">
                  মোবাইল নম্বর অথবা রোল নম্বর লিখে আপনার অ্যাডমিট কার্ড খুঁজুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('login')}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-medium"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>

            <form onSubmit={handleLookup} className="flex gap-2">
              <input
                type="text"
                required
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="01XXXXXXXXX বা Roll No"
                className="flex-1 rounded-md border border-[#CBD5E1] px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={lookupBusy}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-sm font-semibold text-white"
              >
                <Search className="h-4 w-4 text-[#C59B27]" />
                Find
              </button>
            </form>

            {lookupResults !== null && (
              lookupResults.length === 0 ? (
                <p className="text-center font-bn text-sm text-[#64748B] py-4">
                  এই তথ্যে কোনো ব্যক্তিগত আবেদন পাওয়া যায়নি।
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC]">
                  {lookupResults.map((s) => (
                    <li key={s.id} className="p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#0B192C]">{s.studentName}</p>
                          <p className="text-xs text-[#64748B]">
                            Class {s.studentClass} · Status: <strong>{s.status}</strong>
                            {s.rollNo ? ` · Roll: ${s.rollNo}` : ''}
                          </p>
                        </div>
                        {s.status === 'approved' && s.rollNo ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPrintModal({
                                students: [s],
                                title: `Admit Card — ${s.studentName} (${s.rollNo})`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-[#C59B27] px-3 py-1.5 text-xs font-bold text-[#0B192C]"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Admit Card
                          </button>
                        ) : s.status !== 'approved' ? (
                          <span className="text-[11px] font-medium text-amber-700 capitalize">
                            {s.status}
                          </span>
                        ) : null}
                      </div>
                      {s.status === 'approved' && !s.rollNo && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 font-bn text-xs leading-relaxed text-emerald-900">
                          আপনার আবেদন গৃহীত হয়েছে, কেন্দ্রবিন্যাস ও রোল যুক্ত হলে Admit Card ডাউনলোড করতে পারবেন। পরিক্ষার নির্দিষ্ট তারিখ সম্পর্কিত তথ্য SMS এর মাধ্যমে জানিয়ে দেয়া হবে। অনুগ্রহ করে আবেদন পত্রে উল্লেখিত নম্বরটি সচল রাখুন।
                        </div>
                      )}
                      {s.status === 'rejected' && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 space-y-2.5">
                          <p className="font-bn text-xs leading-relaxed text-red-900">
                            <strong>রিজেক্টের কারণ:</strong>{' '}
                            {s.rejectReason ||
                              'প্রদত্ত তথ্যে বা পেমেন্টে ত্রুটি ছিল। অনুগ্রহ করে সংশোধন করে পুনরায় জমা দিন।'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setIndEditingId(s.id);
                              setIndSuccess(null);
                              setIndError(null);
                              setIndStep('info');
                              setIndClass(s.studentClass);
                              setIndName(s.studentName);
                              setIndInstitution(s.institutionName || '');
                              setIndPresentAddress(s.presentAddress || '');
                              setIndFather(s.fatherName);
                              setIndMother(s.motherName);
                              setIndDob(s.dateOfBirth);
                              setIndPhone(s.phone);
                              setIndPhoto(s.photoBase64 || '');
                              setIndProof(s.proofDocBase64 || '');
                              setIndPayMethod(s.paymentMethod || 'bKash');
                              setIndPaySender(s.paymentSenderPhone || s.phone);
                              setIndPayTxId(s.paymentTxId || '');
                              setViewMode('individual');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#132947]"
                          >
                            Edit &amp; Resubmit Application
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>
        )}
      </div>

      {printModal && (
        <PrintableScholarshipAdmitCards
          students={printModal.students}
          title={printModal.title}
          signatureUrl={signatureUrl}
          examDate={settings.examDate}
          onClose={() => setPrintModal(null)}
        />
      )}
    </div>
  );
}
