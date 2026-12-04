import React from 'react';
import { profileData } from '../../data/profile';
import { ArrowUp, Github, Linkedin, Mail } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="site-footer px-4 sm:px-6 py-10">
    <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-5">
      <div>
        <p className="text-sm font-semibold text-white">Aslam Javeed M</p>
        <p className="mt-1 text-xs text-neutral-400">DFIR Enthusiast · @Erebus.D.Akuma</p>
      </div>
      <div className="flex items-center gap-3">
        <a href={profileData.github} aria-label="GitHub" className="footer-link"><Github size={17} /></a>
        <a href={profileData.linkedin} aria-label="LinkedIn" className="footer-link"><Linkedin size={17} /></a>
        <a href={`mailto:${profileData.email}`} aria-label="Email" className="footer-link"><Mail size={17} /></a>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="footer-link" aria-label="Back to top"><ArrowUp size={17} /></button>
      </div>
      <p className="text-xs text-neutral-500">© 2026 Aslam Javeed M</p>
    </div>
  </footer>
);
