export type ProgramId = 'below_ssc' | 'ssc' | 'hsc' | 'undergraduate';

export const BELOW_SSC_CLASSES = ['Class 6', 'Class 7', 'Class 8'] as const;
export type BelowSscClass = (typeof BELOW_SSC_CLASSES)[number];

export const EXAM_CLASSES = [
  'Class 6',
  'Class 7',
  'Class 8',
  'SSC',
  'HSC',
  'Undergraduate',
  'All',
] as const;
export type AcademicClass = (typeof EXAM_CLASSES)[number];

export const SUBJECTS_BY_EXAM_CLASS: Record<AcademicClass, string[]> = {
  'Class 6': ['Mathematics', 'English', 'Science'],
  'Class 7': ['Mathematics', 'English', 'Science'],
  'Class 8': ['Mathematics', 'English', 'Science'],
  SSC: ['Physics', 'Chemistry', 'Mathematics', 'English', 'Biology', 'ICT'],
  HSC: [
    'Physics 1st Paper',
    'Physics 2nd Paper',
    'Chemistry 1st Paper',
    'Chemistry 2nd Paper',
    'Biology 1st Paper',
    'Biology 2nd Paper',
    'Mathematic 1st Paper',
    'Mathematic 2nd Paper',
    'English 1st Paper',
    'English 2nd Paper',
    'ICT',
  ],
  Undergraduate: [
    'Physics Major',
    'Physics Non-Major',
    'Mathematics',
    'ICT (Compulsory)',
    'Chemistry',
  ],
  All: [
    'Mathematics',
    'English',
    'Science',
    'Physics',
    'Chemistry',
    'Biology',
    'Physics 1st Paper',
    'Physics 2nd Paper',
    'Chemistry 1st Paper',
    'Chemistry 2nd Paper',
    'Biology 1st Paper',
    'Biology 2nd Paper',
    'Mathematic 1st Paper',
    'Mathematic 2nd Paper',
    'English 1st Paper',
    'English 2nd Paper',
    'ICT',
    'Physics Major',
    'Physics Non-Major',
    'ICT (Compulsory)',
  ],
};

export const SUBJECT_LABEL_BN: Record<string, string> = {
  Mathematics: 'গণিত',
  English: 'ইংরেজি',
  Science: 'বিজ্ঞান',
};

export const REGISTRATION_PROGRAMS: Array<{
  id: ProgramId;
  title: string;
  shortLabel: string;
  bnTitle: string;
}> = [
  {
    id: 'below_ssc',
    title: 'Below SSC',
    shortLabel: 'Below SSC',
    bnTitle: 'ষষ্ঠ–অষ্টম শ্রেণি (Class 6–8)',
  },
  {
    id: 'ssc',
    title: 'SSC Program',
    shortLabel: 'SSC',
    bnTitle: 'এসএসসি প্রোগ্রাম',
  },
  {
    id: 'hsc',
    title: 'HSC Program',
    shortLabel: 'HSC',
    bnTitle: 'এইচএসসি প্রোগ্রাম',
  },
  {
    id: 'undergraduate',
    title: 'Undergraduate',
    shortLabel: 'Undergraduate',
    bnTitle: 'অনার্স / স্নাতক প্রোগ্রাম',
  },
];
export type PageView =
  | 'home'
  | 'courses'
  | 'projects'
  | 'presentations'
  | 'notes'
  | 'exams'
  | 'portal'
  | 'about'
  | 'notices'
  | 'scholarship'
  | 'mentor'
  | 'admin';

export interface MoreMenuItem {
  id: PageView;
  label: string;
  bnLabel: string;
  description: string;
}

export const MORE_MENU_ITEMS: MoreMenuItem[] = [
  {
    id: 'notes',
    label: 'Notes & Suggestion',
    bnLabel: 'নোটস ও সাজেশন',
    description: 'ক্যাটাগরি অনুযায়ী অধ্যায়ভিত্তিক নোট ও পরীক্ষার সাজেশন',
  },
  {
    id: 'courses',
    label: 'Courses',
    bnLabel: 'কোর্সসমূহ',
    description: 'SSC, HSC ও অনার্স পর্যায়ের ব্যাচভিত্তিক কোর্স ও ভর্তি',
  },
  {
    id: 'exams',
    label: 'Exam Hub',
    bnLabel: 'পরীক্ষা কেন্দ্র',
    description: 'ফ্রি ও পেইড MCQ/CQ মডেল টেস্ট, সময়সূচি ও ফলাফল',
  },
  {
    id: 'scholarship',
    label: 'Scholarship',
    bnLabel: 'শিক্ষাবৃত্তি',
    description: 'প্রতিষ্ঠানিক ও ব্যক্তিগত শিক্ষাবৃত্তি আবেদন, পেমেন্ট ও অ্যাডমিট কার্ড',
  },
];

export interface RecordedClassItem {
  id: string;
  order: number;
  title: string;
  url: string;
  addedAt: string;
}

export interface ProtectedCourseAsset {
  courseId: string;
  recordedClasses: RecordedClassItem[];
  updatedAtMs: number;
}

export interface CourseNoticeItem {
  id: string;
  courseId: string;
  courseTitle: string;
  batchName: string;
  subject?: string;
  title: string;
  contentBn: string;
  date: string;
  pinned?: boolean;
  createdByMentorId?: string;
  createdByMentorName?: string;
  pendingDelete?: boolean;
  createdAtMs: number;
}

export interface CourseItem {
  id: string;
  programId: ProgramId;
  programTitle: string;
  academicClass?: AcademicClass;
  subject?: string;
  batchName?: string;
  title: string;
  bnTitle: string;
  code: string;
  summary: string;
  bnSummary: string;
  topics: string[];
  focus: string;
  medium: string;
  isPaid?: boolean;
  price?: number;
  pinned?: boolean;
  published?: boolean;
  createdByMentorId?: string;
  createdByMentorName?: string;
  pendingDelete?: boolean;
}

export interface ProgramGroup {
  id: ProgramId;
  title: string;
  bnTitle: string;
  levelLabel: string;
  description: string;
  courses: CourseItem[];
}

export interface FormulaEntry {
  name: string;
  equation: string;
  note: string;
}

export interface StudyResource {
  id: string;
  title: string;
  bnTitle: string;
  category: 'Physics' | 'ICT' | 'Math & Chemistry';
  level: string;
  summary: string;
  formulas: FormulaEntry[];
  tipBn: string;
}

export interface ScienceConstant {
  symbol: string;
  name: string;
  value: string;
  unit: string;
  context: string;
}

export interface ScienceFact {
  id: string;
  category: 'Physics' | 'Chemistry' | 'Space & Quantum' | 'ICT';
  title: string;
  bnTitle: string;
  factBn: string;
  keyEquation?: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  bnTitle: string;
  category: 'Announcement' | 'Batch' | 'Exam' | 'Resource';
  date: string;
  contentBn: string;
  author: string;
  isIntro?: boolean;
  published?: boolean;
  pinned?: boolean;
  pdfUrl?: string;
  pdfData?: string;
  pdfName?: string;
  createdAtMs?: number;
}

export interface PresentationSlide {
  heading: string;
  bnSubheading: string;
  points: string[];
  equation?: string;
  diagram: 'light' | 'magnetism' | 'quantum' | 'generic';
}

export interface PresentationItem {
  id: string;
  title: string;
  bnTitle: string;
  topic: 'Light' | 'Magnetism' | 'Quantum' | 'Custom';
  topicBn: string;
  level: string;
  summary: string;
  date: string;
  source: 'built-in' | 'html-upload' | 'link';
  slides?: PresentationSlide[];
  htmlContent?: string;
  externalUrl?: string;
  pinned?: boolean;
  createdAtMs?: number;
}

export type NoteCategory =
  | 'Physics'
  | 'Chemistry'
  | 'Mathematics'
  | 'ICT'
  | 'Undergraduate';

export interface NoteOrSuggestionItem {
  id: string;
  kind: 'note' | 'suggestion';
  category: NoteCategory;
  title: string;
  bnTitle: string;
  level: string;
  date: string;
  summary: string;
  points: string[];
  tipBn: string;
  pdfUrl?: string;
  pdfData?: string;
  pdfName?: string;
  hasPdf?: boolean;
  isPaid?: boolean;
  price?: number;
  published?: boolean;
  createdByMentorId?: string;
  createdByMentorName?: string;
  pendingDelete?: boolean;
  createdAtMs?: number;
}

export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket';
export type PaymentTargetType = 'note' | 'exam' | 'course';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

/* ==================== SCHOLARSHIP (শিক্ষাবৃত্তি) TYPES ==================== */

export const SCHOLARSHIP_CLASSES = [
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
] as const;

export type ScholarshipClass = (typeof SCHOLARSHIP_CLASSES)[number];

export interface ScholarshipClassFee {
  institutionalFee: number;
  individualFee: number;
}

export interface ScholarshipFeeConfig {
  fees: Record<ScholarshipClass, ScholarshipClassFee>;
  updatedAtMs?: number;
}

