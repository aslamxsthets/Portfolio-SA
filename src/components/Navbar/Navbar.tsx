import React, { useState, useEffect, useRef } from 'react';
import { Menu, X } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { InkTransition } from '../../effects/ink-bleed/ui/inkTransition';

interface NavbarProps {
}

const NAV_ITEMS = [
  { label: 'HOME', href: '#home' },
  { label: 'ABOUT', href: '#about' },
  { label: 'PROJECTS', href: '#projects' },
  { label: 'SKILLS', href: '#skills' },
  { label: 'EXPERIENCE', href: '#experience' },
  { label: 'CERTIFICATIONS', href: '#certifications' },
  { label: 'ACHIEVEMENTS', href: '#achievements' },
  { label: 'CONTACT', href: '#contact' }
];

export const Navbar: React.FC<NavbarProps> = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const themeCanvasRef = useRef<HTMLCanvasElement>(null);
  const themeButtonRef = useRef<HTMLButtonElement>(null);
  const inkTransitionRef = useRef<InkTransition | null>(null);
  const { theme, setTheme, toggleTheme } = useTheme();

  useEffect(() => {
    const canvas = themeCanvasRef.current;
    const button = themeButtonRef.current;
    if (!canvas || !button) return;
    const ink = new InkTransition(
      canvas,
      button,
      { webgl: !window.matchMedia('(max-width: 640px)').matches },
      setTheme,
    );
    inkTransitionRef.current = ink;
    return () => {
      ink.destroy();
      inkTransitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const sections = NAV_ITEMS
      .map((item) => document.getElementById(item.href.slice(1)))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visibleSection) {
          setActiveSection(visibleSection.target.id);
        }
      },
      { rootMargin: '-15% 0px -60% 0px', threshold: [0.1, 0.25, 0.5] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = (href: string) => {
    setMobileMenuOpen(false);
    setActiveSection(href.slice(1));
    const element = document.querySelector(href);
    if (element) {
      const behavior = window.matchMedia('(max-width: 640px)').matches ? 'auto' : 'smooth';
      element.scrollIntoView({ behavior, block: 'center', inline: 'nearest' });
    }
  };

  const handleThemeToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const ink = inkTransitionRef.current;
    if (!ink) {
      toggleTheme();
      return;
    }
    ink.toggle(event.detail === 0 ? undefined : { x: event.clientX, y: event.clientY });
  };

  return (
    <>
    <canvas ref={themeCanvasRef} className="ink-canvas" aria-hidden="true" data-html2canvas-ignore="" />
    <header className="fixed inset-x-0 top-0 z-40 px-3 sm:px-6 py-3 transition-all duration-300">
      <nav
        aria-label="Main Navigation"
        className={`site-nav-shell glass-ui-shell w-fit max-w-full ml-auto flex items-center justify-end gap-4 transition-all duration-300 px-2 sm:px-3 py-2 ${
          isScrolled ? 'shadow-md' : ''
        }`}
      >
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <button
            type="button"
            ref={themeButtonRef}
            onClick={handleThemeToggle}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            aria-pressed={theme === 'dark'}
            data-ink-live=""
            className="nav-icon-button theme-toggle glass-ui-control"
          >
            <svg viewBox="0 0 24 24" className="theme-toggle__icon" fill="none" aria-hidden="true">
              <g className="theme-toggle__rays" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <line x1="12" y1="1.7" x2="12" y2="4.1" /><line x1="12" y1="19.9" x2="12" y2="22.3" />
                <line x1="1.7" y1="12" x2="4.1" y2="12" /><line x1="19.9" y1="12" x2="22.3" y2="12" />
                <line x1="4.7" y1="4.7" x2="6.4" y2="6.4" /><line x1="17.6" y1="17.6" x2="19.3" y2="19.3" />
                <line x1="17.6" y1="6.4" x2="19.3" y2="4.7" /><line x1="4.7" y1="19.3" x2="6.4" y2="17.6" />
              </g>
              <path className="theme-toggle__body" d="M12 7a5 5 0 1 1 0 10a5 5 0 0 1 0-10z" fill="currentColor" />
            </svg>
          </button>
          <button
            id="btn-nav-menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="site-terminal-menu"
            className="nav-icon-button glass-ui-control"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div id="site-terminal-menu" className="terminal-menu-overlay" role="dialog" aria-modal="true" aria-label="Terminal navigation">
          <div className="terminal-menu-window">
          <div className="terminal-menu-top"><div className="terminal-menu-lights"><i /><i /><i /></div><span>aslam@erebus: ~/portfolio/navigation</span><button onClick={() => setMobileMenuOpen(false)} className="terminal-menu-close glass-ui-control" aria-label="Close menu"><X /></button></div>
          <div className="terminal-menu-intro"><p><span>aslam@erebus</span>:<b>~</b>$ ls ./sections<span className="terminal-command-cursor" aria-hidden="true" /></p><p className="terminal-menu-response">Select a destination to navigate through the portfolio.</p></div>
          <nav className="terminal-menu-links" aria-label="Portfolio sections">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.href.slice(1);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.href);
                  }}
                  className={`terminal-menu-link ${
                    isActive ? 'is-active' : ''
                  } glass-ui-control`}
                >
                  <span className="terminal-menu-index">{String(NAV_ITEMS.indexOf(item) + 1).padStart(2, '0')}</span>
                  <span><i>cd</i> ./{item.href.slice(1)}</span>
                  <span className="terminal-menu-label">{item.label}</span>
                </a>
              );
            })}
          </nav>
          <div className="terminal-menu-footer"><span>8 sections indexed</span><span>UTF-8 | READY</span></div>
          </div>
        </div>
      )}
    </header>
    </>
  );
};
