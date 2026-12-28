import { Mail, MapPin, MessageCircle } from 'lucide-react';
import { SITE_INFO, TEACHING_PILLARS } from '../data/siteData';

interface AboutPageProps {
  onOpenRegister: () => void;
  onOpenAdmission: () => void;
}

export function AboutPage({ onOpenRegister, onOpenAdmission }: AboutPageProps) {
  return (
    <div className="pb-16">
      {/* Profile Hero */}
      <section className="border-b border-[#E2E6EC] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20 grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl bg-[#0B1220] physics-grid-dark pt-8 px-6 flex items-end justify-center aspect-[4/4.2] max-w-sm mx-auto lg:mx-0">
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                viewBox="0 0 400 420"
                fill="none"
                aria-hidden="true"
              >
                <ellipse
                  cx="200"
                  cy="210"
                  rx="165"
                  ry="85"
                  stroke="#D99A26"
                  strokeWidth="1"
                  transform="rotate(-22 200 210)"
                />
                <circle
                  cx="200"
                  cy="210"
                  r="145"
                  stroke="#FFFFFF"
                  strokeWidth="0.75"
                  strokeDasharray="4 6"
                />
              </svg>
              <img
                src={SITE_INFO.instructorPhoto}
                alt="Md. Nazmul Huda — Founder and Physics Instructor at Science Study Point.bd"
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-auto object-contain object-bottom scale-[1.18] origin-bottom drop-shadow-2xl"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium tracking-wide text-[#A66E12]">
              About the Instructor · {SITE_INFO.address}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B1220]">
              {SITE_INFO.instructorName}
            </h1>
            <p className="text-base font-medium text-[#334155]">
              {SITE_INFO.instructorDegree} · {SITE_INFO.instructorRole}
            </p>
            <p className="text-[15px] leading-relaxed text-[#475569] max-w-2xl">
              Science Study Point (SSP) was founded with a clear mission: help students in Kurigram and across Bangladesh overcome their fear of Physics, Chemistry, Mathematics, and ICT. Instead of treating formulas as lines to memorize before an exam, every class builds logical clarity from the ground up.
            </p>
            <p className="font-bn text-base leading-relaxed text-[#0B1220] max-w-2xl">
              {SITE_INFO.missionQuoteBn.join(' ')}
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenRegister}
                className="rounded-md bg-[#0B1220] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors"
              >
                Register Now
              </button>
              <button
                type="button"
                onClick={onOpenAdmission}
                className="rounded-md border border-[#E2E6EC] bg-white px-5 py-2.5 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB] transition-colors"
              >
                Admission Details
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Teaching Philosophy */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium tracking-wide text-[#A66E12]">
            Teaching Methodology
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#0B1220]">
            Simplifying Science for Everyone
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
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
      </section>

      {/* Direct Contact */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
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
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <MessageCircle className="h-4 w-4 text-[#16A34A]" />
              WhatsApp
            </div>
            <a
              href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block font-mono-num text-base font-medium text-[#0B1220] hover:text-[#A66E12] transition-colors"
            >
              {SITE_INFO.whatsappDisplay}
            </a>
            <p className="text-xs text-[#64748B]">
              Direct admission &amp; batch schedule inquiry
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
