import {
  Atom,
  BookOpen,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Microscope,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_MENTORS,
  MentorProfile,
  SITE_INFO,
  TEACHING_PILLARS,
} from '../data/siteData';

interface AboutPageProps {
  mentors?: MentorProfile[];
  onOpenRegister: () => void;
}

const ACADEMIC_HIGHLIGHTS = [
  {
    icon: Atom,
    title: 'Physics & Applied Science',
    detail: 'Concept-driven problem solving across mechanics, optics, electricity, and modern physics.',
  },
  {
    icon: Microscope,
    title: 'Chemistry & Analytical Logic',
    detail: 'Clear pathways through stoichiometry, organic mechanisms, and board-standard reasoning.',
  },
  {
    icon: BookOpen,
    title: 'Mathematics & ICT',
    detail: 'Structured derivation practice, number systems, logic gates, and step-by-step calculations.',
  },
  {
    icon: GraduationCap,
    title: 'SSC, HSC & Undergraduate',
    detail: 'Dedicated academic batches, scheduled exams, verified certificates, and scholarship tracks.',
  },
];

export function AboutPage({ mentors, onOpenRegister }: AboutPageProps) {
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});
  const sourceMentors = mentors !== undefined ? mentors : DEFAULT_MENTORS;
  const displayMentors = sourceMentors.filter((m) => m.active !== false);

  return (
    <div className="pb-16">
      {/* Clean Academic Header */}
      <section className="border-b border-[#E2E6EC] bg-white physics-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#A66E12]">
              About · {SITE_INFO.brandName} · {SITE_INFO.address}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220] text-balance">
              An Academic Learning Platform Built Around Clarity &amp; Logic
            </h1>
            <p className="text-[15px] sm:text-base leading-relaxed text-[#475569] max-w-2xl">
              {SITE_INFO.brandName} helps SSC, HSC, and Undergraduate learners build lasting confidence in Physics, Chemistry, Mathematics, and ICT. Rather than memorizing disconnected formulas, students learn structured reasoning through guided classes, concise notes, regular assessments, and mentorship.
            </p>
            <p className="font-bn text-[15px] leading-relaxed text-[#0B1220] border-l-2 border-[#D99A26] pl-4 max-w-2xl">
              {SITE_INFO.missionQuoteBn.join(' ')}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenRegister}
                className="rounded-md bg-[#0B1220] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors"
              >
                Register Now
              </button>
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#16A34A]/40 bg-[#F0FDF4] px-4 py-2.5 text-sm font-medium text-[#15803D] hover:bg-[#DCFCE7] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ACADEMIC_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#E2E6EC] bg-white/90 p-5 space-y-2.5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1220] text-[#D99A26]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#0B1220]">
                    {item.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-[#475569]">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Teaching Philosophy */}
      <section className="border-b border-[#E2E6EC] bg-[#FAF8F3]">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#A66E12]">
              Teaching Methodology
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#0B1220]">
              Simplifying Science for Everyone
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {TEACHING_PILLARS.map((pillar) => (
              <div
                key={pillar.number}
                className="rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-3"
              >
                <p className="font-mono-num text-xs font-semibold text-[#A66E12]">
                  {pillar.number}.
                </p>
                <h3 className="font-display text-xl font-semibold text-[#0B1220]">
                  {pillar.title}
                </h3>
                <p className="font-bn text-xs text-[#64748B]">{pillar.bnTitle}</p>
                <p className="text-sm leading-relaxed text-[#475569]">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Mentors (Synced live from Admin Panel) */}
      {displayMentors.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 border-b border-[#E2E6EC]">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#A66E12]">
                Faculty &amp; Subject Specialists
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#0B1220]">
                Our Mentors
              </h2>
              <p className="mt-2 font-bn text-sm text-[#475569]">
                অভিজ্ঞ বিষয়ভিত্তিক মেন্টরদের তত্ত্বাবধানে নিয়মিত ক্লাস, প্রশ্ন সমাধান ও পরীক্ষা মূল্যায়ন পরিচালিত হয়।
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <ShieldCheck className="h-4 w-4 text-[#A66E12]" />
              Verified Academic Team
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayMentors.map((mentor) => (
              <article
                key={mentor.id}
                className="rounded-2xl border border-[#E2E6EC] bg-white p-6 flex flex-col gap-4 transition-colors hover:border-[#0B1220]/25"
              >
                <div className="flex items-center gap-4">
                  {mentor.photoBase64 && !brokenPhotos[mentor.id] ? (
                    <img
                      src={mentor.photoBase64}
                      alt={`${mentor.name} — ${mentor.subject} Mentor`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenPhotos((prev) => ({ ...prev, [mentor.id]: true }))
                      }
                      className="h-20 w-20 rounded-full object-cover object-top border-2 border-[#D99A26]/40 shrink-0 bg-[#F1F5F9]"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#0B1220] text-lg font-display font-semibold text-[#D99A26] border-2 border-[#D99A26]/40">
                      {mentor.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block rounded bg-[#FDF6E7] border border-[#D99A26]/40 px-2 py-0.5 text-[11px] font-semibold text-[#A66E12]">
                      {mentor.subject}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#0B1220] leading-snug">
                      {mentor.name}
                    </h3>
                    <p className="text-xs font-medium text-[#475569]">
                      {mentor.title}
                    </p>
                  </div>
                </div>
                {mentor.bio && (
                  <p className="text-sm leading-relaxed text-[#475569] border-t border-[#E2E6EC] pt-4">
                    {mentor.bio}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Founder Academic Profile */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
          <div className="h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-full border-2 border-[#D99A26]/60 bg-[#0B1220] flex items-end justify-center">
            <img
              src={SITE_INFO.instructorPhoto}
              alt={`${SITE_INFO.instructorName} — Founder, ${SITE_INFO.brandName}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top scale-105"
            />
          </div>
          <div className="text-center sm:text-left space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#A66E12]">
              Founder &amp; Lead Instructor
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220]">
              {SITE_INFO.instructorName}
            </h2>
            <p className="text-sm font-medium text-[#334155]">
              {SITE_INFO.instructorDegree} · {SITE_INFO.instructorRole}
            </p>
            <p className="text-sm leading-relaxed text-[#475569]">
              Committed to making core science education approachable, disciplined, and exam-ready for students in Kurigram and across Bangladesh.
            </p>
          </div>
        </div>
      </section>

      {/* Direct Contact (No numeric phone numbers shown publicly) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <MapPin className="h-4 w-4 text-[#A66E12]" />
              Location
            </div>
            <p className="text-base font-medium text-[#0B1220]">
              {SITE_INFO.address}
            </p>
            <p className="text-xs text-[#64748B]">
              In-person &amp; guided academic support
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <MessageCircle className="h-4 w-4 text-[#16A34A]" />
              WhatsApp
            </div>
            <a
              href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Message Science Study Point on WhatsApp"
              className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-4 py-2 text-sm font-medium text-white hover:bg-[#15803D] transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              Message on WhatsApp
            </a>
            <p className="text-xs text-[#64748B]">
              Direct batch schedule &amp; academic inquiry
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <Mail className="h-4 w-4 text-[#A66E12]" />
              Email
            </div>
            <a
              href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent('Inquiry — Science Study Point.bd')}`}
              target="_top"
              className="block break-all text-base font-medium text-[#0B1220] hover:text-[#A66E12] transition-colors"
            >
              {SITE_INFO.email}
            </a>
            <p className="text-xs text-[#64748B]">
              Academic questions &amp; formal messages
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