export interface ScholarshipSchool {
  uid: string;
  authEmail: string;
  schoolCode: string; // e.g. SSP-5432
  schoolName: string;
  address: string;
  phone: string;
  email?: string;
  classFrom: ScholarshipClass;
  classTo: ScholarshipClass;
  status: 'pending' | 'approved' | 'rejected';
  createdAtMs: number;
  approvedAt?: string;
}

export interface ScholarshipSettings {
  applicationOpen: boolean;
  startDate: string;
  endDate: string;
  examDate?: string;
  updatedAtMs?: number;
}

export const SCHOLARSHIP_TYPES = [
  'Merit Scholarship (100% Tuition Waiver)',
  'Talentpool Scholarship',
  'General Scholarship',
  'Special Need-Based Stipend',
  'Excellence Scholarship (50% Tuition Waiver)',
  'Special Encouragement Award',
] as const;

export type ScholarshipTypeOption = (typeof SCHOLARSHIP_TYPES)[number];

export interface ScholarshipWinner {
  id: string;
  certificateId?: string;
  rollNo: string;
  studentName: string;
  studentClass: ScholarshipClass;
  year: string;
  scholarshipType: string;
  schoolCode?: string;
  schoolName?: string;
  photoBase64?: string;
  note?: string;
  issuedAt?: string;
  createdAtMs: number;
}

export interface CourseScholarshipWinner {
  id: string;
  certificateId?: string;
  studentClass?: string;
  courseId: string;
  courseTitle: string;
  batchName: string;
  rollNo: string;
  studentName: string;
  institution?: string;
  phone?: string;
  photoBase64?: string;
  year: string;
  scholarshipType: string;
  note?: string;
  issuedAt: string;
  createdAtMs: number;
}

export interface ScholarshipStudent {
  id: string;
  type: 'institutional' | 'individual';
  schoolUid?: string;
  schoolCode?: string;
  schoolName?: string;
  institutionName?: string; // Current institution for individual applicants
  presentAddress?: string; // Present address for individual applicants (used for exam center allocation)
  studentClass: ScholarshipClass;
  studentName: string;
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  phone: string;
  photoBase64: string;
  proofDocBase64?: string; // Required for individual class proof
  paymentMethod?: PaymentMethod;
  paymentSenderPhone?: string;
  paymentTxId?: string;
  feeAmount?: number;
  rollNo: string;
  examCenter?: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  submittedAt: string;
  createdAtMs: number;
}

export interface ScholarshipPayment {
  id: string;
  schoolUid: string;
  schoolCode: string;
  schoolName: string;
  phone: string;
  studentCount: number;
  classBreakdown: Record<string, { count: number; feePerStudent: number; subtotal: number }>;
  totalAmount: number;
  method: PaymentMethod;
  senderPhone: string;
  txId: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  createdAtMs: number;
}

export interface ScholarshipNotice {
  id: string;
  title: string;
  contentBn: string;
  date: string;
  pinned?: boolean;
  fileData?: string;
  fileName?: string;
  fileType?: string;
  fileUrl?: string;
  createdAtMs: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  studentName: string;
  regNo: string;
  phone: string;
  admissionRoll?: string;
  activeSessionId: string;
  activeDeviceInfo?: string;
  activeAtMs?: number;
  blocked?: boolean;
  createdAtMs: number;
}

export type TuitionWaiverDiscount = 25 | 50 | 75 | 100;

export interface TuitionWaiverRequest {
  id: string;
  userId: string;
  studentName: string;
  email: string;
  phone: string;
  regNo: string;
  programId: ProgramId;
  registeredClass: string;
  previousClass: string;
  previousRollNo: string;
  certificateId: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  discountPercent?: TuitionWaiverDiscount;
  rejectReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  createdAtMs: number;
}

export interface MentorProfile {
  id: string;
  userId: string;
  name: string;
  title: string;
  subject: string;
  bio: string;
  photoBase64: string;
  active: boolean;
  isDefault?: boolean;
  createdAtMs: number;
}

export interface MentorDeleteRequest {
  id: string;
  mentorId: string;
  mentorName: string;
  mentorSubject: string;
  targetType: 'exam' | 'courseNotice' | 'course' | 'note';
  targetId: string;
  targetTitle: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  reviewedAt?: string;
  createdAtMs: number;
}

export const MENTOR_SUBJECT_OPTIONS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'ICT',
  'Biology',
  'Higher Math',
] as const;

export const DEFAULT_MENTORS: MentorProfile[] = [
  {
    id: 'default-mentor-physics',
    userId: 'mentor_physics',
    name: 'Engr. Rafiqul Islam',
    title: 'Senior Mentor · Physics & Mechanics',
    subject: 'Physics',
    bio: 'Concept-driven Physics mentor specializing in board problem solving, vectors, optics, and modern physics for SSC & HSC learners.',
    photoBase64: '/assets/mentor_physics.jpg',
    active: true,
    isDefault: true,
    createdAtMs: 1700000000001,
  },
  {
    id: 'default-mentor-chemistry',
    userId: 'mentor_chemistry',
    name: 'Dr. Farhana Rahman',
    title: 'Academic Mentor · Chemistry & Lab Science',
    subject: 'Chemistry',
    bio: 'Experienced Chemistry instructor focusing on organic reaction logic, stoichiometry, and structured analytical exam preparation.',
    photoBase64: '/assets/mentor_chemistry.jpg',
    active: true,
    isDefault: true,
    createdAtMs: 1700000000002,
  },
];

export interface PaymentRequest {
  id: string;
  userId: string;
  userEmail: string;
  studentName: string;
  regNo: string;
  targetType: PaymentTargetType;
  targetId: string;
  targetTitle: string;
  studentClass?: AcademicClass;
  subject?: string;
  amount: number;
  method: PaymentMethod;
  senderPhone: string;
  txId: string;
  status: PaymentStatus;
  rejectReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  createdAtMs: number;
}

export interface UserEntitlement {
  id: string; // `${uid}__${targetType}__${targetId}`
  userId: string;
  targetType: PaymentTargetType;
  targetId: string;
  targetTitle: string;
  studentClass?: AcademicClass;
  subject?: string;
  paymentId: string;
  unlockedAtMs: number;
}

export interface ProtectedNoteAsset {
  noteId: string;
  pdfUrl?: string;
  pdfData?: string;
  pdfName?: string;
  updatedAtMs: number;
}

export interface ExamCategory {
  id: string;
  name: string;
  bnName: string;
  studentClass: AcademicClass;
  subject: string;
  isPaid: boolean;
  price: number;
  description: string;
  createdAtMs?: number;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0..3
  marks: number;
  explanation?: string;
}

export type CqAnswerMode = 'both' | 'text' | 'photo';

export interface CqQuestion {
  id: string;
  prompt: string;
  marks: number;
  subQuestions?: string;
  answerMode?: CqAnswerMode;
}

export type ExamType = 'MCQ' | 'CQ';

export interface ExamItem {
  id: string;
  title: string;
  bnTitle: string;
  categoryId: string;
  categoryName: string;
  studentClass: AcademicClass;
  subject: string;
  type: ExamType;
  isPaid: boolean;
  price: number;
  durationMinutes: number;
  totalMarks: number;
  published: boolean;
  isDemo?: boolean;
  isScholarshipExam?: boolean;
  mcqQuestions?: McqQuestion[];
  cqQuestions?: CqQuestion[];
  createdByMentorId?: string;
  createdByMentorName?: string;
  pendingDelete?: boolean;
  createdAtMs: number;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  examType: ExamType;
  categoryId: string;
  studentClass: AcademicClass;
  subject: string;
  isPaid: boolean;
  userId?: string;
  regNo: string;
  admissionRoll?: string;
  studentName: string;
  mcqAnswers?: Record<string, number>;
  cqAnswers?: Record<string, string>;
  cqPhotos?: Record<string, string>;
  cqQuestionsSnapshot?: CqQuestion[];
  cqPhotoBase64?: string;
  obtainedMarks: number;
  totalMarks: number;
  correctCount?: number;
  wrongCount?: number;
  status: 'graded' | 'pending-review';
  feedback?: string;
  submittedAt: string;
  createdAtMs: number;
}

export interface SavedRegistration {
  docId?: string;
  refId: string;
  studentName: string;
  phone: string;
  institution: string;
  programId: ProgramId;
  programTitle: string;
  subjects: string[];
  goal: string;
  submittedAt: string;
  createdAtMs?: number;
}

export type AdmissionStatus = 'Pending' | 'Confirmed';

export interface AdmissionRecord {
  docId?: string;
  rollNo: string;
  regNo: string;
  studentName: string;
  phone: string;
  institution?: string;
  programId: ProgramId;
  programTitle: string;
  subClass?: BelowSscClass;
  subjects: string[];
  email: string;
  dateOfBirth: string;
  address: string;
  admittedAt: string;
  photoBase64?: string;
  status?: AdmissionStatus;
  confirmedAt?: string;
  grade?: string;
  resultNote?: string;
  certificateIssuedAt?: string;
  createdAtMs?: number;
}

