import React from 'react';
import { LogoLoop, type LogoLoopItem } from '../common/LogoLoop';

const uploadedLogos = [
  'ARP Spoofing.svg',
  'Autopsy.svg',
  'BinWalk.svg',
  'Burp Suite.svg',
  'Canva.svg',
  'Chkrootkit.svg',
  'Digital Forensics.svg',
  'Docker.svg',
  'GitHub.svg',
  'Hash Id.svg',
  'John The Ripper.svg',
  'Linux.svg',
  'Metasploit.svg',
  'MongoDB.svg',
  'Network Analysis.png',
  'Nmap.svg',
  'PE Explorer.png',
  'Python.svg',
  'Radare2.svg',
  'Rkhunter.svg',
  'SIEM.png',
  'Splunk.svg',
  'Ubuntu.svg',
  'VeraCrypt.svg',
  'Visual Studio Code.svg',
  'Volatility 3.png',
  'Wireshark.svg',
] as const;

const logos: LogoLoopItem[] = uploadedLogos.map((filename) => {
  const title = filename.replace(/\.(svg|png)$/i, '');
  const encodedFilename = encodeURIComponent(filename);

  return {
    src: `${import.meta.env.BASE_URL}Logos/${encodedFilename}`,
    alt: title,
    title,
  };
});

export const Skills: React.FC = () => (
  <section id="skills" className="site-section skill-loop-section relative overflow-hidden">
    <div className="max-w-6xl mx-auto px-4 sm:px-6">
      <div className="mb-10 text-center">
        <div className="eyebrow mb-2">Toolkit</div>
        <h3 className="section-title">Tools &amp; Skills</h3>
      </div>
    </div>
    <LogoLoop
      logos={logos}
      direction="right"
      speed={42}
      logoHeight={58}
      gap={56}
      pauseOnHover={false}
      scaleOnHover
      ariaLabel="Uploaded cybersecurity tool and skill logos"
    />
  </section>
);
