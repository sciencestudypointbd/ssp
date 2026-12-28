import { Menu, Search, X } from 'lucide-react';
import { useState } from 'react';
import { PageView, SITE_INFO } from '../data/siteData';

interface NavbarProps {
  currentPage: PageView;
  onNavigate: (page: PageView, sectionId?: string) => void;
  onOpenSearch: () => void;
  onOpenRegister: () => void;
}

export function Navbar({
  currentPage,
  onNavigate,
  onOpenSearch,
  onOpenRegister,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6EC] bg-[#FFFFFF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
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

        {/* Zone 2: Clean single-line navigation links + search icon */}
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
            onClick={() => handleNav('home', 'courses')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#0B1220] transition-colors"
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => handleNav('admission')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
              currentPage === 'admission'
                ? 'border-[#D99A26] text-[#0B1220]'
                : 'border-transparent hover:text-[#0B1220]'
            }`}
          >
            Admission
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
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search courses and resources"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1220] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99A26]"
          >
            <Search className="h-4 w-4" />
          </button>
        </nav>

        {/* Zone 3: Primary action */}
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
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-4">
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
              onClick={() => handleNav('home', 'courses')}
              className="block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium text-[#475569] hover:bg-[#F8F9FB]"
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => handleNav('admission')}
              className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'admission'
                  ? 'bg-[#FDF6E7] text-[#0B1220]'
                  : 'text-[#475569] hover:bg-[#F8F9FB]'
              }`}
            >
              Admission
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
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenRegister();
                }}
                className="w-full rounded-md bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
              >
                Register Now
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
