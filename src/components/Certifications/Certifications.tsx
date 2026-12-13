import React from 'react';
import { SectionHeading } from '../common/SectionHeading';
import { certificationsData } from '../../data/certifications';
import { Clock, Award, CheckCircle } from 'lucide-react';
import DepthCarousel from '../common/DepthCarousel';

export const Certifications: React.FC = () => {
  return (
    <section id="certifications" className="site-section px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading
          badge="ACCREDITATION"
          title="Certifications"
          subtitle="Cybersecurity, networking, programming, and Linux training."
        />

        {/* Collectible Cards Grid */}
        <DepthCarousel
          label="Completed missions carousel"
          cardWidth={300}
          cardHeight={250}
          className="depth-carousel--certifications"
        >
          {certificationsData.map((cert) => {
            const isCompleted = cert.status === 'COMPLETED';
            return (
              <div
                key={cert.id}
                className="animated-card parallax-card group relative p-5 rounded-sm bg-[#252820] border border-[#d3ac51]/60 shadow-xs hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-mono text-[#c8c0a5] uppercase font-semibold">
                      {cert.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                        isCompleted
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/40'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle className="w-3 h-3" />
                          <span>COMPLETED</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" />
                          <span>IN PROGRESS</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-base sm:text-lg text-[#fff1cf] group-hover:text-[#d3ac51] transition-colors leading-snug">
                    {cert.title}
                  </h3>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs font-mono text-neutral-600 dark:text-neutral-400">
                  <span className="font-medium text-[#c8c0a5]">{cert.issuer}</span>
                  <Award className="w-4 h-4 text-[#d3ac51] shrink-0" />
                </div>
              </div>
            );
          })}
        </DepthCarousel>
      </div>
    </section>
  );
};
