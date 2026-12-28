export type ProgramId = 'ssc' | 'hsc' | 'undergraduate';
export type PageView = 'home' | 'admission' | 'projects' | 'about';

export interface CourseItem {
  id: string;
  programId: ProgramId;
  programTitle: string;
  title: string;
  bnTitle: string;
  code: string;
  summary: string;
  bnSummary: string;
  topics: string[];
  focus: string;
  medium: string;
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

export interface SavedRegistration {
  refId: string;
  studentName: string;
  phone: string;
  institution: string;
  programId: ProgramId;
  programTitle: string;
  subjects: string[];
  goal: string;
  submittedAt: string;
}

export interface AdmissionRecord {
  rollNo: string;
  regNo: string;
  studentName: string;
  phone: string;
  programId: ProgramId;
  programTitle: string;
  subjects: string[];
  email: string;
  dateOfBirth: string;
  address: string;
  admittedAt: string;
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
        bnSummary: 'গতি, বল, কাজ-শক্তি, আলো ও তড়িতের প্রতিটি অধ্যায় সহজ যুক্তি ও গাণিতিক উদাহরণসহ শেখানো হয়।',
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
        bnSummary: 'পরমাণুর গঠন, পর্যায় সারণি ও রাসায়নিক বন্ধন বুঝে পড়লে সমীকরণ ও বিক্রিয়া মুখস্থ করার প্রয়োজন পড়ে না।',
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
        bnSummary: 'বীজগণিত, জ্যামিতি, ত্রিকোণমিতি ও পরিসংখ্যানে ধাপে ধাপে অনুশীলন ও যুক্তিনির্ভর সমাধান।',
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
        bnSummary: 'ভেক্টর, গতিবিদ্যা, নিউটোনিয়ান বলবিদ্যা ও মহাকর্ষসহ প্রথম পত্রের প্রতিটি সূত্রের মূল ধারণা ও প্রয়োগ।',
        topics: [
          'Vectors & Vector Calculus Foundations',
          'Dynamics & Projectile Motion',
          'Newtonian Mechanics & Rotational Dynamics',
          'Work, Energy, Power & Gravitation',
          'Structural Properties of Matter & Periodic Motion',
          'Waves & Ideal Gas / Kinetic Theory',
        ],
        focus: 'First-principles derivations · Free-body diagrams · MCQ & CQ mastery',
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
        bnSummary: 'তাপগতিবিদ্যা, স্থির ও চল তড়িৎ, চুম্বকত্ব, আলোকবিজ্ঞান ও আধুনিক পদার্থবিজ্ঞানের সহজ বিশ্লেষণ।',
        topics: [
          'Thermodynamics & Heat Engines',
          'Static Electricity & Gauss’s Law Basics',
          'Current Electricity & Kirchhoff’s Circuit Laws',
          'Magnetic Effects & Electromagnetic Induction',
          'Geometrical & Physical Optics',
          'Modern Physics, Atomic Model & Semiconductor Electronics',
        ],
        focus: 'Circuit analysis · Optics ray diagrams · Modern physics intuition',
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
        bnSummary: 'সংখ্যা পদ্ধতি, লজিক গেইট, HTML, সি প্রোগ্রামিং ও ডেটাবেজের ব্যবহারিক ও পরীক্ষাভিত্তিক প্রস্তুতি।',
        topics: [
          'Global Village & Communication Systems',
          'Number Systems & Digital Logic Gates',
          'Boolean Algebra & Truth Tables',
          'Web Design Basics & HTML Structure',
          'Programming Concepts & C Language',
          'Database Management System (DBMS)',
        ],
        focus: 'Binary conversion drills · Logic simplification · Coding practice',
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
        bnSummary: 'অনার্স পর্যায়ের মেজর পদার্থবিজ্ঞান কোর্সসমূহের গাণিতিক প্রমাণ, সমস্যা সমাধান ও পরীক্ষার পূর্ণ প্রস্তুতি।',
        topics: [
          'Mathematical Methods in Physics',
          'Classical Mechanics & Rigid Body Dynamics',
          'Electricity, Magnetism & Maxwell’s Equations',
          'Waves, Oscillations & Optics',
          'Thermal Physics & Statistical Concepts',
          'Introductory Quantum Mechanics',
        ],
        focus: 'Derivation clarity · Vector & differential equation rigor · Semester exams',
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
        bnSummary: 'গণিত, রসায়ন ও অন্যান্য বিভাগের শিক্ষার্থীদের জন্য সহজ ভাষায় নন-মেজর ফিজিক্স কোর্সের সুসংগঠিত পাঠদান।',
        topics: [
          'Mechanics & Properties of Matter',
          'Harmonic Motion & Acoustics',
          'Thermodynamics & Laws of Entropy',
          'Geometrical & Wave Optics',
          'Fundamentals of Electricity & Magnetism',
          'Atomic & Nuclear Physics Overview',
        ],
        focus: 'Simplified derivations · Essential proofs · Targeted past-paper practice',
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
        bnSummary: 'স্নাতক পর্যায়ের বাধ্যতামূলক আইসিটি কোর্সের তাত্ত্বিক ও ব্যবহারিক বিষয়গুলোর স্পষ্ট ও সহজ ব্যাখ্যা।',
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

export const ALL_COURSES: CourseItem[] = PROGRAMS.flatMap((program) => program.courses);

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
      { name: 'Final Velocity', equation: 'v = u + at', note: 'Constant acceleration a over time t' },
      { name: 'Displacement', equation: 's = ut + ½at²', note: 'Use negative g when moving upward' },
      { name: 'Velocity–Displacement', equation: 'v² = u² + 2as', note: 'Independent of elapsed time' },
      { name: 'Projectile Max Height', equation: 'H = (v₀² sin²θ) / (2g)', note: 'Vertical velocity equals zero at peak' },
      { name: 'Projectile Horizontal Range', equation: 'R = (v₀² sin 2θ) / g', note: 'Maximum range occurs at θ = 45°' },
      { name: 'Time of Flight', equation: 'T = (2v₀ sin θ) / g', note: 'For level launch and landing height' },
    ],
    tipBn: 'প্রাসের অঙ্কে প্রথমেই আদি বেগকে আনুভূমিক (v₀ cosθ) ও উল্লম্ব (v₀ sinθ) উপাংশে ভাগ করে নিলে সমাধান অর্ধেক সহজ হয়ে যায়।',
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
      { name: 'Ohm’s Law', equation: 'V = IR', note: 'At constant temperature & physical state' },
      { name: 'Electrical Power', equation: 'P = VI = I²R = V²/R', note: 'Measured in Watts (J/s)' },
      { name: 'Series Resistance', equation: 'Rₛ = R₁ + R₂ + R₃', note: 'Current remains identical across elements' },
      { name: 'Parallel Resistance', equation: '1/Rₚ = 1/R₁ + 1/R₂ + 1/R₃', note: 'Voltage remains identical across branches' },
      { name: 'Kirchhoff’s Current Law', equation: '∑ Iᵢₙ = ∑ Iₒᵤₜ', note: 'Conservation of electric charge at a junction' },
      { name: 'Kirchhoff’s Voltage Law', equation: '∑ ΔV = 0', note: 'Conservation of energy around a closed loop' },
    ],
    tipBn: 'বর্তনীর সমস্যায় প্রথমে সমান্তরাল ও শ্রেণি সংযোগ চিহ্নিত করে তুল্য রোধ বের করুন, তারপর মোট প্রবাহ নির্ণয় করুন।',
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
      { name: 'Wave Velocity', equation: 'v = fλ', note: 'Frequency f stays constant across media' },
      { name: 'Snell’s Law', equation: 'n₁ sin θ₁ = n₂ sin θ₂', note: 'Angles are always measured from the normal' },
      { name: 'Lens / Mirror Equation', equation: '1/f = 1/u + 1/v', note: 'Apply consistent sign convention for real/virtual' },
      { name: 'Linear Magnification', equation: 'm = -v/u = hᵢ/hₒ', note: 'Negative m indicates an inverted image' },
      { name: 'Lens Power', equation: 'P = 1/f (meters)', note: 'Unit is Diopter (D)' },
    ],
    tipBn: 'আলো এক মাধ্যম থেকে অন্য মাধ্যমে গেলে বেগ ও তরঙ্গদৈর্ঘ্য পরিবর্তিত হয়, কিন্তু কম্পাঙ্ক (f) কখনো বদলায় না।',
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
      { name: 'Decimal Base', equation: 'Base 10  →  digits 0–9', note: 'Standard human counting system' },
      { name: 'Binary Base', equation: 'Base 2   →  digits 0, 1', note: '1 byte = 8 bits' },
      { name: 'Octal / Hex Grouping', equation: '1 Octal = 3 bits · 1 Hex = 4 bits', note: 'Group right-to-left from radix point' },
      { name: 'De Morgan’s Law 1', equation: '(A · B)′ = A′ + B′', note: 'Break the line, change the sign' },
      { name: 'De Morgan’s Law 2', equation: '(A + B)′ = A′ · B′', note: 'Useful for NAND / NOR realization' },
      { name: 'Absorption Law', equation: 'A + A·B = A', note: 'Removes redundant terms quickly' },
    ],
    tipBn: 'ডি-মরগানের সূত্র মনে রাখার সহজ উপায়: "বার ভাঙলে চিহ্ন বদলায়" (গুনের জায়গায় যোগ, যোগের জায়গায় গুন)।',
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
      { name: 'Moles from Mass', equation: 'n = w / M', note: 'w in grams, M = molar mass (g/mol)' },
      { name: 'Particle Count', equation: 'n = N / Nₐ', note: 'Nₐ = 6.022 × 10²³ particles/mol' },
      { name: 'Gas Volume (STP)', equation: 'n = V / 22.4 L', note: 'Valid at 0 °C and 1 atm' },
      { name: 'Molarity Formula', equation: 'C = n / V(L) = (1000w) / (MV)', note: 'V in mL for the expanded form' },
      { name: 'Dilution Law', equation: 'C₁V₁ = C₂V₂', note: 'Total moles of solute stay constant' },
    ],
    tipBn: 'রসায়নের প্রায় সব গাণিতিক সমস্যাই মোল (n) নির্ণয় করার মাধ্যমে একই সেতুবন্ধনে সমাধান করা যায়।',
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
      { name: 'Pythagorean Identity', equation: 'sin²θ + cos²θ = 1', note: 'Fundamental unit-circle relation' },
      { name: 'Double Angle (Sine)', equation: 'sin 2θ = 2 sin θ cos θ', note: 'Directly gives projectile range formula' },
      { name: 'Power Rule (Derivative)', equation: 'd/dx (xⁿ) = n xⁿ⁻¹', note: 'Connects position s(t) to velocity v(t)' },
      { name: 'Velocity as Derivative', equation: 'v = ds/dt ,  a = dv/dt', note: 'Instantaneous rate of change' },
      { name: 'Quadratic Formula', equation: 'x = (-b ± √(b² - 4ac)) / 2a', note: 'Solves ax² + bx + c = 0' },
    ],
    tipBn: 'পদার্থবিজ্ঞানে দূরত্বের সমীকরণকে সময়ের সাপেক্ষে অন্তরীকরণ করলে তাৎক্ষণিক বেগ এবং বেগকে অন্তরীকরণ করলে ত্বরণ পাওয়া যায়।',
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
    title: 'Choose Your Program & Subjects',
    description: 'Review SSC, HSC, or Undergraduate offerings and select the exact subjects you need support with.',
  },
  {
    number: '02',
    title: 'Submit the Registration Form',
    description: 'Complete the short online form with your name, WhatsApp number, institution, and academic goal.',
  },
  {
    number: '03',
    title: 'Confirm Batch via WhatsApp',
    description: 'Message 01410727440 directly with your reference summary to confirm current batch timing, class mode, and fees.',
  },
];
