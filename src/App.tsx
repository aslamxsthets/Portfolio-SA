import React, { useState } from 'react';
import { useReducedMotion } from './hooks/useReducedMotion';
import { Navbar } from './components/Navbar/Navbar';
import { Hero } from './components/Hero/Hero';
import { About } from './components/About/About';
import { Education } from './components/Education/Education';
import { Skills } from './components/Skills/Skills';
import { Projects } from './components/Projects/Projects';
import { Experience } from './components/Experience/Experience';
import { Achievements } from './components/Achievements/Achievements';
import { Certifications } from './components/Certifications/Certifications';
import { Contact } from './components/Contact/Contact';
import { Footer } from './components/Footer/Footer';
import { ResumeModal } from './components/Resume/ResumeModal';
import { CursorWave } from './components/common/CursorWave';

export default function App() {
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const [introLeaving, setIntroLeaving] = useState(false);
  const reducedMotion = useReducedMotion();

  React.useEffect(() => {
    const leaveTimer = window.setTimeout(() => setIntroLeaving(true), 2750);
    const removeTimer = window.setTimeout(() => setIntroVisible(false), 3300);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  return (
    <div className="app-shell relative min-h-screen font-sans selection:bg-[#9d7bff] selection:text-white transition-colors duration-300">
      {introVisible && (
        <div className={`intro-loader${introLeaving ? ' is-leaving' : ''}`} role="status" aria-label="Aslam Javeed M">
          <div className="intro-loader-frame" aria-hidden="true">
            <span className="intro-loader-kicker">PORTFOLIO SYSTEM // INITIALIZING</span>
            <svg className="intro-loader-writing" viewBox="0 0 780 120" role="img" aria-label="Aslam Javeed M">
              <text className="intro-loader-lettering" x="390" y="60" textAnchor="middle" dominantBaseline="middle">
                {'Aslam Javeed M'.split('').map((letter, index) => (
                  <tspan
                    key={`${letter}-${index}`}
                    className="intro-loader-letter"
                    style={{ '--letter-delay': `${0.15 + index * 0.13}s` } as React.CSSProperties}
                    xmlSpace="preserve"
                  >{letter === ' ' ? '\u00a0' : letter}</tspan>
                ))}
              </text>
            </svg>
            <span className="intro-loader-caption">DFIR · DIGITAL FORENSICS</span>
            <span className="intro-loader-progress"><i /></span>
          </div>
          <span className="sr-only">Aslam Javeed M</span>
        </div>
      )}
      <CursorWave />
      <Navbar />

      <main id="main-content" className="relative z-10">
        <Hero onOpenResume={() => setIsResumeOpen(true)} reducedMotion={reducedMotion} />
        <About />
        <Education />
        <Skills />
        <Projects />
        <Experience />
        <Achievements />
        <Certifications />
        <Contact />
      </main>

      <Footer />

      <ResumeModal isOpen={isResumeOpen} onClose={() => setIsResumeOpen(false)} />
    </div>
  );
}
