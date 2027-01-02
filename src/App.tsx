/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageCircle,
  Pin,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdminPanel } from './components/AdminPanel';
import { CoursesPage } from './components/CoursesPage';
import { ExamHubPage } from './components/ExamHubPage';
import { Footer } from './components/Footer';
import { HowToGuide } from './components/HowToGuide';
import { MentorPanel } from './components/MentorPanel';
import {
  CourseDetailModal,
  NoticeDetailModal,
  RegisterModal,
  ResourceModal,
  SearchModal,
} from './components/Modals';
import { Navbar } from './components/Navbar';
import { NotesPage } from './components/NotesPage';
import { NoticesPage } from './components/NoticesPage';
import { PaymentModal } from './components/PaymentModal';
import { PresentationPage } from './components/PresentationPage';
import { ProjectileLab } from './components/ProjectileLab';
import { ProjectPage } from './components/ProjectPage';
import { ScholarshipPage } from './components/ScholarshipPage';
import {
  HomeCourseScholarshipsSection,
  ScholarshipFilterTab,
} from './components/ScholarshipShowcase';
import { StudyTipsSection } from './components/StudyTipsSection';
import { UserPanel } from './components/UserPanel';
import {
  AdmissionRecord,
  CourseItem,
  CourseScholarshipWinner,
  DEFAULT_MENTORS,
  MentorProfile,
  NoticeItem,
  PageView,
  PaymentRequest,
  PresentationItem,
  ProgramGroup,
  ProgramId,
  PROGRAMS,
  SavedRegistration,
  ScholarshipWinner,
  SITE_INFO,
  StudyResource,
  TuitionWaiverRequest,
  UserEntitlement,
  UserProfile,
} from './data/siteData';
import { fetchMentors } from './lib/mentorService';
import {
  getInitialContentSnapshot,
  getLatestNotices,
  mergeCoursesWithDefaults,
  mergeNotesWithDefaults,
} from './lib/contentStore';
import { auth, db } from './lib/firebase';
import {
  fetchCoursesFromFirestore,
  fetchNotesFromFirestore,
  fetchNoticesFromFirestore,
  fetchPresentationsFromFirestore,
  fetchSiteConfigFromFirestore,
  registerStudentWithTransaction,
  savePendingAdmissionInFirestore,
} from './lib/firebaseService';
import {
  fetchUserEntitlements,
  fetchUserPayments,
  fetchUserTuitionWaivers,
  getDiscountedPrice,
  getLocalSessionId,
  setLocalSessionId,
  verifySessionMatchesDevice,
} from './lib/platformService';
import {
  fetchCourseScholarships,
  fetchScholarshipWinners,
} from './lib/scholarshipService';

type ProgramFilter = 'all' | ProgramId;

const PAGE_PATHS: Record<PageView, string> = {
  home: '/',
  courses: '/courses',
  projects: '/projects',
  about: '/about',
  presentations: '/presentation',
  notes: '/notes',
  exams: '/exams',
  portal: '/portal',
  notices: '/notices',
  scholarship: '/scholarship',
  admin: '/in-infoadmin',
  mentor: '/info-mentor',
};

