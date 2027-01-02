import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  ImagePlus,
  Loader2,
  Lock,
  PlayCircle,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AcademicClass,
  AdmissionRecord,
  ALL_COURSES,
  CourseItem,
  ExamCategory,
  ExamItem,
  ExamSubmission,
  PageView,
  PaymentRequest,
  SITE_INFO,
  UserEntitlement,
  UserProfile,
} from '../data/siteData';
import {
  compressImageToMax60KB,
  fetchCoursesFromFirestore,
  fetchSiteConfigFromFirestore,
  verifyRegistrationFromFirestore,
} from '../lib/firebaseService';
import {
  checkExistingExamAttempt,
  doesStudentMatchCourse,
  ExamAttemptSummary,
  fetchExamCategoriesWithDefaults,
  fetchExamsWithDemo,
  fetchUserExamSubmissions,
  isBelowSscClass,
  NormalizedProgramKey,
  normalizeProgramKey,
  submitExamAttempt,
  VerifiedCourseStudent,
  verifyAdmissionRollForPaidExam,
  verifyStudentAccessForCourse,
  WRONG_PROGRAM_NOTICE,
} from '../lib/platformService';
import { AdmissionSection } from './AdmissionPage';
import { PaidExamFlowAnimation } from './PaidExamFlowAnimation';
import { PaymentModal } from './PaymentModal';

interface ExamCourseGroup {
  key: string;
  studentClass: AcademicClass;
  subject: string;
  programKey: NormalizedProgramKey;
  title: string;
  subtitle: string;
  exams: ExamItem[];
  mcqCount: number;
  cqCount: number;
  hasFree: boolean;
  hasPaid: boolean;
  category?: ExamCategory;
}

interface ExamHubPageProps {
  user: User | null;
  profile: UserProfile | null;
  entitlements: UserEntitlement[];
  payments: PaymentRequest[];
  onNavigate: (page: PageView) => void;
  onPaymentSubmitted: (payment: PaymentRequest) => void;
  onOpenRegister: () => void;
  onSubmitAdmission: (record: AdmissionRecord) => Promise<{
    savedToFirestore?: boolean;
    firestoreError?: string;
  }>;
}

