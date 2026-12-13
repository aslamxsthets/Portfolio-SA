import React, { useRef } from 'react';
import { profileData } from '../../data/profile';
import { ArrowDown, Compass, FileText, FolderGit2, Github, Linkedin, UsersRound } from 'lucide-react';
import { motion, useScroll, useTransform, type Variants } from 'motion/react';
import TechText from '../common/TechText';

const heroSequence = (isMobile: boolean): Variants => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: isMobile ? 0.04 : 0.12,
      staggerChildren: isMobile ? 0.055 : 0.1,
    },
  },
});

const heroReveal = (isMobile: boolean): Variants => ({
  hidden: { opacity: 0, y: isMobile ? 10 : 18, filter: `blur(${isMobile ? 4 : 10}px)` },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { type: 'spring', duration: isMobile ? 0.42 : 0.65, bounce: 0 },
  },
});

interface HeroProps {
  reducedMotion?: boolean;
  isMobile?: boolean;
}

export const Hero: React.FC<HeroProps> = ({ reducedMotion = false, isMobile = false }) => {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const frameWidth = useTransform(scrollYProgress, [0, 0.72], ['78vw', '100vw']);
  const frameHeight = useTransform(scrollYProgress, [0, 0.72], ['78vh', '100vh']);
  const frameRadius = useTransform(scrollYProgress, [0, 0.72], ['28px', '0px']);
  const handleScrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: isMobile ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="home"
      ref={heroRef}
      className="home-hero relative px-4 sm:px-6 select-none"
    >
      <div className="home-sticky">
      <motion.div style={reducedMotion ? { width: '100vw', height: '100svh', borderRadius: 0 } : { width: frameWidth, height: frameHeight, borderRadius: frameRadius }} className="home-expand-frame" aria-hidden="true">
      </motion.div>
      <motion.div
        className="home-content"
        variants={heroSequence(isMobile)}
        initial={reducedMotion ? 'visible' : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.38 }}
      >
        <motion.h1 variants={heroReveal(isMobile)} className="hero-title">
          <TechText
            text="ASLAM JAVEED M"
            fontWeight={800}
            fontSize={150}
            letterSpacing={-0.075}
            align="left"
            reveal="letter"
            intro={reducedMotion ? 'none' : 'type'}
            introDuration={isMobile ? 0.95 : 1.8}
            sweep={!reducedMotion && !isMobile}
            style={{ height: '1.1em' }}
          />
        </motion.h1>

        <motion.p variants={heroReveal(isMobile)} className="hero-role">
          DFIR ENTHUSIAST
        </motion.p>

        <motion.div variants={heroReveal(isMobile)}>
          <p className="hero-handle">
            @Erebus.D.Akuma
          </p>
          <p className="hero-summary">
            Investigating incidents. Analyzing evidence. Building defenses. Turning curiosity into cybersecurity solutions.
          </p>
        </motion.div>

        <motion.div variants={heroReveal(isMobile)} className="hero-actions">
          <button
            id="btn-hero-explore"
            onClick={() => handleScrollTo('contact')}
            className="hero-action glass-ui-control"
          >
            <Compass className="w-4 h-4" />
            <span>CONTACT ME</span>
          </button>

          <button
            id="btn-hero-projects"
            onClick={() => handleScrollTo('projects')}
            className="hero-action glass-ui-control"
          >
            <FolderGit2 className="w-4 h-4" />
            <span>VIEW PROJECTS</span>
          </button>

          <a
            id="btn-hero-resume"
            href={`${import.meta.env.BASE_URL}Resume/Aslam%20Javeed%20Resume.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Aslam Javeed M's resume PDF in a new tab"
            className="hero-action glass-ui-control"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>RESUME</span>
          </a>
        </motion.div>

        <motion.div variants={heroReveal(isMobile)} className="hero-socials flex flex-wrap items-center gap-2 sm:gap-3 mt-6 max-w-full">
          <a
            href={profileData.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Aslam Javeed on GitHub"
            className="hero-action glass-ui-control"
          >
            <Github className="w-4 h-4" />
            <span>GITHUB</span>
          </a>
          <a
            href={profileData.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Connect with Aslam Javeed on LinkedIn"
            className="hero-action glass-ui-control"
          >
            <Linkedin className="w-4 h-4" />
            <span>LINKEDIN</span>
          </a>
          <a
            href="https://aslamxsthets.github.io/Will-Of-D/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit the Will of D community"
            className="hero-action glass-ui-control"
          >
            <UsersRound className="w-4 h-4" />
            <span>COMMUNITY</span>
          </a>
          <a
            href="https://www.reddit.com/user/Aslamxsthets/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Aslam Javeed on Reddit"
            className="hero-action glass-ui-control"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3.25c-4.9 0-8.75 3.12-8.75 7.1 0 2.26 1.25 4.3 3.28 5.57-.14.83-.48 1.7-1.08 2.55 1.16-.07 2.28-.48 3.23-1.2 1.02.29 2.13.44 3.32.44 4.9 0 8.75-3.12 8.75-7.1S16.9 3.25 12 3.25Zm-3.35 6.1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm6.7 0a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm-5.67 4.02c.7.55 1.5.82 2.32.82.83 0 1.62-.27 2.33-.82a.45.45 0 1 1 .55.71A4.55 4.55 0 0 1 12 15.1c-1.1 0-2.1-.35-2.88-1.02a.45.45 0 1 1 .56-.71ZM8.1 4.1 6.8 2.55a.55.55 0 0 1 .84-.7l1.37 1.64A8.8 8.8 0 0 1 12 3c1.1 0 2.13.2 3.05.5l1.3-1.65a.55.55 0 1 1 .87.67L16 4.1c2.82 1.35 4.75 3.63 4.75 6.25 0 4.2-3.92 7.55-8.75 7.55-1.1 0-2.15-.17-3.1-.48a8.6 8.6 0 0 1-3.22 1.23c.62-.82.98-1.67 1.16-2.5C4.18 14.85 3.25 12.7 3.25 10.35c0-2.62 1.92-4.9 4.85-6.25Z" />
            </svg>
            <span>REDDIT</span>
          </a>
          <a
            href="https://x.com/leo_aslam_07"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Aslam Javeed on X"
            className="hero-action glass-ui-control"
          >
            <span className="text-sm font-bold" aria-hidden="true">𝕏</span>
            <span>X</span>
          </a>
        </motion.div>

        <motion.button
          variants={heroReveal(isMobile)}
          onClick={() => handleScrollTo('about')}
          className="hero-scroll-hint"
        >
          <span>SCROLL TO EXPLORE</span>
          <ArrowDown className="w-4 h-4 animate-bounce" />
        </motion.button>
      </motion.div>
      </div>
    </section>
  );
};
