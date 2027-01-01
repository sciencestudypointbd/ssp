import { ChevronDown, Menu, Search, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MORE_MENU_ITEMS, PageView, SITE_INFO } from '../data/siteData';

interface NavbarProps {
  currentPage: PageView;
  isSignedIn?: boolean;
  userLabel?: string;
  onNavigate: (page: PageView, sectionId?: string) => void;
  onOpenSearch: () => void;
  onOpenRegister: () => void;
}

export function Navbar({
  currentPage,
  isSignedIn = false,
  userLabel,
  onNavigate,
  onOpenSearch,
  onOpenRegister,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(true);
  const moreRef = useRef<HTMLDivElement>(null);

  const isMoreActive = MORE_MENU_ITEMS.some((item) => item.id === currentPage);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleNav = (page: PageView, sectionId?: string) => {
    setMobileOpen(false);
    setMoreOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6EC] bg-[#FFFFFF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark (single-line) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26] rounded-md"
        >
          <img
            src="/assets/ssp_logo.png"
            alt="SSP Logo"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full object-cover ring-1 ring-[#0B1220]/10"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-[#0B1220]">
            {SITE_INFO.brandName}
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links + More dropdown + search */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
              currentPage === 'home'
                ? 'border-[#D99A26] text-[#0B1220]'
                : 'border-transparent hover:text-[#0B1220]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('presentations')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
              currentPage === 'presentations'
                ? 'border-[#D99A26] text-[#0B1220]'
                : 'border-transparent hover:text-[#0B1220]'
            }`}
          >
            Presentation
          </button>
          <button
            type="button"
            onClick={() => handleNav('projects')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
              currentPage === 'projects'
                ? 'border-[#D99A26] text-[#0B1220]'
                : 'border-transparent hover:text-[#0B1220]'
            }`}
          >
            Project Page
          </button>
          <button
            type="button"
            onClick={() => handleNav('about')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
              currentPage === 'about'
                ? 'border-[#D99A26] text-[#0B1220]'
                : 'border-transparent hover:text-[#0B1220]'
            }`}
          >
            About
          </button>

          {/* Extensible More dropdown */}
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                isMoreActive || moreOpen
                  ? 'border-[#D99A26] text-[#0B1220]'
                  : 'border-transparent hover:text-[#0B1220]'
              }`}
            >
              More
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  moreOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-[#E2E6EC] bg-white p-2 shadow-xl"
              >
                {MORE_MENU_ITEMS.map((item) => {
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav(item.id)}
                      className={`w-full rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[#FDF6E7] text-[#0B1220]'
                          : 'text-[#0F172A] hover:bg-[#F8F9FB]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#0B1220]">
                        {item.label}{' '}
                        <span className="font-bn text-xs font-normal text-[#A66E12]">
                          · {item.bnLabel}
                        </span>
                      </p>
                      <p className="mt-0.5 font-bn text-xs text-[#64748B]">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search courses and resources"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
          >
            <Search className="h-4 w-4" />
          </button>
        </nav>

        {/* Zone 3: Primary action + Profile icon (/portal) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            className="flex md:hidden h-10 w-10 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors"
          >
            <Search className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={onOpenRegister}
            className="hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center rounded-md bg-[#0B1220] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26] focus-visible:ring-offset-2"
          >
            Register Now
          </button>
          <button
            type="button"
            onClick={() => handleNav('portal')}
            aria-label={isSignedIn ? `User Panel (${userLabel || 'Signed in'})` : 'Sign In / Sign Up — User Panel'}
            title={isSignedIn ? `User Panel · ${userLabel || 'Signed in'}` : 'Sign In / Sign Up'}
            className={`relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26] ${
              currentPage === 'portal'
                ? 'border-[#D99A26] bg-[#FDF6E7] text-[#A66E12]'
                : isSignedIn
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-[#CBD5E1] bg-white text-[#0B1220] hover:border-[#D99A26] hover:bg-[#FDF6E7] hover:text-[#A66E12]'
            }`}
          >
            <User className="h-4.5 w-4.5" />
            {isSignedIn && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="flex md:hidden h-10 w-10 items-center justify-center rounded-md text-[#0B1220] hover:bg-[#F1F5F9] transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E6EC] bg-white md:hidden">
          <div className="mx-auto max-w-[1440px] space-y-1 px-4 py-4">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'home'
                  ? 'bg-[#FDF6E7] text-[#0B1220]'
                  : 'text-[#475569] hover:bg-[#F8F9FB]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('presentations')}
              className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'presentations'
                  ? 'bg-[#FDF6E7] text-[#0B1220]'
                  : 'text-[#475569] hover:bg-[#F8F9FB]'
              }`}
            >
              Presentation
            </button>
            <button
              type="button"
              onClick={() => handleNav('projects')}
              className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'projects'
                  ? 'bg-[#FDF6E7] text-[#0B1220]'
                  : 'text-[#475569] hover:bg-[#F8F9FB]'
              }`}
            >
              Project Page
            </button>
            <button
              type="button"
              onClick={() => handleNav('about')}
              className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'about'
                  ? 'bg-[#FDF6E7] text-[#0B1220]'
                  : 'text-[#475569] hover:bg-[#F8F9FB]'
              }`}
            >
              About
            </button>

            <div className="border-t border-[#E2E6EC] pt-2 mt-2">
              <button
                type="button"
                onClick={() => setMobileMoreOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[#64748B]"
              >
                More
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    mobileMoreOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileMoreOpen && (
                <div className="mt-1 space-y-1 pl-2">
                  {MORE_MENU_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                        currentPage === item.id
                          ? 'bg-[#FDF6E7] text-[#0B1220]'
                          : 'text-[#475569] hover:bg-[#F8F9FB]'
                      }`}
                    >
                      {item.label}{' '}
                      <span className="font-bn text-xs text-[#A66E12]">
                        · {item.bnLabel}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenRegister();
                }}
                className="flex-1 rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
              >
                Register Now
              </button>
              <button
                type="button"
                onClick={() => handleNav('portal')}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0B1220] hover:bg-[#F8F9FB]"
              >
                <User className="h-4 w-4 text-[#A66E12]" />
                {isSignedIn ? 'Account' : 'Sign In'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
