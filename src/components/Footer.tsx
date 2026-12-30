import { Mail, MapPin, MessageCircle } from 'lucide-react';
import { MORE_MENU_ITEMS, PageView, SITE_INFO } from '../data/siteData';

interface FooterProps {
  onNavigate: (page: PageView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#1E293B] bg-[#0B1220] text-[#CBD5E1]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:items-start">
          {/* Left: Contact details */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-medium tracking-tight text-white">
              {SITE_INFO.shortName}
            </h2>
            <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D99A26]" />
                <span>Address: {SITE_INFO.address}.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D99A26]" />
                <a
                  href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-num hover:text-white transition-colors"
                >
                  WhatsApp: {SITE_INFO.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D99A26]" />
                <a
                  href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent('Inquiry — Science Study Point.bd')}`}
                  target="_top"
                  className="break-all hover:text-white transition-colors"
                >
                  Email: {SITE_INFO.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Center: Brand emblem & tagline */}
          <div className="flex flex-col items-start md:items-center md:text-center space-y-3">
            <img
              src="/assets/ssp_logo.png"
              alt="Science Study Point logo"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full object-cover ring-1 ring-[#D99A26]/40"
            />
            <p className="font-display text-xl font-medium text-white">
              Science Study Point
            </p>
            <p className="text-sm tracking-wide text-[#94A3B8]">
              "{SITE_INFO.tagline}"
            </p>
          </div>

          {/* Right: Social links & navigation */}
          <div className="space-y-4 md:flex md:flex-col md:items-end">
            <h3 className="text-sm font-medium tracking-wide text-white">
              Follow Us
            </h3>
            <div className="flex items-center gap-3">
              <a
                href={SITE_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Science Study Point on Facebook"
                title="Facebook Page"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1877F2] text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.24-1.46 1.49-1.46h1.6V4.45c-.28-.04-1.22-.12-2.32-.12-2.3 0-3.87 1.4-3.87 3.98v2.19H8v3h2.4V21h3.1z" />
                </svg>
              </a>
              <a
                href={SITE_INFO.messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Message Science Study Point on Messenger"
                title="Messenger"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0084FF] text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2C6.48 2 2 6.14 2 11.26c0 2.91 1.45 5.5 3.72 7.2V22l3.4-1.87c.91.25 1.88.39 2.88.39 5.52 0 10-4.14 10-9.26C22 6.14 17.52 2 12 2zm1.03 12.46-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8z" />
                </svg>
              </a>
              <a
                href={`mailto:${SITE_INFO.email}?subject=${encodeURIComponent('Inquiry — Science Study Point.bd')}`}
                target="_top"
                aria-label={`Send an email to ${SITE_INFO.email}`}
                title={`Email ${SITE_INFO.email}`}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#334155] text-white transition-colors hover:bg-[#475569] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
              >
                <Mail className="h-4.5 w-4.5" />
              </a>
              <a
                href={`https://wa.me/${SITE_INFO.whatsappIntl}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Message on WhatsApp"
                title="WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#16A34A] text-white transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
              >
                <MessageCircle className="h-4.5 w-4.5" />
              </a>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-[#94A3B8] md:justify-end">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-white transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="hover:text-white transition-colors"
              >
                Courses
              </button>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="hover:text-white transition-colors"
              >
                Project Page
              </button>
              {MORE_MENU_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="hover:text-white transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-white transition-colors"
              >
                About
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#94A3B8]">
          <p>
            © {new Date().getFullYear()} {SITE_INFO.brandName}. All rights
            reserved.
          </p>
          <div className="flex items-center gap-4">
            <p>
              Founded by {SITE_INFO.instructorName} · {SITE_INFO.instructorDegree}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="text-[11px] text-[#64748B] hover:text-[#D99A26] transition-colors underline-offset-4 hover:underline"
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
