/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowRight, ArrowUpRight, Bell, FileText, MessageCircle, Pin } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdminPanel } from './components/AdminPanel';
import { CoursesPage } from './components/CoursesPage';
import { ExamHubPage } from './components/ExamHubPage';
import { Footer } from './components/Footer';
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
import { PresentationPage } from './components/PresentationPage';
import { ProjectileLab } from './components/ProjectileLab';
import { ProjectPage } from './components/ProjectPage';
import { UserPanel } from './components/UserPanel';
import {
  AdmissionRecord,
  CourseItem,
  NoticeItem,
  PageView,
  PaymentRequest,
  PresentationItem,
  ProgramId,
  PROGRAMS,
  SavedRegistration,
  SITE_INFO,
  StudyResource,
  UserEntitlement,
  UserProfile,
} from './data/siteData';
import {
  getInitialContentSnapshot,
  getLatestNotices,
  mergeNotesWithDefaults,
} from './lib/contentStore';
import { auth } from './lib/firebase';
import {
  fetchNotesFromFirestore,
  fetchNoticesFromFirestore,
  fetchPresentationsFromFirestore,
  fetchSiteConfigFromFirestore,
  registerStudentWithTransaction,
  savePendingAdmissionInFirestore,
} from './lib/firebaseService';
import {
  sendAdmissionToSheet,
  sendRegistrationToSheet,
} from './lib/googleSheets';
import {
  fetchUserEntitlements,
  fetchUserPayments,
  verifySessionMatchesDevice,
} from './lib/platformService';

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
  admin: '/admin',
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
  const [pinnedPresentationIds, setPinnedPresentationIds] = useState<string[]>([]);

  // Student User Panel session & unlocks (shared across Notes, Exam Hub & User Panel)
  const [studentUser, setStudentUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<UserProfile | null>(null);
  const [studentEntitlements, setStudentEntitlements] = useState<UserEntitlement[]>([]);
  const [studentPayments, setStudentPayments] = useState<PaymentRequest[]>([]);

  const syncStudentState = useCallback(async (u: User | null) => {
    if (!u) {
      setStudentUser(null);
      setStudentProfile(null);
      setStudentEntitlements([]);
      setStudentPayments([]);
      return;
    }
    const check = await verifySessionMatchesDevice(u);
    if (!check.valid) {
      setStudentUser(null);
      setStudentProfile(null);
      setStudentEntitlements([]);
      setStudentPayments([]);
      return;
    }
    setStudentUser(u);
    setStudentProfile(check.profile);
    if (u.emailVerified) {
      const [ents, pays] = await Promise.all([
        fetchUserEntitlements(u.uid),
        fetchUserPayments(u.uid),
      ]);
      setStudentEntitlements(ents);
      setStudentPayments(pays);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      syncStudentState(u);
    });
    return () => unsub();
  }, [syncStudentState]);

  const syncPublicContent = useCallback(async () => {
    const [remoteNotices, remotePresentations, remoteNotes, siteConfig] =
      await Promise.all([
        fetchNoticesFromFirestore(),
        fetchPresentationsFromFirestore(),
        fetchNotesFromFirestore(),
        fetchSiteConfigFromFirestore(),
      ]);

    setPinnedPresentationIds(siteConfig.pinnedPresentationIds);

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
      )
    );
  }, [initialContent]);

  useEffect(() => {
    syncPublicContent();
  }, [syncPublicContent]);

  // Modals
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [selectedResource, setSelectedResource] =
    useState<StudyResource | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [registerState, setRegisterState] = useState<{
    open: boolean;
    programId: ProgramId;
    subject?: string;
  }>({ open: false, programId: 'hsc' });

  // Duplicate check + sequential SSP-REG-YYYY-XXXX transaction + existing Google Sheets POST
  const handleSaveRegistration = async (
    record: SavedRegistration
  ): Promise<{
    syncedToSheet: boolean;
    sheetError?: string;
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
          syncedToSheet: false,
          duplicate: true,
          existingRegNo: txResult.existingRegNo,
        };
      }

      const finalRecord: SavedRegistration = txResult.record!;
      try {
        await sendRegistrationToSheet(finalRecord);
        return { syncedToSheet: true, regNo: finalRecord.refId };
      } catch (sheetErr) {
        return {
          syncedToSheet: false,
          regNo: finalRecord.refId,
          sheetError:
            sheetErr instanceof Error
              ? sheetErr.message
              : 'Could not reach Google Sheets right now.',
        };
      }
    } catch (err) {
      return {
        syncedToSheet: false,
        firestoreError:
          err instanceof Error
            ? err.message
            : 'Firestore-এ রেজিস্ট্রেশন সেভ করা যায়নি।',
      };
    }
  };

  // Saves Pending admission (+ <=60KB photo Base64) to Firestore and preserves Sheets POST
  const handleSubmitAdmission = async (
    record: AdmissionRecord
  ): Promise<{
    syncedToSheet: boolean;
    sheetError?: string;
    savedToFirestore?: boolean;
    firestoreError?: string;
  }> => {
    try {
      await savePendingAdmissionInFirestore(record);
    } catch (err) {
      return {
        syncedToSheet: false,
        savedToFirestore: false,
        firestoreError:
          err instanceof Error
            ? err.message
            : 'Firestore-এ ভর্তির আবেদন সেভ করা যায়নি।',
      };
    }

    try {
      await sendAdmissionToSheet(record);
      return { syncedToSheet: true, savedToFirestore: true };
    } catch (err) {
      return {
        syncedToSheet: false,
        savedToFirestore: true,
        sheetError:
          err instanceof Error
            ? err.message
            : 'Could not reach Google Sheets right now.',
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F172A]">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenRegister={() => openRegister('hsc')}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <>
            {/* HERO SECTION — Side-by-side from tablet/desktop upward */}
            <section className="relative overflow-hidden border-b border-[#E2E6EC] bg-[#F8F9FB] physics-grid">
              <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-8 lg:gap-10 items-stretch">
                  <div className="md:col-span-7 flex flex-col justify-center space-y-5 lg:space-y-6">
                    <p className="text-xs sm:text-sm font-medium tracking-wide text-[#A66E12]">
                      {SITE_INFO.shortName} <span aria-hidden="true">·</span>{' '}
                      {SITE_INFO.address}
                    </p>

                    <div className="space-y-2.5 lg:space-y-3">
                      <h1 className="font-display text-4xl md:text-[42px] lg:text-[56px] font-semibold leading-[1.08] tracking-tight text-[#0B1220] text-balance">
                        {SITE_INFO.instructorName}
                      </h1>
                      <p className="text-base md:text-lg lg:text-xl font-medium text-[#334155]">
                        {SITE_INFO.instructorDegree}
                        <span
                          className="mx-2 text-[#94A3B8]"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        {SITE_INFO.instructorRole}
                      </p>
                    </div>

                    <p className="max-w-xl text-[15px] sm:text-base leading-relaxed text-[#475569]">
                      Concept-first mentoring in Physics, Chemistry, Mathematics, and ICT for SSC, HSC, and Undergraduate students—built around clarity, logic, and confidence.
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

                  {/* Right: Observatory portrait frame beside headline */}
                  <div className="md:col-span-5 flex items-stretch">
                    <div className="relative w-full overflow-hidden rounded-2xl bg-[#0B1220] physics-grid-dark pt-6 px-4 sm:px-6 flex items-end justify-center min-h-[300px] md:min-h-[340px] lg:min-h-[410px]">
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                        viewBox="0 0 420 440"
                        fill="none"
                        aria-hidden="true"
                      >
                        <ellipse
                          cx="210"
                          cy="210"
                          rx="178"
                          ry="86"
                          stroke="#D99A26"
                          strokeWidth="1"
                          transform="rotate(-24 210 210)"
                        />
                        <ellipse
                          cx="210"
                          cy="210"
                          rx="155"
                          ry="62"
                          stroke="#FFFFFF"
                          strokeOpacity="0.4"
                          strokeWidth="0.75"
                          transform="rotate(28 210 210)"
                        />
                        <circle cx="340" cy="115" r="3.5" fill="#D99A26" />
                        <circle
                          cx="85"
                          cy="285"
                          r="2.5"
                          fill="#FFFFFF"
                          fillOpacity="0.6"
                        />
                      </svg>
                      <img
                        src={SITE_INFO.instructorPhoto}
                        alt="Md. Nazmul Huda, Physics Instructor and Mentor"
                        referrerPolicy="no-referrer"
                        className="relative z-10 h-[315px] md:h-[345px] lg:h-[420px] w-auto object-contain object-bottom scale-[1.16] origin-bottom drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                  </div>
                </div>

                {/* 4-column program index strip */}
                <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#E2E6EC] pt-7 md:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => openCoursesWithFilter('ssc')}
                    className="text-left group"
                  >
                    <p className="text-xs text-[#64748B]">SSC Program</p>
                    <p className="mt-1 text-sm font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                      Physics · Chemistry · Math
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCoursesWithFilter('hsc')}
                    className="text-left group"
                  >
                    <p className="text-xs text-[#64748B]">HSC Program</p>
                    <p className="mt-1 text-sm font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                      Physics 1st, 2nd · ICT
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCoursesWithFilter('undergraduate')}
                    className="text-left group"
                  >
                    <p className="text-xs text-[#64748B]">Undergraduate</p>
                    <p className="mt-1 text-sm font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                      Major · Non-Major · ICT
                    </p>
                  </button>
                  <a
                    href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-left group"
                  >
                    <p className="text-xs text-[#64748B]">Direct WhatsApp</p>
                    <p className="mt-1 font-mono-num text-sm font-semibold text-[#0B1220] group-hover:text-[#16A34A] transition-colors">
                      {SITE_INFO.whatsappDisplay}
                    </p>
                  </a>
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

            {/* NOTICE BOARD BOX (Latest 5–6 headlines + All Notice button) */}
            <section className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 lg:px-8">
              <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] bg-[#F8F9FB] px-6 py-4">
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
                        className="group flex w-full flex-col gap-1.5 px-6 py-4 text-left transition-colors hover:bg-[#F8F9FB] sm:flex-row sm:items-center sm:justify-between"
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

                <div className="border-t border-[#E2E6EC] bg-[#F8F9FB]/60 px-6 py-3.5 flex items-center justify-between gap-4">
                  <p className="font-bn text-xs text-[#64748B]">
                    ভবিষ্যতে Admin Panel থেকে পোস্ট করা নতুন নোটিশ এখানে স্বয়ংক্রিয়ভাবে যুক্ত হবে।
                  </p>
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
            </section>

            {/* COURSES OVERVIEW (Compact links into standalone Courses page) */}
            <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#A66E12]">
                    Academic Curriculum
                  </p>
                  <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B1220]">
                    Courses &amp; Programs
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openCoursesWithFilter('all')}
                  className="inline-flex items-center gap-1.5 self-start sm:self-auto text-sm font-semibold text-[#0B1220] hover:text-[#A66E12] transition-colors"
                >
                  View All Courses
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {PROGRAMS.map((program, idx) => (
                  <button
                    key={program.id}
                    type="button"
                    onClick={() => openCoursesWithFilter(program.id)}
                    className="group rounded-xl border border-[#E2E6EC] bg-white p-6 text-left transition-all hover:border-[#0B1220]/30 hover:-translate-y-0.5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold text-[#A66E12]">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {program.levelLabel}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-2xl font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                        {program.title}
                      </h3>
                      <p className="mt-1 font-bn text-xs text-[#64748B]">
                        {program.bnTitle}
                      </p>
                      <p className="mt-3 text-sm text-[#475569]">
                        {program.courses.map((c) => c.title).join(' · ')}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1220] group-hover:text-[#A66E12]">
                      Open Program
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </section>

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
                      className="inline-flex items-center gap-2 rounded-md px-3 py-3 text-sm font-medium text-[#CBD5E1] hover:text-white transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="h-4 w-4 text-[#22C55E]" />
                      {SITE_INFO.whatsappDisplay}
                    </a>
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
            onSelectCourse={(course) => setSelectedCourse(course)}
            onOpenRegister={(progId, subj) => openRegister(progId, subj)}
            onSubmitAdmission={handleSubmitAdmission}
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
          />
        )}

        {currentPage === 'portal' && (
          <UserPanel
            notes={notesAndSuggestions}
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

        {currentPage === 'about' && (
          <AboutPage onOpenRegister={() => openRegister('hsc')} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* MODALS */}
      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
          onEnroll={(progId, subj) => openRegister(progId, subj)}
        />
      )}

      {selectedResource && (
        <ResourceModal
          resource={selectedResource}
          onClose={() => setSelectedResource(null)}
        />
      )}

      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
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
          onClose={() => setSearchOpen(false)}
          onSelectCourse={(course) => setSelectedCourse(course)}
          onSelectResource={(res) => setSelectedResource(res)}
          onNavigate={handleNavigate}
        />
      )}
    </div>
  );
}