export const SITE_INFO = {
  brandName: 'Science Study Point.bd',
  shortName: 'Science Study Point (SSP)',
  tagline: 'Simplifying Science for Everyone',
  instructorName: 'Md. Nazmul Huda',
  instructorDegree: 'B.Sc. (Hons.) in Physics',
  instructorRole: 'Physics Instructor & Mentor',
  address: 'Kurigram, Bangladesh',
  whatsappDisplay: '01410727440',
  whatsappIntl: '8801410727440',
  email: 'sciencestudypointbd@gmail.com',
  facebookUrl: 'https://www.facebook.com/sciencestudypoint.bd/',
  messengerUrl: 'https://m.me/sciencestudypoint.bd',
  instructorPhoto: '/assets/aistudio/d-removebg-preview_749b217f.png',
  missionQuoteBn: [
    'বিজ্ঞান কোনো কঠিন বিষয় নয়, এটি প্রকৃতির এক সুন্দর রহস্য!',
    'এই রহস্যকে মুখস্থ করার পরিবর্তে সহজ, লজিক্যাল ও আনন্দদায়ক উপায়ে শিখতে তোমাকে স্বাগতম।',
    'পদার্থবিজ্ঞান, রসায়ন বা গণিতের ভয়কে জয় করে তোমার কাঙ্ক্ষিত লক্ষ্য অর্জনে এবং একটি শক্ত একাডেমিক ভিত্তি গড়তে আমরা সবসময় তোমার পাশে আছি।',
    'চলো, বিজ্ঞানের এই দারুণ যাত্রায় একসাথে সফলতার পথে এগিয়ে যাই!',
  ],
  missionCaptionEn:
    'Science is not a difficult subject—it is a beautiful mystery of nature. Learn it through clarity, logic, and curiosity instead of rote memorization.',
};

export const PROGRAMS: ProgramGroup[] = [
  {
    id: 'ssc',
    title: 'SSC Program',
    bnTitle: 'এসএসসি প্রোগ্রাম',
    levelLabel: 'Class 9–10 · Science Group',
    description:
      'Strong conceptual grounding in core science subjects designed to remove exam fear and build analytical problem-solving habits early.',
    courses: [
      {
        id: 'ssc-physics',
        programId: 'ssc',
        programTitle: 'SSC Program',
        title: 'Physics',
        bnTitle: 'পদার্থবিজ্ঞান',
        code: 'SSC-PHY',
        summary:
          'Step-by-step mastery of motion, force, work, energy, optics, and electricity with intuitive derivations and board-aligned problem solving.',
        bnSummary:
          'গতি, বল, কাজ-শক্তি, আলো ও তড়িতের প্রতিটি অধ্যায় সহজ যুক্তি ও গাণিতিক উদাহরণসহ শেখানো হয়।',
        topics: [
          'Physical Quantities & Measurement',
          'Motion, Force & Laws of Motion',
          'Work, Power & Energy',
          'State of Matter & Pressure',
          'Waves, Sound & Reflection/Refraction of Light',
          'Static & Current Electricity',
        ],
        focus: 'Concept clarity · Numerical drills · Creative question practice',
        medium: 'Bangla & English terminology',
      },
      {
        id: 'ssc-chemistry',
        programId: 'ssc',
        programTitle: 'SSC Program',
        title: 'Chemistry',
        bnTitle: 'রসায়ন',
        code: 'SSC-CHM',
        summary:
          'Understand atomic structure, periodic trends, chemical bonding, and reactions logically so equations become easy to balance and recall.',
        bnSummary:
          'পরমাণুর গঠন, পর্যায় সারণি ও রাসায়নিক বন্ধন বুঝে পড়লে সমীকরণ ও বিক্রিয়া মুখস্থ করার প্রয়োজন পড়ে না।',
        topics: [
          'Structure of Matter & Periodic Table',
          'Chemical Bonds & Mole Concept',
          'Chemical Reactions & Reaction Rates',
          'Chemistry & Energy',
          'Acids, Bases, Salts & Mineral Resources',
          'Introduction to Organic Chemistry',
        ],
        focus: 'Reaction logic · Mole calculations · Equation balancing',
        medium: 'Bangla & English terminology',
      },
      {
        id: 'ssc-math',
        programId: 'ssc',
        programTitle: 'SSC Program',
        title: 'Mathematics',
        bnTitle: 'গণিত',
        code: 'SSC-MTH',
        summary:
          'Build speed, accuracy, and geometric reasoning across algebra, trigonometry, mensuration, and statistics for high academic confidence.',
        bnSummary:
          'বীজগণিত, জ্যামিতি, ত্রিকোণমিতি ও পরিসংখ্যানে ধাপে ধাপে অনুশীলন ও যুক্তিনির্ভর সমাধান।',
        topics: [
          'Real Numbers, Sets & Functions',
          'Algebraic Expressions & Equations',
          'Exponents, Logarithms & Series',
          'Geometric Theorems & Constructions',
          'Trigonometric Ratios & Distance Problems',
          'Mensuration & Statistics',
        ],
        focus: 'Theorem proofs · Multi-step problem strategy · Exam accuracy',
        medium: 'Bangla & English terminology',
      },
    ],
  },
  {
    id: 'hsc',
    title: 'HSC Program',
    bnTitle: 'এইচএসসি প্রোগ্রাম',
    levelLabel: 'Class 11–12 · Intermediate Science',
    description:
      'Deep theoretical comprehension and rigorous mathematical problem solving tailored for board exams and university admission foundations.',
    courses: [
      {
        id: 'hsc-phy-1',
        programId: 'hsc',
        programTitle: 'HSC Program',
        title: 'Physics 1st Paper',
        bnTitle: 'পদার্থবিজ্ঞান ১ম পত্র',
        code: 'HSC-PHY-1',
        summary:
          'Rigorous visualization of vectors, classical mechanics, gravitation, waves, and thermodynamics built from first principles.',
        bnSummary:
          'ভেক্টর, গতিবিদ্যা, নিউটোনিয়ান বলবিদ্যা ও মহাকর্ষসহ প্রথম পত্রের প্রতিটি সূত্রের মূল ধারণা ও প্রয়োগ।',
        topics: [
          'Vectors & Vector Calculus Foundations',
          'Dynamics & Projectile Motion',
          'Newtonian Mechanics & Rotational Dynamics',
          'Work, Energy, Power & Gravitation',
          'Structural Properties of Matter & Periodic Motion',
          'Waves & Ideal Gas / Kinetic Theory',
        ],
        focus:
          'First-principles derivations · Free-body diagrams · MCQ & CQ mastery',
        medium: 'Bangla & English versions supported',
      },
      {
        id: 'hsc-phy-2',
        programId: 'hsc',
        programTitle: 'HSC Program',
        title: 'Physics 2nd Paper',
        bnTitle: 'পদার্থবিজ্ঞান ২য় পত্র',
        code: 'HSC-PHY-2',
        summary:
          'Clear mental models for thermodynamics, electrostatics, circuits, electromagnetism, optics, and modern quantum physics.',
        bnSummary:
          'তাপগতিবিদ্যা, স্থির ও চল তড়িৎ, চুম্বকত্ব, আলোকবিজ্ঞান ও আধুনিক পদার্থবিজ্ঞানের সহজ বিশ্লেষণ।',
        topics: [
          'Thermodynamics & Heat Engines',
          'Static Electricity & Gauss’s Law Basics',
          'Current Electricity & Kirchhoff’s Circuit Laws',
          'Magnetic Effects & Electromagnetic Induction',
          'Geometrical & Physical Optics',
          'Modern Physics, Atomic Model & Semiconductor Electronics',
        ],
        focus:
          'Circuit analysis · Optics ray diagrams · Modern physics intuition',
        medium: 'Bangla & English versions supported',
      },
      {
        id: 'hsc-ict',
        programId: 'hsc',
        programTitle: 'HSC Program',
        title: 'ICT',
        bnTitle: 'তথ্য ও যোগাযোগ প্রযুক্তি',
        code: 'HSC-ICT',
        summary:
          'Hands-on mastery of number systems, logic gates, web design fundamentals, C programming logic, and database concepts.',
        bnSummary:
          'সংখ্যা পদ্ধতি, লজিক গেইট, HTML, সি প্রোগ্রামিং ও ডেটাবেজের ব্যবহারিক ও পরীক্ষাভিত্তিক প্রস্তুতি।',
        topics: [
          'Global Village & Communication Systems',
          'Number Systems & Digital Logic Gates',
          'Boolean Algebra & Truth Tables',
          'Web Design Basics & HTML Structure',
          'Programming Concepts & C Language',
          'Database Management System (DBMS)',
        ],
        focus:
          'Binary conversion drills · Logic simplification · Coding practice',
        medium: 'Bangla & English terminology',
      },
    ],
  },
  {
    id: 'undergraduate',
    title: 'Undergraduate',
    bnTitle: 'অনার্স / স্নাতক প্রোগ্রাম',
    levelLabel: 'B.Sc. (Hons.) & Degree Level',
    description:
      'Structured university-level mentoring emphasizing mathematical rigor, conceptual derivations, and core computational literacy.',
    courses: [
      {
        id: 'ug-phy-major',
        programId: 'undergraduate',
        programTitle: 'Undergraduate',
        title: 'Physics Major',
        bnTitle: 'ফিজিক্স মেজর (অনার্স)',
        code: 'UG-PHY-M',
        summary:
          'Guided problem-solving and derivation coaching for core Honours Physics courses from classical mechanics to electromagnetism and quantum basics.',
        bnSummary:
          'অনার্স পর্যায়ের মেজর পদার্থবিজ্ঞান কোর্সসমূহের গাণিতিক প্রমাণ, সমস্যা সমাধান ও পরীক্ষার পূর্ণ প্রস্তুতি।',
        topics: [
          'Mathematical Methods in Physics',
          'Classical Mechanics & Rigid Body Dynamics',
          'Electricity, Magnetism & Maxwell’s Equations',
          'Waves, Oscillations & Optics',
          'Thermal Physics & Statistical Concepts',
          'Introductory Quantum Mechanics',
        ],
        focus:
          'Derivation clarity · Vector & differential equation rigor · Semester exams',
        medium: 'English medium with Bangla conceptual explanation',
      },
      {
        id: 'ug-phy-non-major',
        programId: 'undergraduate',
        programTitle: 'Undergraduate',
        title: 'Physics Non-Major',
        bnTitle: 'ফিজিক্স নন-মেজর',
        code: 'UG-PHY-NM',
        summary:
          'Accessible, exam-focused physics mentoring tailored for Mathematics, Chemistry, and related Honours students taking non-major Physics.',
        bnSummary:
          'গণিত, রসায়ন ও অন্যান্য বিভাগের শিক্ষার্থীদের জন্য সহজ ভাষায় নন-মেজর ফিজিক্স কোর্সের সুসংগঠিত পাঠদান।',
        topics: [
          'Mechanics & Properties of Matter',
          'Harmonic Motion & Acoustics',
          'Thermodynamics & Laws of Entropy',
          'Geometrical & Wave Optics',
          'Fundamentals of Electricity & Magnetism',
          'Atomic & Nuclear Physics Overview',
        ],
        focus:
          'Simplified derivations · Essential proofs · Targeted past-paper practice',
        medium: 'English medium with Bangla conceptual explanation',
      },
      {
        id: 'ug-ict-compulsory',
        programId: 'undergraduate',
        programTitle: 'Undergraduate',
        title: 'ICT (Compulsory)',
        bnTitle: 'আইসিটি (কম্পালসরি)',
        code: 'UG-ICT-C',
        summary:
          'Complete preparation for the compulsory undergraduate ICT course covering computer fundamentals, networking, web basics, and digital logic.',
        bnSummary:
          'স্নাতক পর্যায়ের বাধ্যতামূলক আইসিটি কোর্সের তাত্ত্বিক ও ব্যবহারিক বিষয়গুলোর স্পষ্ট ও সহজ ব্যাখ্যা।',
        topics: [
          'Computer Architecture & Operating Systems',
          'Number Representation & Boolean Logic',
          'Networking Protocols & Internet Architecture',
          'Web Technologies & Information Security',
          'Data Representation & Basic Algorithms',
          'Spreadsheet, Database & Academic Productivity',
        ],
        focus: 'Concept clarity · Structured short notes · Practical applications',
        medium: 'Bangla & English explanation',
      },
    ],
  },
];

