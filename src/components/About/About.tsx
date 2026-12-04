import React from 'react';
import { Mail, ShieldCheck } from 'lucide-react';
import { profileData } from '../../data/profile';
import { PROFILE_IMAGE_SOURCES, handleImageFallback } from '../../utils/profileImage';

export const About: React.FC = () => (
  <section id="about" className="site-section px-4 sm:px-6">
    <div className="max-w-5xl mx-auto">
      <div className="mb-10 text-center">
        <span className="eyebrow">IDENTITY / PROFILE</span>
        <h2 className="section-title mt-2">Profile</h2>
      </div>
      <article
        className="profile-card"
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - .5;
          const y = (event.clientY - rect.top) / rect.height - .5;
          event.currentTarget.style.setProperty('--tilt-x', `${x * 8}deg`);
          event.currentTarget.style.setProperty('--tilt-y', `${y * -7}deg`);
          event.currentTarget.style.setProperty('--shine-x', `${(x + .5) * 100}%`);
          event.currentTarget.style.setProperty('--shine-y', `${(y + .5) * 100}%`);
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty('--tilt-x', '0deg');
          event.currentTarget.style.setProperty('--tilt-y', '0deg');
          event.currentTarget.style.setProperty('--shine-x', '50%');
          event.currentTarget.style.setProperty('--shine-y', '50%');
        }}
      >
        <a href={profileData.linkedin} target="_blank" rel="noopener noreferrer" className="profile-card-photo-wrap profile-photo-link" aria-label="Open Aslam Javeed M on LinkedIn">
          <img className="profile-card-photo" src={PROFILE_IMAGE_SOURCES[0]} onError={handleImageFallback} alt="Aslam Javeed M" />
          <span className="profile-card-mark"><ShieldCheck size={15} /> DFIR</span>
        </a>
        <div className="profile-card-copy">
          <a href={profileData.github} target="_blank" rel="noopener noreferrer" className="eyebrow tracking-[.2em] hover:text-white transition-colors" aria-label="Open GitHub profile">
            @Erebus.D.Akuma
          </a>
          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mt-3">Aslam Javeed M</h3>
          <p className="profile-card-role">DFIR Enthusiast</p>
          <p className="text-sm sm:text-base text-[#c8c0a5] leading-relaxed mt-5 max-w-xl">Cybersecurity student focused on digital forensics, incident response, threat analysis, and network security. I enjoy investigating digital evidence, exploring security vulnerabilities, and building practical security solutions.</p>
          <a href={`mailto:${profileData.email}`} className="profile-card-contact"><Mail size={16} /><span>{profileData.email}</span></a>
        </div>
      </article>
    </div>
  </section>
);