export function ExamHubPage({
  user,
  profile,
  entitlements,
  payments,
  onNavigate,
  onPaymentSubmitted,
  onOpenRegister,
  onSubmitAdmission,
}: ExamHubPageProps) {
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [allCourses, setAllCourses] = useState<CourseItem[]>(ALL_COURSES);
  const [scholarshipExamEnabled, setScholarshipExamEnabled] = useState(false);
  const [payScholarshipExam, setPayScholarshipExam] = useState<{
    exam: ExamItem;
    payableAmount: number;
    hasCourseDiscount: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<'All' | AcademicClass>('All');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  // Course access verification gate (Reg No OR Admission Roll)
  const [verifiedStudent, setVerifiedStudent] = useState<VerifiedCourseStudent | null>(null);
  const [activeCourseKey, setActiveCourseKey] = useState<string | null>(null);
  const [courseGateGroup, setCourseGateGroup] = useState<ExamCourseGroup | null>(null);
  const [courseGateInput, setCourseGateInput] = useState('');
  const [courseGateBusy, setCourseGateBusy] = useState(false);
  const [courseGateError, setCourseGateError] = useState<string | null>(null);

  // Gate modal before starting an exam
  const [gateExam, setGateExam] = useState<ExamItem | null>(null);
  const [gateRegNo, setGateRegNo] = useState('');
  const [gateRollNo, setGateRollNo] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [previousAttempt, setPreviousAttempt] = useState<ExamAttemptSummary | null>(null);
  const [userSubmissions, setUserSubmissions] = useState<ExamSubmission[]>([]);

  // Payment modal for Paid Exam Category
  const [payCategory, setPayCategory] = useState<ExamCategory | null>(null);

  // Active exam runner state
  const [activeExam, setActiveExam] = useState<ExamItem | null>(null);
  const [examinee, setExaminee] = useState<{
    regNo: string;
    studentName: string;
    admissionRoll?: string;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [cqAnswers, setCqAnswers] = useState<Record<string, string>>({});
  const [cqPhotos, setCqPhotos] = useState<Record<string, string>>({});
  const [cqPhotoInfos, setCqPhotoInfos] = useState<Record<string, string>>({});
  const [submittingExam, setSubmittingExam] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [finishedResult, setFinishedResult] = useState<ExamSubmission | null>(null);

  const loadExamData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, examList, siteCfg, remoteCourses] = await Promise.all([
        fetchExamCategoriesWithDefaults(),
        fetchExamsWithDemo(),
        fetchSiteConfigFromFirestore().catch(() => null),
        fetchCoursesFromFirestore().catch(() => [] as CourseItem[]),
      ]);
      setCategories(cats);
      setExams(examList.filter((e) => e.published !== false));
      setScholarshipExamEnabled(Boolean(siteCfg?.scholarshipExamEnabled));
      if (remoteCourses.length > 0) {
        const mergedMap = new Map<string, CourseItem>();
        ALL_COURSES.forEach((c) => mergedMap.set(c.id, c));
        remoteCourses.forEach((c) => mergedMap.set(c.id, c));
        setAllCourses(Array.from(mergedMap.values()));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExamData();
  }, [loadExamData]);

  useEffect(() => {
    const activeReg = verifiedStudent?.regNo || profile?.regNo || '';
    const activeRoll = verifiedStudent?.admissionRoll || profile?.admissionRoll || '';
    if (!user?.uid && !activeReg && !activeRoll) {
      setUserSubmissions([]);
      return;
    }
    fetchUserExamSubmissions(user?.uid || '', {
      regNo: activeReg,
      admissionRoll: activeRoll,
      examsCatalog: exams,
    }).then(setUserSubmissions);
  }, [
    user?.uid,
    profile?.regNo,
    profile?.admissionRoll,
    verifiedStudent?.regNo,
    verifiedStudent?.admissionRoll,
    exams,
    finishedResult,
  ]);

  const regularExams = useMemo(
    () => exams.filter((e) => !e.isScholarshipExam),
    [exams]
  );

  const scholarshipExams = useMemo(
    () => exams.filter((e) => Boolean(e.isScholarshipExam)),
    [exams]
  );

  const hasPurchasedCourseInClass = useCallback(
    (targetClass: AcademicClass): boolean => {
      const targetKey = normalizeProgramKey(targetClass);
      const courseEnts = entitlements.filter((e) => e.targetType === 'course');
      if (courseEnts.length === 0) return false;
      if (!targetKey || targetKey === 'all') return true;
      return courseEnts.some((ent) => {
        const entKey = normalizeProgramKey(ent.studentClass);
        if (entKey && entKey !== 'all' && entKey === targetKey) return true;
        const matchedCourse = allCourses.find((c) => c.id === ent.targetId);
        if (!matchedCourse) return false;
        const courseClassKey = normalizeProgramKey(
          matchedCourse.academicClass || matchedCourse.programId
        );
        return courseClassKey === targetKey;
      });
    },
    [allCourses, entitlements]
  );

  const unlockedExamCatIds = useMemo(
    () =>
      new Set(
        entitlements
          .filter((e) => e.targetType === 'exam')
          .map((e) => e.targetId)
      ),
    [entitlements]
  );

  const pendingExamCatIds = useMemo(
    () =>
      new Set(
        payments
          .filter((p) => p.targetType === 'exam' && p.status === 'pending')
          .map((p) => p.targetId)
      ),
    [payments]
  );

  const finishAndSubmitExam = useCallback(async () => {
    if (!activeExam || !examinee || submittingExam || finishedResult) return;
    setSubmittingExam(true);
    setSubmitError(null);
    try {
      let obtainedMarks = 0;
      let correctCount = 0;
      let wrongCount = 0;
      const status: ExamSubmission['status'] =
        activeExam.type === 'MCQ' ? 'graded' : 'pending-review';

      if (activeExam.type === 'MCQ') {
        for (const q of activeExam.mcqQuestions || []) {
          const picked = mcqAnswers[q.id];
          if (picked === undefined) continue;
          if (picked === q.correctIndex) {
            obtainedMarks += q.marks || 1;
            correctCount += 1;
          } else {
            wrongCount += 1;
          }
        }
      }

      const submission = await submitExamAttempt({
        examId: activeExam.id,
        examTitle: activeExam.title,
        examType: activeExam.type,
        categoryId: activeExam.categoryId,
        studentClass: activeExam.studentClass,
        subject: activeExam.subject,
        isPaid: activeExam.isPaid,
        userId: user?.uid || '',
        regNo: examinee.regNo,
        admissionRoll: examinee.admissionRoll || '',
        studentName: examinee.studentName,
        mcqAnswers: activeExam.type === 'MCQ' ? mcqAnswers : {},
        cqAnswers: activeExam.type === 'CQ' ? cqAnswers : {},
        cqPhotos: activeExam.type === 'CQ' ? cqPhotos : {},
        cqQuestionsSnapshot:
          activeExam.type === 'CQ' ? activeExam.cqQuestions || [] : [],
        cqPhotoBase64: '',
        obtainedMarks,
        totalMarks: activeExam.totalMarks,
        correctCount,
        wrongCount,
        status,
        feedback: '',
      });

      setFinishedResult(submission);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'সাবমিট করা যায়নি।');
    } finally {
      setSubmittingExam(false);
    }
  }, [activeExam, cqAnswers, cqPhotos, examinee, finishedResult, mcqAnswers, submittingExam, user?.uid]);

  // Countdown timer
  useEffect(() => {
    if (!activeExam || finishedResult || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, finishedResult, secondsLeft]);

  // Auto-submit when timer hits zero
  useEffect(() => {
    if (activeExam && !finishedResult && secondsLeft === 0 && !submittingExam) {
      finishAndSubmitExam();
    }
  }, [activeExam, finishAndSubmitExam, finishedResult, secondsLeft, submittingExam]);

  const handleOpenExam = (exam: ExamItem) => {
    if (exam.isScholarshipExam) {
      if (!user || !user.emailVerified || !profile) {
        onNavigate('portal');
        return;
      }
      if (!unlockedExamCatIds.has(exam.id)) {
        const hasDiscount = hasPurchasedCourseInClass(exam.studentClass);
        const payableAmount = hasDiscount
          ? Math.round(exam.price * 0.1)
          : exam.price;
        setPayScholarshipExam({ exam, payableAmount, hasCourseDiscount: hasDiscount });
        return;
      }
      setGateError(null);
      setPreviousAttempt(null);
      setGateRegNo('');
      setGateRollNo(verifiedStudent?.admissionRoll || profile?.admissionRoll || '');
      setGateExam(exam);
      return;
    }
    if (exam.isPaid) {
      if (!user || !user.emailVerified || !profile) {
        onNavigate('portal');
        return;
      }
      if (!unlockedExamCatIds.has(exam.categoryId)) {
        const cat = categories.find((c) => c.id === exam.categoryId);
        if (cat) setPayCategory(cat);
        return;
      }
    }
    setGateError(null);
    setPreviousAttempt(null);
    setGateRegNo(verifiedStudent?.regNo || profile?.regNo || '');
    setGateRollNo(verifiedStudent?.admissionRoll || profile?.admissionRoll || '');
    setGateExam(exam);
  };

  const handleOpenCourse = (group: ExamCourseGroup) => {
    const requiresRollOnly = isBelowSscClass(group.studentClass) && group.hasPaid;
    if (verifiedStudent) {
      const canReuseVerified = !requiresRollOnly || verifiedStudent.verifiedViaRoll;
      const matches = doesStudentMatchCourse({
        studentProgramId: verifiedStudent.programId,
        studentSubClass: verifiedStudent.subClass,
        courseClass: group.studentClass,
        viaRoll: verifiedStudent.verifiedViaRoll,
      });
      if (canReuseVerified && matches) {
        setActiveCourseKey(group.key);
        return;
      }
      setCourseGateGroup(group);
      setCourseGateInput(requiresRollOnly ? verifiedStudent.admissionRoll || '' : '');
      setCourseGateError(
        !canReuseVerified
          ? 'SSC এর নিচের পেইড পরীক্ষায় প্রবেশ করতে অবশ্যই অ্যাডমিশন রোল নম্বর (SSP-xxxxx) দিতে হবে — রেজিস্ট্রেশন নম্বর দিয়ে হবে না।'
          : WRONG_PROGRAM_NOTICE
      );
      return;
    }
    setCourseGateGroup(group);
    setCourseGateInput(
      requiresRollOnly
        ? profile?.admissionRoll || ''
        : profile?.regNo || profile?.admissionRoll || ''
    );
    setCourseGateError(null);
  };

  const handleVerifyCourseAccess = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseGateGroup) return;
    const requiresRollOnly =
      isBelowSscClass(courseGateGroup.studentClass) && courseGateGroup.hasPaid;
    setCourseGateError(null);
    setCourseGateBusy(true);
    try {
      const check = await verifyStudentAccessForCourse({
        idInput: courseGateInput,
        courseClass: courseGateGroup.studentClass,
        requireRollOnly: requiresRollOnly,
      });
      if (!check.valid || !check.student) {
        setCourseGateError(
          check.message ||
            (requiresRollOnly
              ? 'অ্যাডমিশন রোল নম্বর ডাটাবেজে পাওয়া যায়নি।'
              : 'রেজিস্ট্রেশন বা রোল নম্বর ডাটাবেজে পাওয়া যায়নি।')
        );
        return;
      }
      setVerifiedStudent(check.student);
      setActiveCourseKey(courseGateGroup.key);
      setCourseGateGroup(null);
      setCourseGateInput('');
      setCourseGateError(null);
    } finally {
      setCourseGateBusy(false);
    }
  };

  const handleStartExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!gateExam) return;
    setGateError(null);
    setGateBusy(true);

    try {
      setPreviousAttempt(null);
      const cleanedReg = gateRegNo.trim().toUpperCase();
      const cleanedRoll = gateRollNo.trim().toUpperCase();

      if (gateExam.isScholarshipExam) {
        if (!cleanedRoll) {
          setGateError('পরীক্ষা দিতে হলে আপনার Admission Roll নম্বর (যেমন: SSP-63245) লিখুন।');
          return;
        }
        const rollAccess = await verifyStudentAccessForCourse({
          idInput: cleanedRoll,
          courseClass: gateExam.studentClass,
          requireRollOnly: true,
        });
        if (!rollAccess.valid || !rollAccess.student) {
          setGateError(
            rollAccess.message || 'এই Admission Roll নম্বরটি ডাটাবেজে পাওয়া যায়নি।'
          );
          return;
        }
        const existingSchAttempt = await checkExistingExamAttempt({
          examId: gateExam.id,
          regNo: rollAccess.student.regNo,
          rollNo: cleanedRoll,
        });
        if (existingSchAttempt) {
          setPreviousAttempt(existingSchAttempt);
          return;
        }
        setExaminee({
          regNo: rollAccess.student.regNo,
          studentName: rollAccess.student.studentName || profile?.studentName || cleanedRoll,
          admissionRoll: cleanedRoll,
        });
        setMcqAnswers({});
        setCqAnswers({});
        setCqPhotos({});
        setCqPhotoInfos({});
        setFinishedResult(null);
        setSubmitError(null);
        setSecondsLeft(gateExam.durationMinutes * 60);
        setActiveExam(gateExam);
        setGateExam(null);
        return;
      }

      if (!cleanedReg) {
        setGateError('আপনার রেজিস্ট্রেশন নম্বর (যেমন: REG-2034567) লিখুন।');
        return;
      }

      if (gateExam.isPaid) {
        if (!cleanedRoll) {
          setGateError('পেইড পরীক্ষা দিতে হলে অবশ্যই Admission Roll নম্বর দিতে হবে।');
          return;
        }
        const rollCheck = await verifyAdmissionRollForPaidExam({
          regNo: cleanedReg,
          rollNo: cleanedRoll,
        });
        if (!rollCheck.valid) {
          setGateError(rollCheck.message || 'Admission Roll যাচাই করা যায়নি।');
          return;
        }
        const matchesPaid = doesStudentMatchCourse({
          studentProgramId: rollCheck.programId,
          studentSubClass: rollCheck.subClass,
          courseClass: gateExam.studentClass,
          viaRoll: true,
        });
        if (!matchesPaid) {
          setGateError(WRONG_PROGRAM_NOTICE);
          return;
        }

        const existingPaidAttempt = await checkExistingExamAttempt({
          examId: gateExam.id,
          regNo: cleanedReg,
          rollNo: cleanedRoll,
        });
        if (existingPaidAttempt) {
          setPreviousAttempt(existingPaidAttempt);
          return;
        }

        setExaminee({
          regNo: cleanedReg,
          studentName: rollCheck.studentName || profile?.studentName || cleanedReg,
          admissionRoll: cleanedRoll,
        });
      } else {
        const regCheck = await verifyRegistrationFromFirestore(cleanedReg);
        if (!regCheck.found || !regCheck.registration) {
          setGateError(
            `রেজিস্ট্রেশন নম্বর "${cleanedReg}" পাওয়া যায়নি। হোম পেজ থেকে আগে রেজিস্ট্রেশন করুন।`
          );
          return;
        }
        const matchesFree = doesStudentMatchCourse({
          studentProgramId: regCheck.registration.programId,
          studentSubClass: regCheck.existingAdmission?.subClass,
          courseClass: gateExam.studentClass,
          viaRoll: false,
        });
        if (!matchesFree) {
          setGateError(WRONG_PROGRAM_NOTICE);
          return;
        }

        const confirmedRoll =
          regCheck.existingAdmission?.status === 'Confirmed' &&
          regCheck.existingAdmission?.rollNo &&
          regCheck.existingAdmission.rollNo !== 'PENDING'
            ? regCheck.existingAdmission.rollNo.trim().toUpperCase()
            : cleanedRoll || verifiedStudent?.admissionRoll || '';

        const existingFreeAttempt = await checkExistingExamAttempt({
          examId: gateExam.id,
          regNo: cleanedReg,
          rollNo: confirmedRoll || undefined,
        });
        if (existingFreeAttempt) {
          setPreviousAttempt(existingFreeAttempt);
          return;
        }

        setExaminee({
          regNo: cleanedReg,
          studentName: regCheck.registration.studentName,
          admissionRoll: confirmedRoll || undefined,
        });
      }

      setMcqAnswers({});
      setCqAnswers({});
      setCqPhotos({});
      setCqPhotoInfos({});
      setFinishedResult(null);
      setSubmitError(null);
      setSecondsLeft(gateExam.durationMinutes * 60);
      setActiveExam(gateExam);
      setGateExam(null);
    } finally {
      setGateBusy(false);
    }
  };

  const handleCqPhotoUploadForQuestion = async (
    cqId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSubmitError(null);
    try {
      const compressed = await compressImageToMax60KB(file);
      setCqPhotos((prev) => ({ ...prev, [cqId]: compressed.dataUrl }));
      setCqPhotoInfos((prev) => ({
        ...prev,
        [cqId]: `${(compressed.sizeBytes / 1024).toFixed(1)} KB${
          compressed.wasResized ? ' (অটো রিসাইজড)' : ''
        }`,
      }));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
    }
  };

  // Build interactive Class cards dynamically for Exam Categories section
  const classSummaries = useMemo(() => {
    const ordered: Exclude<AcademicClass, 'All'>[] = [
      'Class 6',
      'Class 7',
      'Class 8',
      'SSC',
      'HSC',
      'Undergraduate',
    ];
    const descriptions: Record<Exclude<AcademicClass, 'All'>, string> = {
      'Class 6': 'ষষ্ঠ শ্রেণির গণিত, ইংরেজি ও বিজ্ঞান পরীক্ষা',
      'Class 7': 'সপ্তম শ্রেণির গণিত, ইংরেজি ও বিজ্ঞান পরীক্ষা',
      'Class 8': 'অষ্টম শ্রেণির গণিত, ইংরেজি ও বিজ্ঞান পরীক্ষা',
      SSC: 'এসএসসি পর্যায়ের বিষয়ভিত্তিক MCQ ও CQ পরীক্ষা',
      HSC: 'এইচএসসি পর্যায়ের বিষয়ভিত্তিক MCQ ও CQ পরীক্ষা',
      Undergraduate: 'অনার্স / স্নাতক পর্যায়ের বিষয়ভিত্তিক পরীক্ষা',
    };
    const classesWithData = new Set<string>(['SSC', 'HSC']);
    categories.forEach((c) => {
      if (c.studentClass !== 'All') classesWithData.add(c.studentClass);
    });
    regularExams.forEach((ex) => {
      if (ex.studentClass !== 'All') classesWithData.add(ex.studentClass);
    });
    return ordered
      .filter((cls) => classesWithData.has(cls))
      .map((cls) => {
        const clsExams = regularExams.filter(
          (ex) => ex.studentClass === cls || ex.studentClass === 'All'
        );
        const subjectSet = new Set(
          clsExams.map((ex) => (ex.subject || 'General').trim().toLowerCase())
        );
        return {
          studentClass: cls,
          label:
            cls === 'SSC' || cls === 'HSC'
              ? `${cls} Program`
              : cls === 'Undergraduate'
              ? 'Undergraduate'
              : 'Below SSC',
          description: descriptions[cls],
          subjectCount: subjectSet.size,
          examCount: clsExams.length,
        };
      });
  }, [categories, regularExams]);

  const visibleExams = useMemo(
    () =>
      regularExams.filter((ex) => {
        if (
          selectedClass !== 'All' &&
          ex.studentClass !== selectedClass &&
          ex.studentClass !== 'All'
        ) {
          return false;
        }
        if (selectedCategoryId !== 'all' && ex.categoryId !== selectedCategoryId) {
          return false;
        }
        return true;
      }),
    [regularExams, selectedClass, selectedCategoryId]
  );

  // Group published exams into unique course cards (e.g., SSC · Physics, SSC · Chemistry)
  const courseGroups = useMemo<ExamCourseGroup[]>(() => {
    const map = new Map<string, ExamCourseGroup>();
    for (const ex of visibleExams) {
      const subjectClean = (ex.subject || 'General').trim();
      const key = `${ex.studentClass}::${subjectClean.toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.exams.push(ex);
        if (ex.type === 'MCQ') existing.mcqCount += 1;
        else existing.cqCount += 1;
        if (ex.isPaid) existing.hasPaid = true;
        else existing.hasFree = true;
      } else {
        const matchedCat = categories.find(
          (c) =>
            c.id === ex.categoryId ||
            (c.studentClass === ex.studentClass &&
              c.subject.trim().toLowerCase() === subjectClean.toLowerCase())
        );
        const title =
          matchedCat?.name ||
          (ex.studentClass === 'All'
            ? subjectClean
            : `${ex.studentClass} ${subjectClean}`);
        map.set(key, {
          key,
          studentClass: ex.studentClass,
          subject: subjectClean,
          programKey: normalizeProgramKey(ex.studentClass),
          title,
          subtitle: matchedCat?.description || `${subjectClean} বিষয়ের পাবলিস্টকৃত পরীক্ষা`,
          exams: [ex],
          mcqCount: ex.type === 'MCQ' ? 1 : 0,
          cqCount: ex.type === 'CQ' ? 1 : 0,
          hasFree: !ex.isPaid,
          hasPaid: ex.isPaid,
          category: matchedCat,
        });
      }
    }
    return Array.from(map.values());
  }, [categories, visibleExams]);

  const activeCourseGroup = useMemo(
    () => (activeCourseKey ? courseGroups.find((g) => g.key === activeCourseKey) || null : null),
    [activeCourseKey, courseGroups]
  );

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  /* ==================== ACTIVE EXAM RUNNER VIEW ==================== */
  if (activeExam && examinee) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] pb-20">
        {/* Sticky Exam Header */}
        <div className="sticky top-16 z-30 border-b border-[#E2E6EC] bg-[#0B1220] text-white">
          <div className="mx-auto max-w-4xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold truncate">
                {activeExam.title}
              </p>
              <p className="text-[11px] text-[#94A3B8] font-mono-num">
                {examinee.studentName} · Reg: {examinee.regNo}
                {examinee.admissionRoll ? ` · Roll: ${examinee.admissionRoll}` : ''}
              </p>
            </div>
            {!finishedResult && (
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-num text-sm font-bold ${
                    secondsLeft <= 60 ? 'bg-red-600 text-white' : 'bg-[#D99A26] text-[#0B1220]'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {formatTimer(secondsLeft)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 pt-8 space-y-6">
          {finishedResult ? (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#E2E6EC] bg-white p-6 sm:p-8 text-center space-y-3">
                <div
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                    finishedResult.status === 'graded'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {finishedResult.status === 'graded' ? (
                    <CheckCircle2 className="h-7 w-7" />
                  ) : (
                    <Clock className="h-7 w-7" />
                  )}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
                  {finishedResult.status === 'graded'
                    ? `Score: ${finishedResult.obtainedMarks} / ${finishedResult.totalMarks}`
                    : 'CQ Answer Submitted'}
                </h2>
                <p className="font-bn text-sm text-[#475569]">
                  {finishedResult.status === 'graded'
                    ? `সঠিক উত্তর: ${finishedResult.correctCount || 0}টি · ভুল উত্তর: ${
                        finishedResult.wrongCount || 0
                      }টি`
                    : "আপনার লিখিত উত্তর সফলভাবে জমা হয়েছে। Admin খাতা মূল্যায়ন করলে Student's Profile-এ আপনার প্রাপ্ত নম্বর ও মন্তব্য দেখতে পাবেন।"}
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExam(null);
                      setFinishedResult(null);
                    }}
                    className="rounded-md bg-[#0B1220] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E293B]"
                  >
                    Back to Exam Hub
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={() => onNavigate('portal')}
                      className="rounded-md border border-[#CBD5E1] bg-white px-5 py-2 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
                    >
                      View in Student&apos;s Profile
                    </button>
                  )}
                </div>
              </div>

              {/* Instant MCQ Answer Review */}
              {activeExam.type === 'MCQ' && (activeExam.mcqQuestions || []).length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                    Answer Sheet Review (সঠিক উত্তর পর্যালোচনা)
                  </h3>
                  {(activeExam.mcqQuestions || []).map((q, idx) => {
                    const picked = mcqAnswers[q.id];
                    const isCorrect = picked === q.correctIndex;
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#E2E6EC] bg-white p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-bn text-sm sm:text-base font-semibold text-[#0B1220]">
                            {idx + 1}. {q.question}
                          </p>
                          {isCorrect ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm font-bn">
                          {q.options.map((opt, oi) => {
                            const isAns = oi === q.correctIndex;
                            const isPickedWrong = oi === picked && !isAns;
                            return (
                              <div
                                key={`${q.id}-opt-${oi}`}
                                className={`rounded-lg border px-3 py-2 ${
                                  isAns
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                                    : isPickedWrong
                                    ? 'border-red-300 bg-red-50 text-red-900'
                                    : 'border-[#E2E6EC] text-[#475569]'
                                }`}
                              >
                                {opt} {isAns ? '✓' : isPickedWrong ? '(আপনার উত্তর)' : ''}
                              </div>
                            );
                          })}
                        </div>
                        {q.explanation && (
                          <p className="rounded-lg bg-[#FDF6E7] px-3 py-2 font-bn text-xs text-[#334155]">
                            <strong>ব্যাখ্যা:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {activeExam.type === 'MCQ' ? (
                (activeExam.mcqQuestions || []).map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#E2E6EC] bg-white p-5 space-y-3"
                  >
                    <p className="font-bn text-sm sm:text-base font-semibold text-[#0B1220]">
                      <span className="font-mono-num text-[#A66E12] mr-1.5">
                        {idx + 1}.
                      </span>
                      {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oi) => {
                        const selected = mcqAnswers[q.id] === oi;
                        return (
                          <button
                            key={`${q.id}-choice-${oi}`}
                            type="button"
                            onClick={() =>
                              setMcqAnswers((prev) => ({ ...prev, [q.id]: oi }))
                            }
                            className={`rounded-lg border px-3.5 py-2.5 text-left font-bn text-sm transition-colors ${
                              selected
                                ? 'border-[#0B1220] bg-[#0B1220] text-white font-medium'
                                : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8F9FB]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="space-y-5">
                  {/* Mandatory Notice at start of CQ exam */}
                  <div className="rounded-xl border-2 border-[#D99A26]/60 bg-[#FDF6E7] p-4 sm:p-5 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-[#A66E12] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#A66E12]">
                        গুরুত্বপূর্ণ নির্দেশনা (CQ Exam Notice)
                      </p>
                      <p className="font-bn text-sm sm:text-[15px] font-semibold text-[#0B1220] leading-relaxed">
                        {(() => {
                          const modes = (activeExam.cqQuestions || []).map(
                            (q) => q.answerMode || 'both'
                          );
                          const allText = modes.length > 0 && modes.every((m) => m === 'text');
                          const allPhoto = modes.length > 0 && modes.every((m) => m === 'photo');
                          if (allText) {
                            return 'প্রতিটি প্রশ্নের উত্তর সরাসরি নিচের নির্ধারিত ঘরে টাইপ করে সাবমিট করুন।';
                          }
                          if (allPhoto) {
                            return 'প্রতিটি CQ প্রশ্নের উত্তর পৃথক এক পৃষ্ঠায় লিখে প্রতিটি প্রশ্নের বিপরীতে একটি করে পরিষ্কার ছবি আপলোড করতে হবে।';
                          }
                          return 'প্রতিটি প্রশ্নের নিচে দেওয়া নির্দেশনা অনুযায়ী উত্তর টাইপ করে লিখুন অথবা খাতায় লিখে পরিষ্কার ছবি আপলোড করুন।';
                        })()}
                      </p>
                    </div>
                  </div>

                  {(activeExam.cqQuestions || []).map((cq, idx) => {
                    const photo = cqPhotos[cq.id];
                    const info = cqPhotoInfos[cq.id];
                    const mode = cq.answerMode || 'both';
                    const showText = mode === 'text' || mode === 'both';
                    const showPhoto = mode === 'photo' || mode === 'both';
                    return (
                      <div
                        key={cq.id}
                        className="rounded-xl border border-[#E2E6EC] bg-white p-5 space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="font-bn text-sm sm:text-base font-semibold text-[#0B1220]">
                              প্রশ্ন {idx + 1}: {cq.prompt}
                            </p>
                            <p className="font-bn text-[11px] font-medium text-[#64748B]">
                              {mode === 'text'
                                ? 'উত্তরের ধরন: এইখানে টাইপ করে লিখুন'
                                : mode === 'photo'
                                ? 'উত্তরের ধরন: খাতায় লিখে ছবি আপলোড করুন'
                                : 'উত্তরের ধরন: লিখে অথবা খাতায় লিখে ছবি আপলোড করুন'}
                            </p>
                          </div>
                          <span className="font-mono-num text-xs font-semibold text-[#A66E12] shrink-0">
                            {cq.marks} Marks
                          </span>
                        </div>
                        {cq.subQuestions && (
                          <p className="font-bn text-xs text-[#475569] whitespace-pre-line bg-[#F8F9FB] rounded-lg p-3 border border-[#E2E6EC]">
                            {cq.subQuestions}
                          </p>
                        )}
                        {showText && (
                          <textarea
                            rows={mode === 'text' ? 5 : 3}
                            value={cqAnswers[cq.id] || ''}
                            onChange={(e) =>
                              setCqAnswers((prev) => ({ ...prev, [cq.id]: e.target.value }))
                            }
                            placeholder={
                              mode === 'text'
                                ? `প্রশ্ন ${idx + 1}-এর সম্পূর্ণ উত্তর এখানে লিখুন...`
                                : 'প্রয়োজনে এখানে সংক্ষিপ্ত লিখিত উত্তর বা নোট লিখুন (ঐচ্ছিক)...'
                            }
                            className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-bn text-sm focus:border-[#0B1220] focus:outline-none"
                          />
                        )}

                        {showPhoto && (
                          <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8F9FB] p-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-bn text-xs font-semibold text-[#0B1220]">
                                  প্রশ্ন {idx + 1}-এর উত্তরপত্রের ছবি আপলোড করুন
                                </p>
                                <p className="font-bn text-[11px] text-[#64748B]">
                                  স্বয়ংক্রিয়ভাবে ৬০ কেবির মধ্যে কমপ্রেস হবে (JPG/PNG/WEBP)।
                                </p>
                              </div>
                              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B]">
                                <ImagePlus className="h-3.5 w-3.5 text-[#D99A26]" />
                                {photo ? 'Change Photo' : 'Upload Photo'}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={(e) => handleCqPhotoUploadForQuestion(cq.id, e)}
                                  className="sr-only"
                                />
                              </label>
                            </div>
                            {photo && (
                              <div className="flex items-start gap-3 pt-1">
                                <img
                                  src={photo}
                                  alt={`Question ${idx + 1} answer sheet`}
                                  className="max-h-44 w-auto rounded border border-[#CBD5E1] bg-white"
                                />
                                <div className="text-xs space-y-1">
                                  <p className="text-emerald-700 font-medium">{info}</p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCqPhotos((prev) => {
                                        const next = { ...prev };
                                        delete next[cq.id];
                                        return next;
                                      });
                                      setCqPhotoInfos((prev) => {
                                        const next = { ...prev };
                                        delete next[cq.id];
                                        return next;
                                      });
                                    }}
                                    className="text-red-700 hover:underline font-medium"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {submitError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-bn text-red-900">
                  {submitError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white p-4">
                <p className="font-bn text-xs text-[#64748B]">
                  সাবমিট করার পর উত্তর পরিবর্তন করা যাবে না।
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveExam(null)}
                    className="rounded-md border border-[#CBD5E1] px-4 py-2 text-sm text-[#475569] hover:bg-[#F8F9FB]"
                  >
                    Exit
                  </button>
                  <button
                    type="button"
                    disabled={submittingExam}
                    onClick={finishAndSubmitExam}
                    className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                  >
                    {submittingExam ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      'Submit Exam'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==================== EXAM HUB CATALOG VIEW ==================== */
  return (
    <div className="pb-16">
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#A66E12]">
                Exam Hub · MCQ &amp; CQ · {SITE_INFO.shortName}
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220] text-balance">
                Online Exam Hub
              </h1>
              <p className="mt-3 font-bn text-base leading-relaxed text-[#475569] max-w-xl">
                ফ্রি পরীক্ষায় কেবল রেজিস্ট্রেশন নম্বর দিয়েই অংশ নেওয়া যাবে। পেইড পরীক্ষার ক্ষেত্রে শ্রেণি ও বিষয় নির্বাচন করে পেমেন্ট অনুমোদিত হওয়ার পর অ্যাডমিশন রোল দিয়ে পরীক্ষা শুরু করতে হবে।
              </p>
            </div>
            <div className="lg:col-span-7">
              <PaidExamFlowAnimation />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8 space-y-10">
        {/* Exam Categories — Class Selection Cards */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#0B1220]">
              Exam Categories
            </h2>
            {!user && (
              <button
                type="button"
                onClick={() => onNavigate('portal')}
                className="rounded-md border border-[#D99A26]/60 bg-[#FDF6E7] px-4 py-2 text-xs font-semibold text-[#92600A] hover:bg-[#FBEAC6]"
              >
                Login to Student&apos;s Profile (পেইড পরীক্ষার জন্য)
              </button>
            )}
          </div>
          {loading ? (
            <div className="py-8 text-sm text-[#64748B] flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading classes...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {classSummaries.map((clsItem) => {
                const selected = selectedClass === clsItem.studentClass;
                return (
                  <button
                    key={clsItem.studentClass}
                    type="button"
                    onClick={() => {
                      setSelectedClass((prev) =>
                        prev === clsItem.studentClass ? 'All' : clsItem.studentClass
                      );
                      setSelectedCategoryId('all');
                      setActiveCourseKey(null);
                    }}
                    className={`text-left rounded-xl border bg-white p-6 flex flex-col justify-between gap-4 transition-all hover:border-[#0B1220]/40 ${
                      selected
                        ? 'border-[#0B1220] ring-1 ring-[#0B1220]'
                        : 'border-[#E2E6EC]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#A66E12]">
                          {clsItem.label}
                        </span>
                        {selected && (
                          <span className="rounded bg-[#0B1220] px-2 py-0.5 text-[10px] font-semibold text-[#D99A26]">
                            Selected
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#0B1220]">
                        {clsItem.studentClass}
                      </h3>
                      <p className="font-bn text-xs text-[#64748B] leading-relaxed">
                        {clsItem.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#E2E6EC] pt-3">
                      <span className="font-bn text-xs text-[#475569]">
                        <strong className="font-mono-num text-[#0B1220]">
                          {clsItem.subjectCount}
                        </strong>
                        টি বিষয় ·{' '}
                        <strong className="font-mono-num text-[#0B1220]">
                          {clsItem.examCount}
                        </strong>
                        টি পরীক্ষা
                      </span>
                      <span className="text-xs font-semibold text-[#0B1220]">
                        {selected ? 'Show All' : 'Select →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Available Exams — Course Cards first, Published Exams inside after Reg/Roll verification */}
        <div className="space-y-4">
          {!activeCourseGroup ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6EC] pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#0B1220] flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-[#A66E12]" />
                    Available Exams
                    {selectedClass !== 'All' ? ` — ${selectedClass}` : ''} ({courseGroups.length})
                  </h2>
                  {selectedClass !== 'All' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClass('All');
                        setSelectedCategoryId('all');
                        setActiveCourseKey(null);
                      }}
                      className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1220] hover:bg-[#F1F5F9]"
                    >
                      Show All Classes
                    </button>
                  )}
                </div>
                {verifiedStudent && (
                  <div className="flex items-center gap-2 text-xs text-[#475569]">
                    <span className="font-bn">
                      যাচাইকৃত:{' '}
                      <strong className="font-mono-num text-[#0B1220]">
                        {verifiedStudent.regNo}
                      </strong>
                      {verifiedStudent.admissionRoll ? (
                        <span className="font-mono-num text-[#0B1220]">
                          {' '}
                          · {verifiedStudent.admissionRoll}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => setVerifiedStudent(null)}
                      className="rounded-md border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#0B1220] hover:bg-[#F1F5F9]"
                    >
                      Change ID
                    </button>
                  </div>
                )}
              </div>

              {loading ? (
                <div className="py-8 text-sm text-[#64748B] flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading exams...
                </div>
              ) : courseGroups.length === 0 ? (
                <p className="font-bn text-sm text-[#64748B] py-8">
                  এই ক্যাটাগরিতে এখনো কোনো পরীক্ষা পাবলিস্ট করা হয়নি।
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {courseGroups.map((group) => {
                    const requiresRollOnly =
                      isBelowSscClass(group.studentClass) && group.hasPaid;
                    const isVerifiedForProgram =
                      verifiedStudent !== null &&
                      (!requiresRollOnly || verifiedStudent.verifiedViaRoll) &&
                      doesStudentMatchCourse({
                        studentProgramId: verifiedStudent.programId,
                        studentSubClass: verifiedStudent.subClass,
                        courseClass: group.studentClass,
                        viaRoll: verifiedStudent.verifiedViaRoll,
                      });
                    const paidCat = group.category?.isPaid ? group.category : undefined;
                    const isCatUnlocked = !paidCat || unlockedExamCatIds.has(paidCat.id);
                    const isCatPending = paidCat ? pendingExamCatIds.has(paidCat.id) : false;
                    return (
                      <div
                        key={group.key}
                        className="rounded-xl border border-[#E2E6EC] bg-white p-6 flex flex-col justify-between gap-4 hover:border-[#0B1220]/30 transition-colors"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-[#64748B]">
                              {group.studentClass} · <strong>{group.subject}</strong>
                            </span>
                            <div className="flex items-center gap-1.5">
                              {group.hasFree && !group.hasPaid && (
                                <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                  Free
                                </span>
                              )}
                              {group.hasPaid && isCatUnlocked && (
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                  <Unlock className="h-3 w-3" /> Unlocked
                                </span>
                              )}
                              {group.hasPaid && !isCatUnlocked && !group.hasFree && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] border border-[#D99A26]/50 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#A66E12]">
                                  <Lock className="h-3 w-3" /> Paid
                                  {paidCat ? ` · ৳${paidCat.price}` : ''}
                                </span>
                              )}
                              {group.hasFree && group.hasPaid && !isCatUnlocked && (
                                <span className="rounded bg-[#FDF6E7] border border-[#D99A26]/50 px-2 py-0.5 text-[11px] font-semibold text-[#A66E12]">
                                  Free &amp; Paid
                                </span>
                              )}
                            </div>
                          </div>
                          <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                            {group.title}
                          </h3>
                          <p className="font-bn text-xs font-medium text-[#A66E12]">
                            পাবলিস্টকৃত মোট {group.exams.length}টি পরীক্ষা
                          </p>
                          <p className="font-mono-num text-xs text-[#64748B]">
                            {group.exams.length}{' '}
                            {group.exams.length === 1 ? 'Exam' : 'Exams'}
                            {group.mcqCount > 0 ? ` · ${group.mcqCount} MCQ` : ''}
                            {group.cqCount > 0 ? ` · ${group.cqCount} CQ` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenCourse(group)}
                            className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] transition-colors"
                          >
                            {isVerifiedForProgram ? (
                              <>
                                <PlayCircle className="h-4 w-4 text-[#D99A26]" />
                                View Exams
                              </>
                            ) : (
                              <>
                                <PlayCircle className="h-4 w-4 text-[#D99A26]" />
                                Enter Course
                              </>
                            )}
                          </button>
                          {paidCat && !isCatUnlocked && (
                            isCatPending ? (
                              <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs font-medium text-amber-800">
                                Pending
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!user || !user.emailVerified || !profile) {
                                    onNavigate('portal');
                                    return;
                                  }
                                  setPayCategory(paidCat);
                                }}
                                className="rounded-md border border-[#D99A26]/60 bg-[#FDF6E7] px-3.5 py-2.5 font-mono-num text-xs font-semibold text-[#92600A] hover:bg-[#FBEAC6]"
                              >
                                Buy ৳{paidCat.price}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveCourseKey(null)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#F1F5F9]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Courses
                  </button>
                  <h2 className="font-display text-2xl font-semibold text-[#0B1220] flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-[#A66E12]" />
                    {activeCourseGroup.title} ({activeCourseGroup.exams.length})
                  </h2>
                </div>
                {verifiedStudent && (
                  <div className="flex items-center gap-2 text-xs text-[#475569]">
                    <span className="font-bn">
                      <strong className="text-[#0B1220]">{verifiedStudent.studentName}</strong> ·{' '}
                      <span className="font-mono-num">Reg: {verifiedStudent.regNo}</span>
                      {verifiedStudent.admissionRoll ? (
                        <span className="font-mono-num">
                          {' '}
                          · Roll: {verifiedStudent.admissionRoll}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVerifiedStudent(null);
                        setActiveCourseKey(null);
                      }}
                      className="rounded-md border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#0B1220] hover:bg-[#F1F5F9]"
                    >
                      Change ID
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {activeCourseGroup.exams.map((exam) => {
                  const isUnlocked = !exam.isPaid || unlockedExamCatIds.has(exam.categoryId);
                  const mySubmission = userSubmissions.find((s) => s.examId === exam.id);
                  return (
                    <div
                      key={exam.id}
                      className="rounded-xl border border-[#E2E6EC] bg-white p-6 flex flex-col justify-between gap-4 hover:border-[#0B1220]/30 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-[#64748B]">
                            {exam.studentClass} · {exam.subject} · <strong>{exam.type}</strong>
                          </span>
                          <div className="flex items-center gap-1.5">
                            {mySubmission && (
                              <span className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-blue-800">
                                {mySubmission.status === 'graded'
                                  ? `Done: ${mySubmission.obtainedMarks}/${mySubmission.totalMarks}`
                                  : 'Submitted'}
                              </span>
                            )}
                            {exam.isPaid ? (
                              isUnlocked ? (
                                <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                  Unlocked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] border border-[#D99A26]/50 px-2 py-0.5 text-[11px] font-semibold text-[#A66E12]">
                                  <Lock className="h-3 w-3" /> Paid
                                </span>
                              )
                            ) : (
                              <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                Free
                              </span>
                            )}
                          </div>
                        </div>
                        <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                          {exam.title}
                        </h3>
                        <p className="font-bn text-xs font-medium text-[#A66E12]">
                          {exam.bnTitle}
                        </p>
                        <p className="font-mono-num text-xs text-[#64748B]">
                          {exam.durationMinutes} min · {exam.totalMarks} marks ·{' '}
                          {exam.type === 'MCQ'
                            ? `${exam.mcqQuestions?.length || 0} MCQs`
                            : `${exam.cqQuestions?.length || 0} CQs`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenExam(exam)}
                        className={`w-full inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
                          mySubmission
                            ? 'border border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100'
                            : isUnlocked
                            ? 'bg-[#0B1220] text-white hover:bg-[#1E293B]'
                            : 'border border-[#D99A26]/60 bg-[#FDF6E7] text-[#92600A] hover:bg-[#FBEAC6]'
                        }`}
                      >
                        {mySubmission ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-blue-700" />
                            View Previous Score
                          </>
                        ) : isUnlocked ? (
                          <>
                            <PlayCircle className="h-4 w-4 text-[#D99A26]" />
                            Start Exam
                          </>
                        ) : (
                          <>
                            <Lock className="h-4 w-4" />
                            Unlock Subject Course
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Conditional Exam for Scholarship Section (Admin ON/OFF Controlled) */}
        {scholarshipExamEnabled && scholarshipExams.length > 0 && (
          <div className="space-y-4 rounded-2xl border-2 border-[#C59B27]/60 bg-gradient-to-br from-[#FDFBF5] to-white p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D5A8] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-[#A66E12]" />
                  <h2 className="font-display text-2xl font-semibold text-[#0B192C]">
                    Exam for Scholarship
                  </h2>
                  <span className="rounded bg-[#0B192C] px-2 py-0.5 text-[10px] font-bold text-[#C59B27]">
                    Paid · Roll Only
                  </span>
                </div>
                <p className="font-bn text-xs text-[#475569]">
                  শুধু <strong>Admission Roll</strong> সাবমিট করে এই পরীক্ষায় অংশ নিন। আপনার ক্লাসের যেকোনো কোর্স কেনা থাকলে ফি হবে মোট ফি-এর <strong>১০%</strong>!
                </p>
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={() => onNavigate('portal')}
                  className="rounded-md bg-[#0B192C] px-3.5 py-2 text-xs font-semibold text-[#C59B27] hover:bg-[#132947]"
                >
                  Login to Buy &amp; Check Discount
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {scholarshipExams.map((exam) => {
                const isUnlocked = unlockedExamCatIds.has(exam.id);
                const isPending = pendingExamCatIds.has(exam.id);
                const hasDiscount = Boolean(user && hasPurchasedCourseInClass(exam.studentClass));
                const payable = hasDiscount ? Math.round(exam.price * 0.1) : exam.price;
                const mySub = userSubmissions.find((s) => s.examId === exam.id);
                return (
                  <div
                    key={exam.id}
                    className="rounded-xl border border-[#E2E6EC] bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[#64748B]">
                          {exam.studentClass} · <strong>{exam.subject}</strong> · {exam.type}
                        </span>
                        {isUnlocked ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            <Unlock className="h-3 w-3" /> Unlocked
                          </span>
                        ) : isPending ? (
                          <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] border border-[#D99A26]/60 px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#92600A]">
                            <Lock className="h-3 w-3" /> Paid ·{' '}
                            {hasDiscount ? (
                              <>
                                <span className="line-through text-slate-400">৳{exam.price}</span>{' '}
                                <span className="text-emerald-700">৳{payable}</span>
                              </>
                            ) : (
                              `৳${exam.price}`
                            )}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#0B1220]">
                        {exam.title}
                      </h3>
                      <p className="font-bn text-xs text-[#A66E12]">{exam.bnTitle}</p>
                      <p className="font-mono-num text-xs text-[#64748B]">
                        {exam.durationMinutes} min · {exam.totalMarks} marks
                      </p>
                      {!isUnlocked && hasDiscount && (
                        <p className="rounded bg-emerald-50 border border-emerald-200 px-2 py-1 font-bn text-[11px] font-semibold text-emerald-800">
                          ৯০% ছাড় প্রযোজ্য! (আপনার {exam.studentClass} কোর্স কেনা আছে)
                        </p>
                      )}
                    </div>

                    {isPending && !isUnlocked ? (
                      <div className="w-full rounded-md bg-amber-50 border border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-800">
                        Payment Pending Approval
                      </div>
                    ) : mySub ? (
                      <button
                        type="button"
                        onClick={() => handleOpenExam(exam)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-900 hover:bg-blue-100"
                      >
                        <CheckCircle2 className="h-4 w-4 text-blue-700" />
                        {mySub.status === 'graded'
                          ? `Score: ${mySub.obtainedMarks}/${mySub.totalMarks}`
                          : 'Submitted'}
                      </button>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => handleOpenExam(exam)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
                      >
                        <PlayCircle className="h-4 w-4 text-[#D99A26]" />
                        Start Exam (Roll Only)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenExam(exam)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#C59B27] px-4 py-2.5 text-sm font-bold text-[#0B192C] hover:bg-[#b58d21]"
                      >
                        <Lock className="h-4 w-4" />
                        {hasDiscount
                          ? `Buy Now (৳${payable} · 90% OFF)`
                          : `Buy Exam (৳${exam.price})`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="mt-12">
        <AdmissionSection
          onOpenRegister={onOpenRegister}
          onSubmitAdmission={onSubmitAdmission}
        />
      </div>

      {/* Course Access Verification Modal (Registration No OR Admission Roll) */}
      {courseGateGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setCourseGateGroup(null);
              setCourseGateError(null);
            }
          }}
        >
          <form
            onSubmit={handleVerifyCourseAccess}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E2E6EC] shadow-2xl overflow-hidden"
          >
            <div className="flex items-start justify-between border-b border-[#E2E6EC] px-6 py-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                  {courseGateGroup.title}
                </h3>
                <p className="font-bn text-xs text-[#64748B]">
                  {courseGateGroup.studentClass} · {courseGateGroup.subject} · মোট{' '}
                  {courseGateGroup.exams.length}টি পাবলিস্টকৃত পরীক্ষা
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCourseGateGroup(null);
                  setCourseGateError(null);
                }}
                className="rounded-md p-1.5 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {(() => {
                const requiresRollOnly =
                  isBelowSscClass(courseGateGroup.studentClass) &&
                  courseGateGroup.hasPaid;
                return (
                  <div>
                    <label className="mb-1 block font-bn text-xs font-medium text-[#0B1220]">
                      {requiresRollOnly
                        ? 'অ্যাডমিশন রোল নম্বর (বাধ্যতামূলক) *'
                        : 'রেজিস্ট্রেশন নম্বর অথবা অ্যাডমিশন রোল নম্বর *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={courseGateInput}
                      onChange={(e) => {
                        setCourseGateInput(e.target.value.toUpperCase());
                        if (courseGateError) setCourseGateError(null);
                      }}
                      placeholder={
                        requiresRollOnly
                          ? 'SSP-63245'
                          : 'REG-2034567 অথবা SSP-63245'
                      }
                      className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-mono-num text-sm uppercase focus:border-[#0B1220] focus:outline-none"
                    />
                    <p className="mt-1.5 font-bn text-[11px] text-[#64748B]">
                      {requiresRollOnly
                        ? 'SSC এর নিচের পেইড পরীক্ষায় কেবল অনুমোদিত অ্যাডমিশন রোল নম্বর দিয়েই প্রবেশ করা যাবে (রেজিস্ট্রেশন নম্বর দিয়ে নয়)।'
                        : 'দুটির যেকোনো একটি দিলেই যাচাই করে এই কোর্সের পরীক্ষাসমূহ দেখতে পারবেন।'}
                    </p>
                  </div>
                );
              })()}

              {courseGateError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 font-bn text-xs text-red-900 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                  <span>{courseGateError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={courseGateBusy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {courseGateBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    যাচাই করা হচ্ছে...
                  </>
                ) : (
                  'Verify & Enter Course'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pre-Exam Gate Modal (Reg No for Free / Reg No + Admission Roll for Paid) */}
      {gateExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGateExam(null);
          }}
        >
          <form
            onSubmit={handleStartExam}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E2E6EC] shadow-2xl overflow-hidden"
          >
            <div className="flex items-start justify-between border-b border-[#E2E6EC] px-6 py-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                  {gateExam.title}
                </h3>
                <p className="font-mono-num text-xs text-[#64748B]">
                  {gateExam.durationMinutes} min · {gateExam.totalMarks} marks · {gateExam.type}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGateExam(null)}
                className="rounded-md p-1.5 hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {previousAttempt ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#D99A26]/50 bg-[#FDF6E7] p-5 text-center space-y-2">
                    <CheckCircle2 className="mx-auto h-9 w-9 text-[#A66E12]" />
                    <p className="font-bn text-sm font-semibold text-[#0B1220]">
                      আপনি ইতিমধ্যেই এই পরীক্ষাটি সম্পন্ন করেছেন
                    </p>
                    <p className="font-bn text-xs text-[#475569]">
                      একই রেজিস্ট্রেশন নম্বর বা রোল দিয়ে একটি পরীক্ষা একবারের বেশি দেওয়া যাবে না।
                    </p>
                    <div className="mt-3 rounded-lg border border-[#D99A26]/40 bg-white px-4 py-3 space-y-1">
                      <p className="font-bn text-[11px] uppercase tracking-wider text-[#64748B]">
                        আপনার পূর্ববর্তী ফলাফল / পূর্ণমান
                      </p>
                      <p className="font-mono-num text-2xl font-bold text-[#0B1220]">
                        {previousAttempt.status === 'graded'
                          ? `${previousAttempt.obtainedMarks} / ${previousAttempt.totalMarks}`
                          : `পূর্ণমান: ${previousAttempt.totalMarks}`}
                      </p>
                      <p className="font-bn text-xs text-[#475569]">
                        {previousAttempt.status === 'graded'
                          ? previousAttempt.examType === 'MCQ'
                            ? `সঠিক: ${previousAttempt.correctCount || 0}টি · ভুল: ${previousAttempt.wrongCount || 0}টি`
                            : 'মূল্যায়ন সম্পন্ন হয়েছে'
                          : 'CQ খাতা মূল্যায়ন চলছে (Pending Review)'}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#64748B]">
                        Reg: {previousAttempt.regNo}
                        {previousAttempt.admissionRoll ? ` · Roll: ${previousAttempt.admissionRoll}` : ''}
                        {previousAttempt.submittedAt ? ` · ${previousAttempt.submittedAt}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviousAttempt(null);
                        setGateError(null);
                      }}
                      className="rounded-md border border-[#CBD5E1] px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#F8F9FB]"
                    >
                      Check Another ID
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGateExam(null);
                        setPreviousAttempt(null);
                      }}
                      className="rounded-md bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {!gateExam.isScholarshipExam && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                        Registration Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={gateRegNo}
                        onChange={(e) => setGateRegNo(e.target.value.toUpperCase())}
                        placeholder="REG-2034567"
                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-mono-num text-sm uppercase focus:border-[#0B1220] focus:outline-none"
                      />
                    </div>
                  )}

                  {(gateExam.isPaid || gateExam.isScholarshipExam) && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#0B1220]">
                        {gateExam.isScholarshipExam
                          ? 'Admission Roll Number (শুধু রোল নম্বর দিন) *'
                          : 'Admission Roll Number (পেইড পরীক্ষার জন্য বাধ্যতামূলক) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={gateRollNo}
                        onChange={(e) => setGateRollNo(e.target.value.toUpperCase())}
                        placeholder="SSP-63245"
                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 font-mono-num text-sm uppercase focus:border-[#0B1220] focus:outline-none"
                      />
                    </div>
                  )}

                  {gateError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-bn text-xs text-red-900 flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                      <span>{gateError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={gateBusy}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                  >
                    {gateBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Verify & Start Exam'
                    )}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Manual Payment Modal for Paid Exam Category */}
      {payCategory && user && profile && (
        <PaymentModal
          user={user}
          profile={profile}
          targetType="exam"
          targetId={payCategory.id}
          targetTitle={payCategory.name}
          studentClass={payCategory.studentClass}
          subject={payCategory.subject}
          amount={payCategory.price}
          onClose={() => setPayCategory(null)}
          onSubmitted={(payment) => {
            onPaymentSubmitted(payment);
          }}
        />
      )}

      {/* Manual Payment Modal for Exam for Scholarship */}
      {payScholarshipExam && user && profile && (
        <PaymentModal
          user={user}
          profile={profile}
          targetType="exam"
          targetId={payScholarshipExam.exam.id}
          targetTitle={`[Scholarship Exam] ${payScholarshipExam.exam.title}`}
          studentClass={payScholarshipExam.exam.studentClass}
          subject={payScholarshipExam.exam.subject}
          amount={payScholarshipExam.payableAmount}
          originalAmount={
            payScholarshipExam.hasCourseDiscount
              ? payScholarshipExam.exam.price
              : undefined
          }
          waiverPercent={payScholarshipExam.hasCourseDiscount ? 90 : undefined}
          onClose={() => setPayScholarshipExam(null)}
          onSubmitted={(payment) => {
            onPaymentSubmitted(payment);
          }}
        />
      )}
    </div>
  );
}