export const ALL_COURSES: CourseItem[] = PROGRAMS.flatMap(
  (program) => program.courses
);

export const STUDY_RESOURCES: StudyResource[] = [
  {
    id: 'res-kinematics',
    title: 'Kinematics & Projectile Motion Sheet',
    bnTitle: 'গতিবিদ্যা ও প্রাস সূত্রাবলি',
    category: 'Physics',
    level: 'SSC & HSC 1st Paper',
    summary:
      'Essential linear and two-dimensional motion equations with variable definitions and common exam sign-convention reminders.',
    formulas: [
      {
        name: 'Final Velocity',
        equation: 'v = u + at',
        note: 'Constant acceleration a over time t',
      },
      {
        name: 'Displacement',
        equation: 's = ut + ½at²',
        note: 'Use negative g when moving upward',
      },
      {
        name: 'Velocity–Displacement',
        equation: 'v² = u² + 2as',
        note: 'Independent of elapsed time',
      },
      {
        name: 'Projectile Max Height',
        equation: 'H = (v₀² sin²θ) / (2g)',
        note: 'Vertical velocity equals zero at peak',
      },
      {
        name: 'Projectile Horizontal Range',
        equation: 'R = (v₀² sin 2θ) / g',
        note: 'Maximum range occurs at θ = 45°',
      },
      {
        name: 'Time of Flight',
        equation: 'T = (2v₀ sin θ) / g',
        note: 'For level launch and landing height',
      },
    ],
    tipBn:
      'প্রাসের অঙ্কে প্রথমেই আদি বেগকে আনুভূমিক (v₀ cosθ) ও উল্লম্ব (v₀ sinθ) উপাংশে ভাগ করে নিলে সমাধান অর্ধেক সহজ হয়ে যায়।',
  },
  {
    id: 'res-circuits',
    title: 'Current Electricity & Circuit Laws',
    bnTitle: 'চল তড়িৎ ও বর্তনী সূত্র',
    category: 'Physics',
    level: 'SSC & HSC 2nd Paper',
    summary:
      'Core relationships governing resistance, electrical power, series/parallel networks, and Kirchhoff analysis.',
    formulas: [
      {
        name: 'Ohm’s Law',
        equation: 'V = IR',
        note: 'At constant temperature & physical state',
      },
      {
        name: 'Electrical Power',
        equation: 'P = VI = I²R = V²/R',
        note: 'Measured in Watts (J/s)',
      },
      {
        name: 'Series Resistance',
        equation: 'Rₛ = R₁ + R₂ + R₃',
        note: 'Current remains identical across elements',
      },
      {
        name: 'Parallel Resistance',
        equation: '1/Rₚ = 1/R₁ + 1/R₂ + 1/R₃',
        note: 'Voltage remains identical across branches',
      },
      {
        name: 'Kirchhoff’s Current Law',
        equation: '∑ Iᵢₙ = ∑ Iₒᵤₜ',
        note: 'Conservation of electric charge at a junction',
      },
      {
        name: 'Kirchhoff’s Voltage Law',
        equation: '∑ ΔV = 0',
        note: 'Conservation of energy around a closed loop',
      },
    ],
    tipBn:
      'বর্তনীর সমস্যায় প্রথমে সমান্তরাল ও শ্রেণি সংযোগ চিহ্নিত করে তুল্য রোধ বের করুন, তারপর মোট প্রবাহ নির্ণয় করুন।',
  },
  {
    id: 'res-optics',
    title: 'Optics & Wave Relations',
    bnTitle: 'আলোকবিজ্ঞান ও তরঙ্গ',
    category: 'Physics',
    level: 'SSC, HSC & Undergraduate',
    summary:
      'Mirror, lens, refraction, and wave speed equations organized for fast visual problem setup.',
    formulas: [
      {
        name: 'Wave Velocity',
        equation: 'v = fλ',
        note: 'Frequency f stays constant across media',
      },
      {
        name: 'Snell’s Law',
        equation: 'n₁ sin θ₁ = n₂ sin θ₂',
        note: 'Angles are always measured from the normal',
      },
      {
        name: 'Lens / Mirror Equation',
        equation: '1/f = 1/u + 1/v',
        note: 'Apply consistent sign convention for real/virtual',
      },
      {
        name: 'Linear Magnification',
        equation: 'm = -v/u = hᵢ/hₒ',
        note: 'Negative m indicates an inverted image',
      },
      {
        name: 'Lens Power',
        equation: 'P = 1/f (meters)',
        note: 'Unit is Diopter (D)',
      },
    ],
    tipBn:
      'আলো এক মাধ্যম থেকে অন্য মাধ্যমে গেলে বেগ ও তরঙ্গদৈর্ঘ্য পরিবর্তিত হয়, কিন্তু কম্পাঙ্ক (f) কখনো বদলায় না।',
  },
  {
    id: 'res-ict-logic',
    title: 'Number Systems & Boolean Algebra',
    bnTitle: 'সংখ্যা পদ্ধতি ও বুলিয়ান অ্যালজেব্রা',
    category: 'ICT',
    level: 'HSC ICT & UG Compulsory',
    summary:
      'Quick reference for positional bases, binary arithmetic rules, and De Morgan’s simplification theorems.',
    formulas: [
      {
        name: 'Decimal Base',
        equation: 'Base 10  →  digits 0–9',
        note: 'Standard human counting system',
      },
      {
        name: 'Binary Base',
        equation: 'Base 2   →  digits 0, 1',
        note: '1 byte = 8 bits',
      },
      {
        name: 'Octal / Hex Grouping',
        equation: '1 Octal = 3 bits · 1 Hex = 4 bits',
        note: 'Group right-to-left from radix point',
      },
      {
        name: 'De Morgan’s Law 1',
        equation: '(A · B)′ = A′ + B′',
        note: 'Break the line, change the sign',
      },
      {
        name: 'De Morgan’s Law 2',
        equation: '(A + B)′ = A′ · B′',
        note: 'Useful for NAND / NOR realization',
      },
      {
        name: 'Absorption Law',
        equation: 'A + A·B = A',
        note: 'Removes redundant terms quickly',
      },
    ],
    tipBn:
      'ডি-মরগানের সূত্র মনে রাখার সহজ উপায়: "বার ভাঙলে চিহ্ন বদলায়" (গুনের জায়গায় যোগ, যোগের জায়গায় গুন)।',
  },
  {
    id: 'res-chemistry-mole',
    title: 'Stoichiometry & Mole Concept Guide',
    bnTitle: 'মোল ও রাসায়নিক গণনা',
    category: 'Math & Chemistry',
    level: 'SSC Chemistry',
    summary:
      'Connect mass, particle count, gas volume at STP, and molar concentration through one unified mole bridge.',
    formulas: [
      {
        name: 'Moles from Mass',
        equation: 'n = w / M',
        note: 'w in grams, M = molar mass (g/mol)',
      },
      {
        name: 'Particle Count',
        equation: 'n = N / Nₐ',
        note: 'Nₐ = 6.022 × 10²³ particles/mol',
      },
      {
        name: 'Gas Volume (STP)',
        equation: 'n = V / 22.4 L',
        note: 'Valid at 0 °C and 1 atm',
      },
      {
        name: 'Molarity Formula',
        equation: 'C = n / V(L) = (1000w) / (MV)',
        note: 'V in mL for the expanded form',
      },
      {
        name: 'Dilution Law',
        equation: 'C₁V₁ = C₂V₂',
        note: 'Total moles of solute stay constant',
      },
    ],
    tipBn:
      'রসায়নের প্রায় সব গাণিতিক সমস্যাই মোল (n) নির্ণয় করার মাধ্যমে একই সেতুবন্ধনে সমাধান করা যায়।',
  },
  {
    id: 'res-trig',
    title: 'Trigonometry & Calculus Identities',
    bnTitle: 'ত্রিকোণমিতি ও ক্যালকুলাস',
    category: 'Math & Chemistry',
    level: 'SSC Math & Physics Support',
    summary:
      'Core angle identities and foundational derivative rules used continuously in Physics derivations and Math exams.',
    formulas: [
      {
        name: 'Pythagorean Identity',
        equation: 'sin²θ + cos²θ = 1',
        note: 'Fundamental unit-circle relation',
      },
      {
        name: 'Double Angle (Sine)',
        equation: 'sin 2θ = 2 sin θ cos θ',
        note: 'Directly gives projectile range formula',
      },
      {
        name: 'Power Rule (Derivative)',
        equation: 'd/dx (xⁿ) = n xⁿ⁻¹',
        note: 'Connects position s(t) to velocity v(t)',
      },
      {
        name: 'Velocity as Derivative',
        equation: 'v = ds/dt ,  a = dv/dt',
        note: 'Instantaneous rate of change',
      },
      {
        name: 'Quadratic Formula',
        equation: 'x = (-b ± √(b² - 4ac)) / 2a',
        note: 'Solves ax² + bx + c = 0',
      },
    ],
    tipBn:
      'পদার্থবিজ্ঞানে দূরত্বের সমীকরণকে সময়ের সাপেক্ষে অন্তরীকরণ করলে তাৎক্ষণিক বেগ এবং বেগকে অন্তরীকরণ করলে ত্বরণ পাওয়া যায়।',
  },
];