function normalizePath(pathname: string): string {
  const cleaned = pathname.toLowerCase().replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

function getPageFromPath(pathname: string): PageView {
  const normalized = normalizePath(pathname);
  const entry = (Object.entries(PAGE_PATHS) as [PageView, string][]).find(
    ([, path]) => path === normalized
  );
  return entry ? entry[0] : 'home';
}

export default function App() {
  const initialContent = useMemo(() => getInitialContentSnapshot(), []);

  const [currentPage, setCurrentPage] = useState<PageView>(() =>
    typeof window !== 'undefined'
      ? getPageFromPath(window.location.pathname)
      : 'home'
  );
  const [courseInitialFilter, setCourseInitialFilter] =
    useState<ProgramFilter>('all');

  // Public content state hydrated live from Firestore with starter defaults
  const [notices, setNotices] = useState<NoticeItem[]>(initialContent.notices);
  const [presentations, setPresentations] = useState<PresentationItem[]>(
    initialContent.presentations
  );
  const [notesAndSuggestions, setNotesAndSuggestions] = useState(
    initialContent.notesAndSuggestions
  );
  const [programs, setPrograms] = useState<ProgramGroup[]>(PROGRAMS);
  const [mentors, setMentors] = useState<MentorProfile[]>(DEFAULT_MENTORS);
  const [pinnedPresentationIds, setPinnedPresentationIds] = useState<string[]>([]);
  const [officialSignatureUrl, setOfficialSignatureUrl] = useState<string>('');
  const [courseScholarships, setCourseScholarships] = useState<
    CourseScholarshipWinner[]
  >([]);
  const [scholarshipWinners, setScholarshipWinners] = useState<
    ScholarshipWinner[]
  >([]);
  const [scholarshipsLoading, setScholarshipsLoading] = useState(true);
  const [aboutScholarshipFilter, setAboutScholarshipFilter] =
    useState<ScholarshipFilterTab>('all');
  const [aboutScholarshipExpanded, setAboutScholarshipExpanded] =
    useState(false);

  // Student User Panel session & unlocks (shared across Notes, Exam Hub & User Panel)
  const [studentUser, setStudentUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<UserProfile | null>(null);
  const [studentEntitlements, setStudentEntitlements] = useState<UserEntitlement[]>([]);
  const [studentPayments, setStudentPayments] = useState<PaymentRequest[]>([]);
  const [studentWaiver, setStudentWaiver] = useState<TuitionWaiverRequest | null>(null);

  const syncStudentState = useCallback(async (u: User | null) => {
    if (!u) {
      setStudentUser(null);
      setStudentProfile(null);
      setStudentEntitlements([]);
      setStudentPayments([]);
      setStudentWaiver(null);
      return;
    }
    const check = await verifySessionMatchesDevice(u);
    if (!check.valid) {
      setStudentUser(null);
      setStudentProfile(null);
      setStudentEntitlements([]);
      setStudentPayments([]);
      setStudentWaiver(null);
      return;
    }
    setStudentUser(u);
    setStudentProfile(check.profile);
    if (u.emailVerified) {
      const [ents, pays, waivers] = await Promise.all([
        fetchUserEntitlements(u.uid),
        fetchUserPayments(u.uid),
        fetchUserTuitionWaivers(u.uid),
      ]);
      setStudentEntitlements(ents);
      setStudentPayments(pays);
      setStudentWaiver(waivers.find((w) => w.status === 'approved') || null);
    } else {
      setStudentWaiver(null);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      syncStudentState(u);
    });
    return () => unsub();
  }, [syncStudentState]);

  // Global real-time single-session watcher: auto-logout older device on ANY page when another device logs in
  useEffect(() => {
    if (!studentUser) return;
    const unsub = onSnapshot(doc(db, 'users', studentUser.uid), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as UserProfile;
      const localSess = getLocalSessionId();
      if (localSess && data.activeSessionId !== localSess) {
        setLocalSessionId('');
        auth.signOut().catch(() => {});
        setStudentUser(null);
        setStudentProfile(null);
        setStudentEntitlements([]);
        setStudentPayments([]);
        setStudentWaiver(null);
      }
    });
    return () => unsub();
  }, [studentUser]);

  const syncPublicContent = useCallback(async () => {
    try {
      const [
        remoteNotices,
        remotePresentations,
        remoteNotes,
        remoteCourses,
        siteConfig,
        remoteMentors,
        remoteCourseScholarships,
        remoteScholarshipWinners,
      ] = await Promise.all([
        fetchNoticesFromFirestore(),
        fetchPresentationsFromFirestore(),
        fetchNotesFromFirestore(),
        fetchCoursesFromFirestore(),
        fetchSiteConfigFromFirestore(),
        fetchMentors(true),
        fetchCourseScholarships(),
        fetchScholarshipWinners(),
      ]);

      setPinnedPresentationIds(siteConfig.pinnedPresentationIds);
      setOfficialSignatureUrl(siteConfig.adminSignatureBase64 || '');
      setMentors(remoteMentors);
      setCourseScholarships(remoteCourseScholarships);
      setScholarshipWinners(remoteScholarshipWinners);

      if (remoteNotices.length > 0) {
        setNotices(remoteNotices.filter((item) => item.published !== false));
      } else {
        setNotices(initialContent.notices);
      }

      if (remotePresentations.length > 0) {
        setPresentations([...remotePresentations, ...initialContent.presentations]);
      } else {
        setPresentations(initialContent.presentations);
      }

      setNotesAndSuggestions(
        mergeNotesWithDefaults(
          remoteNotes,
          initialContent.notesAndSuggestions,
          siteConfig.hiddenNoteIds
        ).filter((n) => n.published !== false)
      );

      setPrograms(
        mergeCoursesWithDefaults(remoteCourses, siteConfig.hiddenCourseIds || []).map(
          (prog) => ({
            ...prog,
            courses: prog.courses.filter((c) => c.published !== false),
          })
        )
      );
    } finally {
      setScholarshipsLoading(false);
    }
  }, [initialContent]);

  useEffect(() => {
    syncPublicContent();
  }, [syncPublicContent]);

  // Modals
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [buyingCourse, setBuyingCourse] = useState<CourseItem | null>(null);
  const [selectedResource, setSelectedResource] =
    useState<StudyResource | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [registerState, setRegisterState] = useState<{
    open: boolean;
    programId: ProgramId;
    subject?: string;
  }>({ open: false, programId: 'hsc' });

  const handleBuyCourse = (course: CourseItem) => {
    if (!studentUser || !studentProfile || !studentUser.emailVerified) {
      handleNavigate('portal');
      return;
    }
    setBuyingCourse(course);
  };

  // Duplicate check + atomic unique REG-20xxxxx transaction (Firestore-only)
  const handleSaveRegistration = async (
    record: SavedRegistration
  ): Promise<{
    duplicate?: boolean;
    existingRegNo?: string;
    regNo?: string;
    firestoreError?: string;
  }> => {
    try {
      const txResult = await registerStudentWithTransaction({
        studentName: record.studentName,
        phone: record.phone,
        institution: record.institution,
        programId: record.programId,
        programTitle: record.programTitle,
        subjects: record.subjects,
        goal: record.goal,
        submittedAt: record.submittedAt,
      });

      if (txResult.duplicate && txResult.existingRegNo) {
        return {
          duplicate: true,
          existingRegNo: txResult.existingRegNo,
        };
      }

      const finalRecord: SavedRegistration = txResult.record!;
      return { regNo: finalRecord.refId };
    } catch (err) {
      return {
        firestoreError:
          err instanceof Error
            ? err.message
            : 'রেজিস্ট্রেশন সেভ করা যায়নি। আবার চেষ্টা করুন।',
      };
    }
  };

  // Saves Pending admission (+ <=60KB photo Base64) directly to Firestore
  const handleSubmitAdmission = async (
    record: AdmissionRecord
  ): Promise<{
    savedToFirestore?: boolean;
    firestoreError?: string;
  }> => {
    try {
      await savePendingAdmissionInFirestore(record);
      return { savedToFirestore: true };
    } catch (err) {
      return {
        savedToFirestore: false,
        firestoreError:
          err instanceof Error
            ? err.message
            : 'ভর্তির আবেদন সেভ করা যায়নি। আবার চেষ্টা করুন।',
      };
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const nextPage = getPageFromPath(window.location.pathname);
      setCurrentPage(nextPage);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (page: PageView, sectionId?: string) => {
    const targetPath = PAGE_PATHS[page];
    if (normalizePath(window.location.pathname) !== targetPath) {
      window.history.pushState({ page }, '', targetPath);
    }

    if (page === 'about' && sectionId !== 'scholarships') {
      setAboutScholarshipFilter('all');
      setAboutScholarshipExpanded(false);
    }

    setCurrentPage(page);
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenCourseScholarships = () => {
    setAboutScholarshipFilter('course');
    setAboutScholarshipExpanded(true);
    handleNavigate('about', 'scholarships');
  };

  const openCoursesWithFilter = (filter: ProgramFilter) => {
    setCourseInitialFilter(filter);
    handleNavigate('courses');
  };

  const openRegister = (programId: ProgramId = 'hsc', subject?: string) => {
    setSelectedCourse(null);
    setRegisterState({ open: true, programId, subject });
  };

  const latestNotices = getLatestNotices(notices, 6);

  if (currentPage === 'admin') {
    return (
      <AdminPanel
        onBackHome={() => handleNavigate('home')}
        onContentChanged={syncPublicContent}
      />
    );
  }

  if (currentPage === 'mentor') {
    return (
      <MentorPanel
        programs={programs}
        onBackHome={() => handleNavigate('home')}
        onContentChanged={syncPublicContent}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F172A]">
      <Navbar
        currentPage={currentPage}
        isSignedIn={Boolean(studentUser)}
        userLabel={studentProfile?.studentName || studentUser?.email || ''}
        onNavigate={handleNavigate}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenRegister={() => openRegister('hsc')}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <>
            {/* ACADEMIC HERO SECTION — Clean institutional identity */}
            <section className="relative overflow-hidden border-b border-[#E2E6EC] bg-[#F8F9FB] physics-grid">
              <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 items-center">
                  <div className="lg:col-span-7 flex flex-col justify-center space-y-5 lg:space-y-6">
                    <p className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-[#A66E12]">
                      {SITE_INFO.tagline} <span aria-hidden="true">·</span>{' '}
                      {SITE_INFO.address}
                    </p>

                    <div className="space-y-3">
                      <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.08] tracking-tight text-[#0B1220] text-balance">
                        {SITE_INFO.brandName}
                      </h1>
                      <p className="text-base md:text-lg font-medium text-[#334155] max-w-2xl">
                        Structured Science Education for SSC, HSC &amp; Undergraduate Learners
                      </p>
                    </div>

                    <p className="max-w-xl font-bn text-[15px] sm:text-base leading-relaxed text-[#475569]">
                      পদার্থবিজ্ঞান, রসায়ন, গণিত ও আইসিটি-তে মুখস্থ নয়—ধারণাগত স্পষ্টতা, নিয়মিত ব্যাচ ভিত্তিক ক্লাস, অধ্যায়ভিত্তিক নোটস এবং মূল্যায়ন পরীক্ষার মাধ্যমে শক্ত ভিত্তি গড়ে তুলুন।
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => openRegister('hsc')}
                        className="inline-flex items-center gap-2 rounded-md bg-[#0B1220] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26] focus-visible:ring-offset-2"
                      >
                        Register Now
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openCoursesWithFilter('all')}
                        className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-medium text-[#0B1220] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
                      >
                        Explore Courses
                      </button>
                    </div>
                  </div>

                  {/* Right: Academic Programs & Pillars Overview Card */}
                  <div className="lg:col-span-5">
                    <div className="rounded-2xl bg-[#0B1220] physics-grid-dark p-6 sm:p-7 text-white border border-white/10 shadow-xl space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#D99A26]">
                            Academic Framework
                          </p>
                          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                            Core Disciplines &amp; Portals
                          </h2>
                        </div>
                        <img
                          src="/assets/ssp_logo.png"
                          alt="SSP Emblem"
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 rounded-full object-cover ring-1 ring-[#D99A26]/50 shrink-0"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => openCoursesWithFilter('all')}
                          className="rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
                        >
                          <GraduationCap className="h-5 w-5 text-[#D99A26] mb-2" />
                          <p className="text-sm font-semibold text-white">Batch Courses</p>
                          <p className="mt-0.5 text-xs text-[#CBD5E1]">
                            SSC, HSC &amp; Undergraduate tracks
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNavigate('notes')}
                          className="rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
                        >
                          <BookOpen className="h-5 w-5 text-[#D99A26] mb-2" />
                          <p className="text-sm font-semibold text-white">Notes &amp; Suggestion</p>
                          <p className="mt-0.5 text-xs text-[#CBD5E1]">
                            Chapter-wise study sheets &amp; PDFs
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNavigate('exams')}
                          className="rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
                        >
                          <ClipboardCheck className="h-5 w-5 text-[#D99A26] mb-2" />
                          <p className="text-sm font-semibold text-white">Exam &amp; Results</p>
                          <p className="mt-0.5 text-xs text-[#CBD5E1]">
                            Scheduled MCQ, CQ &amp; evaluations
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNavigate('scholarship')}
                          className="rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-colors hover:bg-white/10"
                        >
                          <Award className="h-5 w-5 text-[#D99A26] mb-2" />
                          <p className="text-sm font-semibold text-white">Scholarship Exam</p>
                          <p className="mt-0.5 text-xs text-[#CBD5E1]">
                            Institution &amp; individual portals
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* BENGALI MISSION QUOTE BAND — Tuned smaller to stay in 3–4 compact lines */}
            <section className="border-b border-[#E2E6EC] bg-white">
              <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14 text-center">
                <blockquote className="space-y-1 font-bn text-[15px] sm:text-[17px] md:text-[18px] font-medium leading-[1.65] text-[#0B1220]">
                  {SITE_INFO.missionQuoteBn.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </blockquote>
                <p className="mt-4 text-xs tracking-wide text-[#64748B]">
                  {SITE_INFO.instructorName} <span aria-hidden="true">·</span>{' '}
                  Founder, {SITE_INFO.brandName}
                </p>
              </div>
            </section>

            {/* NOTICE BOARD + TOP COURSE SCHOLARSHIPS (Left) & PRESENTATION GUIDE (Right) */}
            <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <div className="lg:col-span-7 space-y-6">
                  {/* NOTICE BOARD BOX (Latest 5–6 headlines + All Notice button) */}
                  <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] bg-[#F8F9FB] px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-2.5">
                        <Bell className="h-4.5 w-4.5 text-[#A66E12]" />
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220]">
                          Notice Board
                        </h2>
                      </div>
                      <p className="font-bn text-xs text-[#64748B]">
                        সর্বশেষ {latestNotices.length}টি প্রকাশিত নোটিশ (সর্বোচ্চ ৬টি)
                      </p>
                    </div>

                    <ul className="divide-y divide-[#E2E6EC]">
                      {latestNotices.map((notice) => (
                        <li key={notice.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedNotice(notice)}
                            className="group flex w-full flex-col gap-1.5 px-5 py-3.5 sm:px-6 text-left transition-colors hover:bg-[#F8F9FB] sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="font-bn text-[15px] font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors truncate flex items-center gap-2">
                                {notice.pinned && (
                                  <Pin className="h-3.5 w-3.5 shrink-0 fill-[#D99A26] text-[#A66E12]" />
                                )}
                                <span className="truncate">{notice.bnTitle}</span>
                              </p>
                              <p className="text-xs text-[#64748B] flex flex-wrap items-center gap-x-1.5">
                                {notice.pinned && (
                                  <span className="text-[#A66E12] font-semibold">
                                    Pinned ·
                                  </span>
                                )}
                                <span>{notice.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num">{notice.date}</span>
                                {(notice.pdfData || notice.pdfUrl) && (
                                  <span className="inline-flex items-center gap-1 rounded bg-[#FDF6E7] px-1.5 py-0.5 text-[10px] font-semibold text-[#A66E12] border border-[#D99A26]/30">
                                    <FileText className="h-3 w-3" />
                                    PDF
                                  </span>
                                )}
                                {notice.isIntro && (
                                  <span className="text-[#A66E12] font-medium">
                                    · Introductory
                                  </span>
                                )}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0B1220] shrink-0 group-hover:text-[#A66E12]">
                              {notice.pdfData || notice.pdfUrl ? 'Open PDF' : 'Read'}
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>

                    <div className="border-t border-[#E2E6EC] bg-[#F8F9FB]/60 px-5 py-3 sm:px-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleNavigate('notices')}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B1220] hover:bg-[#0B1220] hover:text-white hover:border-[#0B1220] transition-colors"
                      >
                        All Notice
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* TOP COURSE SCHOLARSHIP RECIPIENTS PORTFOLIO */}
                  <HomeCourseScholarshipsSection
                    courseScholarships={courseScholarships}
                    loading={scholarshipsLoading}
                    embedded
                    onSeeAll={handleOpenCourseScholarships}
                  />
                </div>

                {/* Right: Quick Start Guide Presentation */}
                <div className="lg:col-span-5">
                  <HowToGuide
                    compact
                    onNavigate={handleNavigate}
                    onOpenRegister={() => openRegister('hsc')}
                  />
                </div>
              </div>
            </section>

            {/* STUDY INSPIRATION & MOTIVATIONAL ADVICE */}
            <StudyTipsSection />

            {/* INTERACTIVE PHYSICS CONCEPT LAB */}
            <div className="border-t border-[#E2E6EC] bg-[#FFFFFF]/60">
              <ProjectileLab />
            </div>

            {/* REGISTRATION CALLOUT BAND (No Admission button outside Courses page) */}
            <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
              <div className="rounded-2xl bg-[#0B1220] physics-grid-dark px-6 py-10 sm:px-10 sm:py-12 text-white">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-2xl space-y-3">
                    <p className="text-xs font-medium tracking-wide text-[#D99A26]">
                      New Batch Registration · {SITE_INFO.address}
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
                      Start Your Journey Toward Academic Confidence
                    </h2>
                    <p className="font-bn text-base text-[#CBD5E1]">
                      ব্যাচের সময়সূচি ও কোর্স সংক্রান্ত বিস্তারিত জানতে রেজিস্ট্রেশন করুন অথবা Courses পেজ থেকে সব প্রোগ্রাম দেখুন।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => openRegister('hsc')}
                      className="inline-flex items-center gap-2 rounded-md bg-[#D99A26] px-6 py-3 text-sm font-semibold text-[#0B1220] transition-colors hover:bg-[#E5AA38] whitespace-nowrap"
                    >
                      Register Now
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openCoursesWithFilter('all')}
                      className="inline-flex items-center gap-2 rounded-md border border-white/25 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
                    >
                      Courses
                    </button>
                    <a
                      href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Message on WhatsApp"
                      className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-3 text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="h-4 w-4 text-[#22C55E]" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* FOUNDER INTRODUCTION SECTION — Placed near bottom above Footer with circular portrait */}
            <section className="border-t border-[#E2E6EC] bg-white">
              <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
                <div className="mx-auto max-w-4xl rounded-2xl border border-[#E2E6EC] bg-[#FAF8F3] p-6 sm:p-10 flex flex-col sm:flex-row items-center gap-7 sm:gap-10">
                  <div className="h-36 w-36 sm:h-44 sm:w-44 shrink-0 overflow-hidden rounded-full border-4 border-white shadow-md ring-2 ring-[#D99A26]/60 bg-[#0B1220]">
                    <img
                      src={SITE_INFO.instructorPhoto}
                      alt={`${SITE_INFO.instructorName} — Founder, ${SITE_INFO.brandName}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top scale-105"
                    />
                  </div>
                  <div className="text-center sm:text-left space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#A66E12]">
                      Founder &amp; Academic Director
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-[#0B1220]">
                      {SITE_INFO.instructorName}
                    </h2>
                    <p className="text-sm font-medium text-[#334155]">
                      {SITE_INFO.instructorDegree}
                      <span className="mx-2 text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                      {SITE_INFO.instructorRole}
                    </p>
                    <p className="font-bn text-sm leading-relaxed text-[#475569] max-w-xl">
                      বিজ্ঞান শিক্ষাকে সহজ, যুক্তিনির্ভর ও ভয়মুক্ত করার লক্ষ্যেই {SITE_INFO.shortName}-এর যাত্রা। প্রতিটি শিক্ষার্থীর মূল ধারণা শক্তিশালী করাই আমাদের প্রধান অঙ্গীকার।
                    </p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => handleNavigate('about')}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1220] hover:text-[#A66E12] transition-colors"
                      >
                        Meet Our Mentors &amp; Team
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {currentPage === 'courses' && (
          <CoursesPage
            key={courseInitialFilter}
            initialFilter={courseInitialFilter}
            programs={programs}
            entitlements={studentEntitlements}
            payments={studentPayments}
            tuitionWaiver={studentWaiver}
            onSelectCourse={(course) => setSelectedCourse(course)}
            onBuyCourse={handleBuyCourse}
            onOpenRegister={(progId, subj) => openRegister(progId, subj)}
            onOpenPortal={() => handleNavigate('portal')}
          />
        )}

        {currentPage === 'projects' && (
          <ProjectPage
            onSelectResource={(res) => setSelectedResource(res)}
            onOpenRegister={() => openRegister('hsc')}
          />
        )}

        {currentPage === 'presentations' && (
          <PresentationPage
            presentations={presentations}
            pinnedIds={pinnedPresentationIds}
          />
        )}

        {currentPage === 'notes' && (
          <NotesPage
            items={notesAndSuggestions}
            user={studentUser}
            profile={studentProfile}
            entitlements={studentEntitlements}
            payments={studentPayments}
            onNavigate={handleNavigate}
            onPaymentSubmitted={(payment) =>
              setStudentPayments((prev) => [payment, ...prev])
            }
          />
        )}

        {currentPage === 'exams' && (
          <ExamHubPage
            user={studentUser}
            profile={studentProfile}
            entitlements={studentEntitlements}
            payments={studentPayments}
            onNavigate={handleNavigate}
            onPaymentSubmitted={(payment) =>
              setStudentPayments((prev) => [payment, ...prev])
            }
            onOpenRegister={() => openRegister('hsc')}
            onSubmitAdmission={handleSubmitAdmission}
          />
        )}

        {currentPage === 'portal' && (
          <UserPanel
            notes={notesAndSuggestions}
            officialSignatureUrl={officialSignatureUrl}
            onNavigate={handleNavigate}
            onOpenRegister={() => openRegister('hsc')}
            onAuthChanged={() => syncStudentState(auth.currentUser)}
          />
        )}

        {currentPage === 'notices' && (
          <NoticesPage
            notices={notices}
            onSelectNotice={(n) => setSelectedNotice(n)}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentPage === 'scholarship' && <ScholarshipPage />}

        {currentPage === 'about' && (
          <AboutPage
            mentors={mentors}
            courseScholarships={courseScholarships}
            scholarshipWinners={scholarshipWinners}
            scholarshipsLoading={scholarshipsLoading}
            initialScholarshipFilter={aboutScholarshipFilter}
            initialExpandScholarships={aboutScholarshipExpanded}
            onOpenRegister={() => openRegister('hsc')}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* MODALS */}
      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          isUnlocked={studentEntitlements.some(
            (e) => e.targetType === 'course' && e.targetId === selectedCourse.id
          )}
          isPending={studentPayments.some(
            (p) =>
              p.targetType === 'course' &&
              p.targetId === selectedCourse.id &&
              p.status === 'pending'
          )}
          tuitionWaiver={studentWaiver}
          onBuy={handleBuyCourse}
          onOpenPortal={() => handleNavigate('portal')}
          onClose={() => setSelectedCourse(null)}
          onEnroll={(progId, subj) => openRegister(progId, subj)}
        />
      )}

      {buyingCourse && studentUser && studentProfile && (() => {
        const priceInfo = getDiscountedPrice(
          buyingCourse.price || 0,
          studentWaiver,
          buyingCourse.programId
        );
        return (
          <PaymentModal
            user={studentUser}
            profile={studentProfile}
            targetType="course"
            targetId={buyingCourse.id}
            targetTitle={`${buyingCourse.title}${buyingCourse.batchName ? ` (${buyingCourse.batchName})` : ''}`}
            studentClass={
              buyingCourse.academicClass
                ? buyingCourse.academicClass
                : buyingCourse.programId === 'ssc'
                ? 'SSC'
                : buyingCourse.programId === 'hsc'
                ? 'HSC'
                : buyingCourse.programId === 'undergraduate'
                ? 'Undergraduate'
                : 'All'
            }
            subject={buyingCourse.subject || buyingCourse.title}
            amount={priceInfo.finalPrice}
            originalAmount={priceInfo.applied ? priceInfo.originalPrice : undefined}
            waiverPercent={priceInfo.applied ? priceInfo.discountPercent : undefined}
            onClose={() => setBuyingCourse(null)}
            onSubmitted={(payment) => {
              setStudentPayments((prev) => [payment, ...prev]);
            }}
          />
        );
      })()}

      {selectedResource && (
        <ResourceModal
          resource={selectedResource}
          onClose={() => setSelectedResource(null)}
        />
      )}

      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          officialSignatureUrl={officialSignatureUrl}
          onClose={() => setSelectedNotice(null)}
        />
      )}

      {registerState.open && (
        <RegisterModal
          initialProgramId={registerState.programId}
          initialSubject={registerState.subject}
          onSaveRegistration={handleSaveRegistration}
          onClose={() =>
            setRegisterState((prev) => ({ ...prev, open: false }))
          }
        />
      )}

      {searchOpen && (
        <SearchModal
          courses={programs.flatMap((p) => p.courses)}
          onClose={() => setSearchOpen(false)}
          onSelectCourse={(course) => setSelectedCourse(course)}
          onSelectResource={(res) => setSelectedResource(res)}
          onNavigate={handleNavigate}
        />
      )}
    </div>
  );
}
