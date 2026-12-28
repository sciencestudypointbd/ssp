/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from 'firebase/auth';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdmissionPage } from './components/AdmissionPage';
import { Footer } from './components/Footer';
import {
  CourseDetailModal,
  RegisterModal,
  ResourceModal,
  SearchModal,
} from './components/Modals';
import { Navbar } from './components/Navbar';
import { ProjectileLab } from './components/ProjectileLab';
import { ProjectPage } from './components/ProjectPage';
import { SheetsSyncModal } from './components/SheetsSyncModal';
import {
  AdmissionRecord,
  CourseItem,
  PageView,
  ProgramId,
  PROGRAMS,
  SavedRegistration,
  SITE_INFO,
  StudyResource,
} from './data/siteData';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  appendAdmissionRow,
  appendRegistrationRow,
  ensureTabsAndHeaders,
  fetchSheetAdmissions,
  fetchSheetRegistrations,
  getSavedSpreadsheetId,
  SheetMetadata,
  SheetsApiError,
} from './lib/googleSheets';

type ProgramFilter = 'all' | ProgramId;

const REGS_STORAGE_KEY = 'ssp_registrations_v1';
const ADMS_STORAGE_KEY = 'ssp_admissions_v1';

function loadList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveList<T>(key: string, list: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function mergeByKey<T>(
  primary: T[],
  secondary: T[],
  keyFn: (item: T) => string
): T[] {
  const map = new Map<string, T>();
  for (const item of [...primary, ...secondary]) {
    const k = keyFn(item).toUpperCase();
    if (k && !map.has(k)) {
      map.set(k, item);
    }
  }
  return Array.from(map.values());
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [programFilter, setProgramFilter] = useState<ProgramFilter>('all');

  // Persisted registrations & admissions (synced with Google Sheets when signed in)
  const [registrations, setRegistrations] = useState<SavedRegistration[]>(() =>
    loadList<SavedRegistration>(REGS_STORAGE_KEY)
  );
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>(() =>
    loadList<AdmissionRecord>(ADMS_STORAGE_KEY)
  );

  // Google Sheets OAuth state (token held strictly in memory)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [spreadsheetMeta, setSpreadsheetMeta] = useState<SheetMetadata | null>(
    null
  );

  // Modals
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [selectedResource, setSelectedResource] = useState<StudyResource | null>(
    null
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [sheetsOpen, setSheetsOpen] = useState(false);
  const [registerState, setRegisterState] = useState<{
    open: boolean;
    programId: ProgramId;
    subject?: string;
  }>({ open: false, programId: 'hsc' });

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setAccessToken(token);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
      }
    );
    return unsubscribe;
  }, []);

  // Rehydrate saved spreadsheet metadata when signed in
  useEffect(() => {
    if (!accessToken) return;
    const savedId = getSavedSpreadsheetId();
    if (!savedId || spreadsheetMeta?.spreadsheetId === savedId) return;

    let cancelled = false;
    (async () => {
      try {
        const meta = await ensureTabsAndHeaders(accessToken, savedId);
        if (cancelled) return;
        setSpreadsheetMeta(meta);
        const [remoteRegs, remoteAdms] = await Promise.all([
          fetchSheetRegistrations(accessToken, savedId),
          fetchSheetAdmissions(accessToken, savedId),
        ]);
        if (cancelled) return;
        handleRemoteDataLoaded(remoteRegs, remoteAdms);
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 401) {
          handleAuthExpired();
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const handleAuthExpired = () => {
    clearAccessToken();
    setAccessToken(null);
    setGoogleUser(null);
    setAuthNotice('Your Google session expired. Please sign in again to sync with Google Sheets.');
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
      }
    } catch {
      setAuthNotice(
        'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logout();
    setGoogleUser(null);
    setAccessToken(null);
  };

  const handleRemoteDataLoaded = (
    remoteRegs: SavedRegistration[],
    remoteAdms: AdmissionRecord[]
  ) => {
    setRegistrations((prev) => {
      const merged = mergeByKey(prev, remoteRegs, (r) => r.refId);
      saveList(REGS_STORAGE_KEY, merged);
      return merged;
    });
    setAdmissions((prev) => {
      const merged = mergeByKey(prev, remoteAdms, (a) => a.rollNo);
      saveList(ADMS_STORAGE_KEY, merged);
      return merged;
    });
  };

  const handleSaveRegistration = async (
    record: SavedRegistration
  ): Promise<{ syncedToSheet: boolean; sheetError?: string }> => {
    const updated = [record, ...registrations.filter((r) => r.refId !== record.refId)];
    setRegistrations(updated);
    saveList(REGS_STORAGE_KEY, updated);

    if (accessToken && spreadsheetMeta) {
      try {
        await appendRegistrationRow(
          accessToken,
          spreadsheetMeta.spreadsheetId,
          record
        );
        return { syncedToSheet: true };
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 401) {
          handleAuthExpired();
          return {
            syncedToSheet: false,
            sheetError: 'Google session expired — reconnect to sync this row.',
          };
        }
        return {
          syncedToSheet: false,
          sheetError: err instanceof Error ? err.message : 'Sheet sync failed.',
        };
      }
    }
    return { syncedToSheet: false };
  };

  const handleSubmitAdmission = async (
    record: AdmissionRecord
  ): Promise<{ syncedToSheet: boolean; sheetError?: string }> => {
    const updated = [record, ...admissions.filter((a) => a.rollNo !== record.rollNo)];
    setAdmissions(updated);
    saveList(ADMS_STORAGE_KEY, updated);

    if (accessToken && spreadsheetMeta) {
      try {
        await appendAdmissionRow(
          accessToken,
          spreadsheetMeta.spreadsheetId,
          record
        );
        return { syncedToSheet: true };
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 401) {
          handleAuthExpired();
          return {
            syncedToSheet: false,
            sheetError: 'Google session expired — reconnect to sync this row.',
          };
        }
        return {
          syncedToSheet: false,
          sheetError: err instanceof Error ? err.message : 'Sheet sync failed.',
        };
      }
    }
    return { syncedToSheet: false };
  };

  const handleNavigate = (page: PageView, sectionId?: string) => {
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

  const openRegister = (programId: ProgramId = 'hsc', subject?: string) => {
    setSelectedCourse(null);
    setRegisterState({ open: true, programId, subject });
  };

  const filteredPrograms =
    programFilter === 'all'
      ? PROGRAMS
      : PROGRAMS.filter((p) => p.id === programFilter);

  const sheetsConnected = Boolean(accessToken && spreadsheetMeta);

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
            {/* HERO SECTION — Always clean side-by-side from tablet/desktop upward */}
            <section className="relative overflow-hidden border-b border-[#E2E6EC] bg-[#F8F9FB] physics-grid">
              <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-8 lg:gap-10 items-stretch">
                  {/* Left: Editorial headline & CTA */}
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
                        <span className="mx-2 text-[#94A3B8]" aria-hidden="true">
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
                        onClick={() => handleNavigate('admission')}
                        className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-medium text-[#0B1220] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
                      >
                        Admission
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

                {/* Clean 4-column program index strip below hero */}
                <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#E2E6EC] pt-7 md:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => {
                      setProgramFilter('ssc');
                      handleNavigate('home', 'courses');
                    }}
                    className="text-left group"
                  >
                    <p className="text-xs text-[#64748B]">SSC Program</p>
                    <p className="mt-1 text-sm font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                      Physics · Chemistry · Math
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProgramFilter('hsc');
                      handleNavigate('home', 'courses');
                    }}
                    className="text-left group"
                  >
                    <p className="text-xs text-[#64748B]">HSC Program</p>
                    <p className="mt-1 text-sm font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                      Physics 1st, 2nd · ICT
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProgramFilter('undergraduate');
                      handleNavigate('home', 'courses');
                    }}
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

            {/* BENGALI MISSION QUOTE BAND */}
            <section className="border-b border-[#E2E6EC] bg-white">
              <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20 text-center">
                <p
                  aria-hidden="true"
                  className="font-display text-5xl leading-none text-[#D99A26] select-none"
                >
                  “
                </p>
                <blockquote className="mt-2 space-y-2.5 font-bn text-xl sm:text-2xl font-medium leading-[1.65] text-[#0B1220] text-balance">
                  {SITE_INFO.missionQuoteBn.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </blockquote>
                <p className="mt-6 text-xs sm:text-sm tracking-wide text-[#64748B]">
                  {SITE_INFO.instructorName} <span aria-hidden="true">·</span>{' '}
                  Founder, {SITE_INFO.brandName}
                </p>
              </div>
            </section>

            {/* COURSES & PROGRAMS */}
            <section
              id="courses"
              className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20 scroll-mt-20"
            >
              <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-12">
                <div className="max-w-xl">
                  <p className="text-xs font-medium tracking-wide text-[#A66E12]">
                    Academic Curriculum
                  </p>
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B1220]">
                    Courses &amp; Programs
                  </h2>
                  <p className="mt-2 text-[15px] text-[#475569]">
                    Select any subject below to explore key syllabus topics and register for the upcoming batch.
                  </p>
                </div>

                {/* Interactive filter tabs */}
                <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#E2E6EC]/60 p-1 self-start md:self-auto">
                  {(
                    [
                      { id: 'all', label: 'All Programs' },
                      { id: 'ssc', label: 'SSC' },
                      { id: 'hsc', label: 'HSC' },
                      { id: 'undergraduate', label: 'Undergraduate' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProgramFilter(tab.id)}
                      className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                        programFilter === tab.id
                          ? 'bg-white text-[#0B1220] shadow-xs'
                          : 'text-[#475569] hover:text-[#0B1220]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`grid grid-cols-1 gap-8 ${
                  filteredPrograms.length === 1
                    ? 'max-w-2xl'
                    : 'lg:grid-cols-3'
                }`}
              >
                {filteredPrograms.map((program, pIdx) => (
                  <div
                    key={program.id}
                    className="rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-7 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-mono-num text-xs font-semibold text-[#A66E12]">
                          {String(pIdx + 1).padStart(2, '0')}.
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {program.levelLabel}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-2xl font-semibold text-[#0B1220]">
                        {program.title}
                      </h3>
                      <p className="mt-0.5 font-bn text-xs text-[#64748B]">
                        {program.bnTitle}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                        {program.description}
                      </p>

                      {/* Clickable subject ledger */}
                      <ul className="mt-6 divide-y divide-[#E2E6EC] border-t border-b border-[#E2E6EC]">
                        {program.courses.map((course) => (
                          <li key={course.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedCourse(course)}
                              className="group flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:text-[#A66E12]"
                            >
                              <div>
                                <p className="text-[15px] font-semibold text-[#0B1220] group-hover:text-[#A66E12] transition-colors">
                                  {course.title}
                                </p>
                                <p className="font-bn text-xs text-[#64748B]">
                                  {course.bnTitle}
                                </p>
                              </div>
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#A66E12]" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openRegister(program.id)}
                        className="text-sm font-semibold text-[#0B1220] hover:text-[#A66E12] inline-flex items-center gap-1.5 transition-colors"
                      >
                        Enroll in {program.title}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* INTERACTIVE PHYSICS CONCEPT LAB */}
            <div className="border-t border-[#E2E6EC] bg-[#FFFFFF]/60">
              <ProjectileLab />
            </div>

            {/* ADMISSION CALLOUT BAND */}
            <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
              <div className="rounded-2xl bg-[#0B1220] physics-grid-dark px-6 py-10 sm:px-10 sm:py-12 text-white">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-2xl space-y-3">
                    <p className="text-xs font-medium tracking-wide text-[#D99A26]">
                      New Batch Admission · {SITE_INFO.address}
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
                      Start Your Journey Toward Academic Confidence
                    </h2>
                    <p className="font-bn text-base text-[#CBD5E1]">
                      ভর্তি, ব্যাচের সময়সূচি ও ফি সংক্রান্ত বিস্তারিত জানতে রেজিস্ট্রেশন করুন অথবা সরাসরি ভর্তি পেজে গিয়ে আপনার রেজি নং দিয়ে ভর্তি রোল সংগ্রহ করুন।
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
                      onClick={() => handleNavigate('admission')}
                      className="inline-flex items-center gap-2 rounded-md border border-white/25 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
                    >
                      Admission Page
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

        {currentPage === 'admission' && (
          <AdmissionPage
            registrations={registrations}
            admissions={admissions}
            sheetsConnected={sheetsConnected}
            sheetUrl={spreadsheetMeta?.url}
            onOpenSheetsModal={() => setSheetsOpen(true)}
            onOpenRegister={() => openRegister('hsc')}
            onSubmitAdmission={handleSubmitAdmission}
          />
        )}

        {currentPage === 'projects' && (
          <ProjectPage
            onSelectResource={(res) => setSelectedResource(res)}
            onOpenRegister={() => openRegister('hsc')}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage
            onOpenRegister={() => openRegister('hsc')}
            onOpenAdmission={() => handleNavigate('admission')}
          />
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onOpenAdmission={() => handleNavigate('admission')}
        onOpenSheets={() => setSheetsOpen(true)}
      />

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

      {registerState.open && (
        <RegisterModal
          initialProgramId={registerState.programId}
          initialSubject={registerState.subject}
          registrations={registrations}
          sheetsConnected={sheetsConnected}
          onSaveRegistration={handleSaveRegistration}
          onProceedToAdmission={() => handleNavigate('admission')}
          onOpenSheets={() => {
            setRegisterState((prev) => ({ ...prev, open: false }));
            setSheetsOpen(true);
          }}
          onClose={() =>
            setRegisterState((prev) => ({ ...prev, open: false }))
          }
        />
      )}

      {sheetsOpen && (
        <SheetsSyncModal
          user={googleUser}
          accessToken={accessToken}
          spreadsheetMeta={spreadsheetMeta}
          isSigningIn={isSigningIn}
          authNotice={authNotice}
          localRegistrations={registrations}
          localAdmissions={admissions}
          onSignIn={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          onAuthExpired={handleAuthExpired}
          onMetaChange={setSpreadsheetMeta}
          onRemoteDataLoaded={handleRemoteDataLoaded}
          onClose={() => setSheetsOpen(false)}
        />
      )}

      {searchOpen && (
        <SearchModal
          onClose={() => setSearchOpen(false)}
          onSelectCourse={(course) => setSelectedCourse(course)}
          onSelectResource={(res) => setSelectedResource(res)}
          onNavigate={handleNavigate}
          onOpenAdmission={() => handleNavigate('admission')}
        />
      )}
    </div>
  );
}