export const SCIENCE_CONSTANTS: ScienceConstant[] = [
  {
    symbol: 'c',
    name: 'Speed of Light in Vacuum',
    value: '2.998 × 10⁸',
    unit: 'm/s',
    context: 'Universal speed limit for light & electromagnetic waves',
  },
  {
    symbol: 'h',
    name: 'Planck’s Constant',
    value: '6.626 × 10⁻³⁴',
    unit: 'J·s',
    context: 'Relates photon energy to wave frequency (E = hf)',
  },
  {
    symbol: 'G',
    name: 'Gravitational Constant',
    value: '6.674 × 10⁻¹¹',
    unit: 'N·m²/kg²',
    context: 'Strength of universal gravitational attraction',
  },
  {
    symbol: 'g',
    name: 'Standard Gravity',
    value: '9.807',
    unit: 'm/s²',
    context: 'Average acceleration near Earth’s surface',
  },
  {
    symbol: 'e',
    name: 'Elementary Charge',
    value: '1.602 × 10⁻¹⁹',
    unit: 'C',
    context: 'Magnitude of charge on a single electron or proton',
  },
  {
    symbol: 'Nₐ',
    name: 'Avogadro’s Number',
    value: '6.022 × 10²³',
    unit: 'mol⁻¹',
    context: 'Number of constituent particles in one mole',
  },
  {
    symbol: 'R',
    name: 'Universal Gas Constant',
    value: '8.314',
    unit: 'J/(mol·K)',
    context: 'Used in the ideal gas law PV = nRT',
  },
  {
    symbol: 'k_B',
    name: 'Boltzmann Constant',
    value: '1.381 × 10⁻²³',
    unit: 'J/K',
    context: 'Connects average kinetic energy to absolute temperature',
  },
];

export const SCIENCE_FACTS: ScienceFact[] = [
  {
    id: 'fact-sunlight',
    category: 'Space & Quantum',
    title: 'Sunlight Takes 8 Minutes 20 Seconds',
    bnTitle: 'সূর্যের আলো পৃথিবীতে আসতে সময় লাগে ৮ মিনিট ২০ সেকেন্ড',
    factBn:
      'পৃথিবী থেকে সূর্যের গড় দূরত্ব প্রায় ১৪ কোটি ৯৬ লাখ কিলোমিটার। আলো প্রতি সেকেন্ডে প্রায় ৩ লাখ কিলোমিটার বেগে ছুটলেও সূর্য থেকে আমাদের চোখে পৌঁছাতে প্রায় ৫০০ সেকেন্ড সময় লাগে।',
    keyEquation: 't = d / c ≈ 500 s',
  },
  {
    id: 'fact-sky-blue',
    category: 'Physics',
    title: 'Why Is the Sky Blue?',
    bnTitle: 'আকাশ কেন নীল দেখায়?',
    factBn:
      'রেলেই বিক্ষেপণের (Rayleigh Scattering) কারণে বায়ুমণ্ডলের অণুগুলো লাল আলোর চেয়ে কম তরঙ্গদৈর্ঘ্যের নীল আলো অনেক বেশি পরিমাণে চারদিকে ছড়িয়ে দেয়। তাই দিনের বেলায় আকাশ নীল দেখায়।',
    keyEquation: 'I ∝ 1 / λ⁴',
  },
  {
    id: 'fact-water-anomaly',
    category: 'Chemistry',
    title: 'Ice Floats Because of Hydrogen Bonding',
    bnTitle: 'হাইড্রোজেন বন্ধনের কারণে বরফ পানিতে ভাসে',
    factBn:
      '৪° সেলসিয়াস তাপমাত্রায় পানির ঘনত্ব সর্বোচ্চ থাকে। পানি জমে বরফে পরিণত হলে হাইড্রোজেন বন্ধনের কারণে স্ফটিকাকার ফাঁকা জায়গা তৈরি হয়, ফলে বরফের ঘনত্ব কমে যায় এবং তা পানির ওপর ভেসে থাকে।',
  },
  {
    id: 'fact-quantum-tunneling',
    category: 'Space & Quantum',
    title: 'Quantum Tunneling Powers the Sun',
    bnTitle: 'কোয়ান্টাম টানেলিং ছাড়া সূর্য জ্বলতো না',
    factBn:
      'সূর্যের কেন্দ্রের তাপমাত্রা প্রোটনগুলোর বিকর্ষণ বল অতিক্রম করার জন্য চিরায়ত পদার্থবিজ্ঞানে যথেষ্ট নয়। কিন্তু কোয়ান্টাম টানেলিংয়ের ফলে প্রোটনগুলো শক্তির বাধা ভেদ করে নিউক্লিয়ার ফিউশন ঘটায়।',
    keyEquation: 'E = hf = hc / λ',
  },
  {
    id: 'fact-earth-magnet',
    category: 'Physics',
    title: 'Earth’s Magnetic Field Protects Life',
    bnTitle: 'পৃথিবীর চৌম্বক ক্ষেত্র আমাদের সৌরবায়ু থেকে রক্ষা করে',
    factBn:
      'পৃথিবীর কেন্দ্রে গলিত লোহা ও নিকেলের ঘূর্ণনের ফলে বিশাল চৌম্বক ক্ষেত্র তৈরি হয়। এই ক্ষেত্রটি সূর্য থেকে আসা ক্ষতিকর চার্জিত কণাগুলোকে মেরুর দিকে ঘুরিয়ে দিয়ে মেরুজ্যোতি (Aurora) তৈরি করে।',
    keyEquation: 'F = q(v × B)',
  },
  {
    id: 'fact-binary-logic',
    category: 'ICT',
    title: 'Every Digital Device Runs on Two States',
    bnTitle: 'পুরো ডিজিটাল জগৎ মাত্র ০ ও ১-এর ওপর দাঁড়িয়ে',
    factBn:
      'কম্পিউটারের ভেতরে থাকা বিলিয়ন বিলিয়ন ট্রানজিস্টর কেবল চালু (1) ও বন্ধ (0) এই দুটি অবস্থায় কাজ করে। ছবি, অডিও, ভিডিও কিংবা গাণিতিক হিসাব—সবকিছুই শেষ পর্যন্ত বাইনারি বিটের সমন্বয়।',
    keyEquation: '1 Byte = 8 Bits (2⁸ = 256 states)',
  },
];

export const INITIAL_NOTICES: NoticeItem[] = [
  {
    id: 'notice-welcome-ssp',
    title: 'Welcome to Science Study Point.bd (SSP)',
    bnTitle: 'Science Study Point.bd-এ স্বাগতম — পরিচিতিমূলক নোটিশ',
    category: 'Announcement',
    date: 'Updated Dec 2026',
    contentBn:
      'আসসালামু আলাইকুম! Science Study Point.bd (SSP) ওয়েবসাইটে তোমাকে স্বাগতম। SSC, HSC এবং Undergraduate পর্যায়ের পদার্থবিজ্ঞান, রসায়ন, গণিত ও ICT সহজ ও লজিক্যাল উপায়ে শেখার লক্ষ্যে আমাদের এই প্ল্যাটফর্ম। Courses পেজ থেকে প্রোগ্রাম সম্পর্কে বিস্তারিত জানতে পারবে এবং রেজিস্ট্রেশন সম্পন্ন করে যাচাইকৃত রেজিস্ট্রেশন নম্বর দিয়ে ভর্তি ফর্ম পূরণ করা যাবে। More মেনু থেকে Presentation ও Notes & Suggestion নিয়মিত সংগ্রহ করতে পারবে।',
    author: 'Md. Nazmul Huda',
    isIntro: true,
    published: true,
  },
];

export const INITIAL_PRESENTATIONS: PresentationItem[] = [
  {
    id: 'pres-light-optics',
    title: 'Light: Reflection, Refraction & Dispersion',
    bnTitle: 'আলো: প্রতিফলন, প্রতিসরণ ও বিচ্ছুরণ',
    topic: 'Light',
    topicBn: 'আলো',
    level: 'SSC & HSC Physics',
    summary:
      'আলোর তরঙ্গ ও কণা প্রকৃতি, স্নেলের সূত্র, পূর্ণ অভ্যন্তরীণ প্রতিফলন এবং প্রিজমের মাধ্যমে আলোর বিচ্ছুরণের সহজ স্লাইড।',
    date: 'Dec 2026',
    source: 'built-in',
    slides: [
      {
        heading: 'Nature of Light & Speed',
        bnSubheading: 'আলোর প্রকৃতি ও বেগ',
        points: [
          'আলো একটি তড়িৎচৌম্বকীয় তরঙ্গ, যার শূন্যমাধ্যমে বেগ c ≈ 3 × 10⁸ m/s।',
          'মাধ্যম বদলালে আলোর বেগ (v) ও তরঙ্গদৈর্ঘ্য (λ) বদলায়, কিন্তু কম্পাঙ্ক (f) অপরিবর্তিত থাকে।',
          'প্রতিসরাঙ্ক যত বেশি, ওই মাধ্যমে আলোর বেগ তত কম।',
        ],
        equation: 'v = fλ   ·   n = c / v',
        diagram: 'light',
      },
      {
        heading: 'Laws of Reflection & Refraction',
        bnSubheading: 'প্রতিফলন ও প্রতিসরণের সূত্র',
        points: [
          'প্রতিফলনের ক্ষেত্রে আপতন কোণ ও প্রতিফলন কোণ সর্বদা সমান (i = r)।',
          'প্রতিসরণে আলো হালকা থেকে ঘন মাধ্যমে গেলে অভিলম্বের দিকে সরে আসে।',
          'সব কোণ সর্বদা তলের ওপর অঙ্কিত অভিলম্বের (Normal) সাথে হিসাব করতে হয়।',
        ],
        equation: 'n₁ sin θ₁ = n₂ sin θ₂',
        diagram: 'light',
      },
      {
        heading: 'Total Internal Reflection & Fiber Optics',
        bnSubheading: 'পূর্ণ অভ্যন্তরীণ প্রতিফলন ও প্রয়োগ',
        points: [
          'আলো ঘন মাধ্যম থেকে হালকা মাধ্যমে যাওয়ার সময় আপতন কোণ সংকট কোণের চেয়ে বড় হলে পূর্ণ অভ্যন্তরীণ প্রতিফলন ঘটে।',
          'অপটিক্যাল ফাইবার, এন্ডোস্কোপি এবং মরীচিকা সৃষ্টিতে এই নীতি কাজ করে।',
        ],
        equation: 'sin θc = n₂ / n₁  (n₁ > n₂)',
        diagram: 'light',
      },
    ],
  },
  {
    id: 'pres-magnetism-induction',
    title: 'Magnetism & Electromagnetic Induction',
    bnTitle: 'চুম্বক: চৌম্বক ক্ষেত্র ও তড়িৎচৌম্বকীয় আবেশ',
    topic: 'Magnetism',
    topicBn: 'চুম্বক',
    level: 'HSC Physics 2nd Paper',
    summary:
      'চৌম্বক বলরেখার বৈশিষ্ট্য, লরেন্টজ বল, ফ্যারাডের আবেশ সূত্র এবং দৈনন্দিন জীবনে জেনারেটর ও ট্রান্সফরমারের কার্যপ্রণালি।',
    date: 'Dec 2026',
    source: 'built-in',
    slides: [
      {
        heading: 'Magnetic Field Lines & Poles',
        bnSubheading: 'চৌম্বক বলরেখা ও মেরু',
        points: [
          'চুম্বকের বাইরে বলরেখাগুলো উত্তর মেরু থেকে দক্ষিণ মেরুর দিকে এবং ভেতরে দক্ষিণ থেকে উত্তরের দিকে যায়।',
          'দুটি চৌম্বক বলরেখা কখনো একে অপরকে ছেদ করে না।',
          'একক চৌম্বক মেরুর কোনো বাস্তব অস্তিত্ব নেই—চুম্বক ভাঙলেও দুটি মেরু তৈরি হয়।',
        ],
        equation: 'ΦB = B · A = BA cos θ',
        diagram: 'magnetism',
      },
      {
        heading: 'Force on Moving Charge (Lorentz Force)',
        bnSubheading: 'গতিশীল চার্জের ওপর চৌম্বক বল',
        points: [
          'স্থির চার্জের ওপর চৌম্বক ক্ষেত্র কোনো বল প্রয়োগ করে না।',
          'চার্জটি ক্ষেত্রের সাথে লম্বভাবে গতিশীল হলে সর্বোচ্চ বল অনুভব করে।',
          'চৌম্বক বল চার্জের গতিপথ বাঁকিয়ে দেয়, কিন্তু এর গতিশক্তি পরিবর্তন করে না।',
        ],
        equation: 'F = qvB sin θ',
        diagram: 'magnetism',
      },
      {
        heading: 'Faraday’s Law & Lenz’s Law',
        bnSubheading: 'ফ্যারাডে ও লেঞ্জের সূত্র',
        points: [
          'কোনো বদ্ধ কুণ্ডলীর মধ্য দিয়ে চৌম্বক ফ্লাক্সের পরিবর্তন হলেই আবিষ্ট তড়িৎচালক শক্তি তৈরি হয়।',
          'ঋণাত্মক চিহ্নটি লেঞ্জের সূত্র নির্দেশ করে: আবিষ্ট প্রবাহ সর্বদা তার সৃষ্টির কারণকে বাধা দেয়।',
        ],
        equation: 'ε = -N (dΦB / dt)',
        diagram: 'magnetism',
      },
    ],
  },
  {
    id: 'pres-quantum-foundations',
    title: 'Quantum Physics: Photons & Wave-Particle Duality',
    bnTitle: 'কোয়ান্টাম: ফোটন, আলোক তড়িৎ ক্রিয়া ও দ্বৈত সত্তা',
    topic: 'Quantum',
    topicBn: 'কোয়ান্টাম',
    level: 'HSC Modern Physics & Undergraduate',
    summary:
      'প্ল্যাঙ্কের কোয়ান্টাম তত্ত্ব, আইনস্টাইনের আলোক তড়িৎ সমীকরণ, ডি-ব্রগলির তরঙ্গদৈর্ঘ্য এবং হাইজেনবার্গের অনিশ্চয়তা নীতি।',
    date: 'Dec 2026',
    source: 'built-in',
    slides: [
      {
        heading: 'Energy Quantization & Photons',
        bnSubheading: 'শক্তির কোয়ান্টায়ন ও ফোটন',
        points: [
          'শক্তি নিরবচ্ছিন্ন নয়; বরং ছোট ছোট প্যাকেট বা কোয়ান্টা আকারে নির্গত ও শোষিত হয়, যাকে ফোটন বলে।',
          'ফোটনের স্থির ভর শূন্য, তবে এর শক্তি ও ভরবেগ উভয়ই থাকে।',
          'কম্পাঙ্ক যত বেশি, একটি ফোটনের শক্তি তত বেশি।',
        ],
        equation: 'E = hf = hc / λ   ·   p = h / λ',
        diagram: 'quantum',
      },
      {
        heading: 'Photoelectric Effect',
        bnSubheading: 'আলোক তড়িৎ ক্রিয়া',
        points: [
          'একটি নির্দিষ্ট সূচন কম্পাঙ্কের (f₀) নিচে যত তীব্র আলোই ফেলা হোক, ধাতব পাত থেকে ইলেকট্রন নির্গত হবে না।',
          'আলোর তীব্রতা বাড়ালে ইলেকট্রনের সংখ্যা বাড়ে; কম্পাঙ্ক বাড়ালে ইলেকট্রনের গতিশক্তি বাড়ে।',
        ],
        equation: 'Kmax = hf - Φ₀',
        diagram: 'quantum',
      },
      {
        heading: 'de Broglie Wavelength & Uncertainty',
        bnSubheading: 'ডি-ব্রগলি তরঙ্গ ও অনিশ্চয়তা নীতি',
        points: [
          'আলোর মতো ইলেকট্রনসহ প্রতিটি গতিশীল কণারই তরঙ্গ ধর্ম রয়েছে।',
          'অতিক্ষুদ্র কণার অবস্থান এবং ভরবেগ একসাথে নির্ভুলভাবে পরিমাপ করা সম্ভব নয়।',
        ],
        equation: 'λ = h / (mv)   ·   Δx · Δp ≥ ħ / 2',
        diagram: 'quantum',
      },
    ],
  },
];

export const INITIAL_NOTES_AND_SUGGESTIONS: NoteOrSuggestionItem[] = [
  {
    id: 'note-hsc-vector',
    kind: 'note',
    category: 'Physics',
    title: 'Vectors & River-Boat Shortcut Notes',
    bnTitle: 'ভেক্টর ও নদী-নৌকার গাণিতিক শর্ট নোট',
    level: 'HSC Physics 1st Paper',
    date: 'Dec 2026',
    summary:
      'লব্ধি নির্ণয়, উপাংশ বিভাজন, ডট ও ক্রস গুণন এবং নদী পারাপারের সর্বনিম্ন দূরত্ব ও সময়ের সূত্রের গোছানো সারসংক্ষেপ।',
    points: [
      'লব্ধি R = √(P² + Q² + 2PQ cos α), যেখানে α দুটি ভেক্টরের মধ্যবর্তী কোণ।',
      'ন্যূনতম সময়ে নদী পার: θ = 90°, সময় t = d / v (স্রোতের বেগের ওপর নির্ভর করে না)।',
      'ন্যূনতম দূরত্বে (সোজা) পার: cos θ = -u / v (শর্ত: নৌকার বেগ v > স্রোতের বেগ u)।',
      'দুটি ভেক্টর লম্ব হওয়ার শর্ত: A · B = 0 এবং সমান্তরাল হওয়ার শর্ত: A × B = 0।',
    ],
    tipBn:
      'বৃষ্টি ও ছাতা কিংবা নদী-নৌকার অঙ্কে প্রথমেই একটি ছোট চিত্র এঁকে বেগগুলোর দিক দেখালে ভুলের সম্ভাবনা প্রায় শূন্যে নেমে আসে।',
  },
  {
    id: 'note-hsc-ict-num',
    kind: 'note',
    category: 'ICT',
    title: 'Number System Conversion Quick Note',
    bnTitle: 'সংখ্যা পদ্ধতি রূপান্তরের সহজ নোট',
    level: 'HSC ICT & UG Compulsory',
    date: 'Dec 2026',
    summary:
      'Decimal, Binary, Octal ও Hexadecimal এর মধ্যে দ্রুত রূপান্তর এবং ২-এর পরিপূরক বিয়োগের ধাপসমূহ।',
    points: [
      'দশমিক থেকে অন্য বেইজে: পূর্ণ অংশকে বেইজ দিয়ে ভাগ এবং ভগ্নাংশকে বেইজ দিয়ে গুণ করতে হয়।',
      'বাইনারি ↔ অক্টাল: দশমিক বিন্দু থেকে ৩ বিট করে গ্রুপ করতে হয় (4-2-1 কোড)।',
      'বাইনারি ↔ হেক্সাডেসিমাল: ৪ বিট করে গ্রুপ করতে হয় (8-4-2-1 কোড)।',
      '২-এর পরিপূরক (2’s Complement) = ১-এর পরিপূরক + ১।',
    ],
    tipBn:
      'MCQ-তে দ্রুত সমাধানের জন্য 1, 2, 4, 8, 16, 32, 64, 128 ধারাটি মনে রাখলে মুখে মুখেই রূপান্তর করা যায়।',
  },
  {
    id: 'note-ssc-chem-bond',
    kind: 'note',
    category: 'Chemistry',
    title: 'Chemical Bonding & Mole Bridge Note',
    bnTitle: 'রাসায়নিক বন্ধন ও মোল ধারণার সারনোট',
    level: 'SSC Chemistry',
    date: 'Dec 2026',
    summary:
      'আয়নিক ও সমযোজী বন্ধনের পার্থক্য, অষ্টক নিয়ম এবং মোল-ভিত্তিক গণনার একীভূত সূত্র।',
    points: [
      'ধাতু + অধাতু ইলেকট্রন আদান-প্রদানের মাধ্যমে আয়নিক বন্ধন গঠন করে (উচ্চ গলনাঙ্ক)।',
      'অধাতু + অধাতু ইলেকট্রন শেয়ারের মাধ্যমে সমযোজী বন্ধন গঠন করে।',
      'STP-তে যেকোনো ১ মোল গ্যাসের আয়তন ২২.৪ লিটার এবং অণুর সংখ্যা 6.022 × 10²³।',
      'দ্রবণের ঘনমাত্রা: S = 1000w / (MV)।',
    ],
    tipBn:
      'বিক্রিয়া সমতা করার আগে প্রতিটি যৌগের সঠিক সংকেত যোজনী অনুযায়ী যাচাই করে নিন।',
  },
  {
    id: 'note-ssc-math-trig',
    kind: 'note',
    category: 'Mathematics',
    title: 'Trigonometry Ratios & Identity Map',
    bnTitle: 'ত্রিকোণমিতিক অনুপাত ও অভেদাবলি নোট',
    level: 'SSC Mathematics',
    date: 'Dec 2026',
    summary:
      'সমকোণী ত্রিভুজের অনুপাত, ০°–৯০° কোণের মান নির্ণয়ের সহজ পদ্ধতি এবং প্রধান তিনটি বর্গীয় অভেদ।',
    points: [
      'sin²θ + cos²θ = 1  |  sec²θ - tan²θ = 1  |  cosec²θ - cot²θ = 1',
      'sin 0°=0, 30°=1/2, 45°=1/√2, 60°=√3/2, 90°=1; cos এর মানগুলো ঠিক উল্টো ক্রমে।',
      'tan θ = sin θ / cos θ এবং cot θ = cos θ / sin θ।',
    ],
    tipBn:
      'উন্নতি ও অবনতি কোণের সমস্যায় অনুভূমিক রেখা আঁকতে ভুল করবেন না—সব কোণ অনুভূমিকের সাথেই তৈরি হয়।',
  },
  {
    id: 'note-ug-maxwell',
    kind: 'note',
    category: 'Undergraduate',
    title: 'Maxwell’s Equations Intuition Sheet',
    bnTitle: 'ম্যাক্সওয়েলের ৪টি সমীকরণের মূল ধারণা',
    level: 'B.Sc. (Hons.) Physics Major',
    date: 'Dec 2026',
    summary:
      'স্থির তড়িৎ, চুম্বকত্ব এবং তড়িৎচৌম্বকীয় তরঙ্গকে একত্রে বাঁধা ম্যাক্সওয়েলের চারটি সমীকরণের ভৌত ব্যাখ্যা।',
    points: [
      'Gauss’s Law (E): ∇ · E = ρ / ε₀ (তড়িৎ চার্জ তড়িৎ ক্ষেত্রের উৎস)।',
      'Gauss’s Law (B): ∇ · B = 0 (বিচ্ছিন্ন চৌম্বক মেরু নেই)।',
      'Faraday’s Law: ∇ × E = -∂B/∂t (পরিবর্তনশীল চৌম্বক ক্ষেত্র তড়িৎ ক্ষেত্র তৈরি করে)।',
      'Ampère-Maxwell Law: ∇ × B = μ₀J + μ₀ε₀(∂E/∂t) (প্রবাহ ও পরিবর্তনশীল E উভয়ই B তৈরি করে)।',
    ],
    tipBn:
      'ভেক্টর ক্যালকুলাসে ডাইভারজেন্স মানে "উৎস/বিস্তৃতি" এবং কার্ল মানে "ঘূর্ণন প্রবণতা"—এভাবে ভাবলে সমীকরণগুলো জীবন্ত হয়ে ওঠে।',
  },
  {
    id: 'sug-hsc-physics',
    kind: 'suggestion',
    category: 'Physics',
    title: 'HSC Board Priority Chapters — Physics',
    bnTitle: 'এইচএসসি পদার্থবিজ্ঞান (১ম ও ২য় পত্র) গুরুত্বপূর্ণ সাজেশন',
    level: 'HSC Board Exam',
    date: 'Dec 2026',
    summary:
      'সৃজনশীল (CQ) ও বহুনির্বাচনী (MCQ) উভয়ের জন্য সবচেয়ে বেশি প্রশ্ন আসা অধ্যায় ও টপিকগুলোর অগ্রাধিকার তালিকা।',
    points: [
      '১ম পত্র: ভেক্টর (নদী-নৌকা, ক্রস গুণন), গতিবিদ্যা (প্রাস), নিউটোনিয়ান বলবিদ্যা (রাস্তার ব্যাংকিং ও জড়তার ভ্রামক), কাজ-শক্তি, মহাকর্ষ ও পর্যায়বৃত্ত গতি।',
      '২য় পত্র: তাপগতিবিদ্যা (কার্নো ইঞ্জিন ও এন্ট্রপি), স্থির তড়িৎ (ধারক), চল তড়িৎ (কির্শফ ও শান্ট), ভৌত আলোকবিজ্ঞান (ব্যতিচার) ও আধুনিক পদার্থবিজ্ঞান।',
      'প্রতিদিন কমপক্ষে ৫টি গাণিতিক সমস্যা নিজে লিখে সমাধান করুন ও একক (Unit) যাচাই করুন।',
    ],
    tipBn:
      'শুধু সূত্র মুখস্থ না করে বিগত বোর্ড প্রশ্নের উদ্দীপকগুলো কীভাবে সূত্রের সাথে যুক্ত হচ্ছে তা বিশ্লেষণ করুন।',
  },
  {
    id: 'sug-hsc-ict',
    kind: 'suggestion',
    category: 'ICT',
    title: 'HSC ICT High-Scoring Topic Suggestion',
    bnTitle: 'এইচএসসি ICT সৃজনশীল ও MCQ সাজেশন',
    level: 'HSC Board Exam',
    date: 'Dec 2026',
    summary:
      'কম সময়ে সর্বোচ্চ নম্বর তোলার জন্য সংখ্যা পদ্ধতি, লজিক গেইট, HTML ও C প্রোগ্রামিংয়ের অগ্রাধিকার তালিকা।',
    points: [
      'অধ্যায় ৩: ২-এর পরিপূরক বিয়োগ, ডি-মরগানের সূত্র প্রমাণ, NAND/NOR দিয়ে মৌলিক গেইট বাস্তবায়ন, হাফ/ফুল অ্যাডার।',
      'অধ্যায় ৪: HTML টেবিল (rowspan/colspan), লিস্ট ও হাইপারলিঙ্ক ট্যাগ।',
      'অধ্যায় ৫: ফ্লোচার্ট, অ্যালগরিদম এবং লুপ (for/while) দিয়ে ধারা ও লিপ-ইয়ার প্রোগ্রাম।',
    ],
    tipBn:
      'পরীক্ষায় সত্যক সারণি ও HTML কোড পরিষ্কার ইন্ডেন্টেশন দিয়ে লিখলে পূর্ণ নম্বর পাওয়া সহজ হয়।',
  },
  {
    id: 'sug-ssc-science',
    kind: 'suggestion',
    category: 'Chemistry',
    title: 'SSC Science Smart Revision Suggestion',
    bnTitle: 'এসএসসি রসায়ন ও পদার্থবিজ্ঞান প্রস্তুতি সাজেশন',
    level: 'SSC Board Exam',
    date: 'Dec 2026',
    summary:
      'পরীক্ষার আগে সীমিত সময়ে রসায়নের মৌলিক অধ্যায়গুলো ঝালিয়ে নেওয়ার কার্যকর ক্রম।',
    points: [
      'পর্যায় সারণি ও রাসায়নিক বন্ধন থেকে আকার, তড়িৎঋণাত্মকতা ও বন্ধন গঠন ভালোভাবে অনুশীলন করুন।',
      'মোল ও রাসায়নিক গণনা (লিমিটিং বিক্রিয়ক ও শতকরা সংযুতি) থেকে প্রতি বছর প্রশ্ন আসে।',
      'এসিড-ক্ষার ও জৈব রসায়নের নামকরণ ও রূপান্তর বিক্রিয়াগুলো চার্ট করে পড়ুন।',
    ],
    tipBn:
      'একটি খাতায় সব বিক্রিয়া ও শর্ত একসাথে লিখে রাখলে পরীক্ষার আগের রাতে দ্রুত রিভিশন দেওয়া যাবে।',
  },
  {
    id: 'sug-ssc-math',
    kind: 'suggestion',
    category: 'Mathematics',
    title: 'SSC Mathematics Exam Strategy Suggestion',
    bnTitle: 'এসএসসি গণিত পরীক্ষায় ভালো করার সাজেশন',
    level: 'SSC Board Exam',
    date: 'Dec 2026',
    summary:
      'বীজগণিত, জ্যামিতি, ত্রিকোণমিতি ও পরিসংখ্যানে সময় ব্যবস্থাপনা এবং গুরুত্বপূর্ণ অনুশীলন এলাকা।',
    points: [
      'বীজগণিত: মান নির্ণয় (ঘন ও বর্গ), সূচক-লগারিদম এবং সমান্তর/গুণোত্তর ধারা।',
      'ত্রিকোণমিতি ও পরিমিতি: দূরত্ব ও উচ্চতার চিত্রভিত্তিক অঙ্ক এবং বেলন/গোলকের আয়তন।',
      'পরিসংখ্যান: অজিভ রেখা, বহুভুজ ও আয়তলেখ আঁকার সময় স্কেল স্পষ্টভাবে উল্লেখ করুন।',
    ],
    tipBn:
      'যে অঙ্কটি সবচেয়ে ভালো পারেন সেটি দিয়ে শুরু করলে পরীক্ষার আত্মবিশ্বাস বেড়ে যায়।',
  },
  {
    id: 'sug-ug-exam',
    kind: 'suggestion',
    category: 'Undergraduate',
    title: 'Honours Physics & Non-Major Exam Plan',
    bnTitle: 'অনার্স ফিজিক্স (মেজর/নন-মেজর) পরীক্ষার সাজেশন',
    level: 'B.Sc. (Hons.) / Degree',
    date: 'Dec 2026',
    summary:
      'দীর্ঘ গাণিতিক প্রমাণ ও সংক্ষিপ্ত প্রশ্ন গোছানোভাবে উপস্থাপন করার জন্য সেমিস্টার কৌশল।',
    points: [
      'প্রতিটি ডেরিভেশনের শুরুতে অনুমান (Assumptions) এবং চিত্র আঁকুন।',
      'বিগত ৫ বছরের প্রশ্ন বিশ্লেষণ করে পুনরাবৃত্তিমূলক প্রমাণগুলো আগে প্রস্তুত করুন।',
      'শেষের ১ মিনিটে প্রতিটি সমীকরণের ডাইমেনশন ও বাউন্ডারি কন্ডিশন মিলিয়ে নিন।',
    ],
    tipBn:
      'ক্যালকুলাস ও ভেক্টর অপারেটরের ধাপগুলো সংক্ষিপ্ত না করে পরিষ্কারভাবে লিখলে পরীক্ষক সহজেই পূর্ণ নম্বর দেন।',
  },
];

export const TEACHING_PILLARS = [
  {
    number: '01',
    title: 'Concept Before Memorization',
    bnTitle: 'মুখস্থ নয়, মূল ধারণা',
    description:
      'Every formula and law is derived from physical intuition so students understand why it works instead of memorizing disconnected equations.',
  },
  {
    number: '02',
    title: 'Logical Problem Solving',
    bnTitle: 'ধাপে ধাপে গাণিতিক বিশ্লেষণ',
    description:
      'Complex numerical problems are broken into clean visual sketches, known quantities, unit checks, and repeatable reasoning paths.',
  },
  {
    number: '03',
    title: 'Strong Academic Foundation',
    bnTitle: 'শক্ত একাডেমিক ভিত্তি',
    description:
      'Structured mentoring bridges SSC basics to HSC board mastery and undergraduate rigor across Physics, Chemistry, Mathematics, and ICT.',
  },
];

export const ADMISSION_STEPS = [
  {
    number: '01',
    title: 'Complete Online Registration',
    description:
      'Submit the Registration form first so your Registration Number (e.g. REG-2034567) is generated and saved securely.',
  },
  {
    number: '02',
    title: 'Verify Your Registration No',
    description:
      'Enter your Registration Number in the Admission section in the Exam Hub to verify in real time.',
  },
  {
    number: '03',
    title: 'Submit Admission & Get Roll',
    description:
      'Select your course, complete Email, Date of Birth & Address, and receive your Admission Roll confirmation after approval.',
  },
];
