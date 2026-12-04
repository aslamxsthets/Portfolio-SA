import React, { useEffect, useState } from 'react';
import { SectionHeading } from '../common/SectionHeading';
import { experienceData } from '../../data/experience';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Experience: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const showPrevious = () => {
    setActiveIndex((current) => (current - 1 + experienceData.length) % experienceData.length);
  };

  const showNext = () => {
    setActiveIndex((current) => (current + 1) % experienceData.length);
  };

  useEffect(() => {
    const timer = window.setInterval(showNext, 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="experience" className="site-section px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <SectionHeading
          badge="CAREER"
          title="Career History"
          subtitle="Internship experience and professional certificates."
        />

        <div className="cert-carousel mt-8" aria-label="Career certificates">
          <button
            type="button"
            className="cert-carousel-control left"
            onClick={showPrevious}
            aria-label="Show previous certificate"
          >
            <ChevronLeft aria-hidden="true" />
          </button>

          <div className="cert-carousel-track">
            {experienceData.map((exp, index) => {
              const offset = index - activeIndex;
              const normalizedOffset =
                offset > experienceData.length / 2
                  ? offset - experienceData.length
                  : offset < -experienceData.length / 2
                    ? offset + experienceData.length
                    : offset;

              return (
                <button
                  type="button"
                  key={exp.id}
                  className="cert-carousel-card"
                  data-position={normalizedOffset}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show ${exp.organization} certificate`}
                  aria-current={normalizedOffset === 0 ? 'true' : undefined}
                >
                  <img
                    src={exp.certificateUrl}
                    alt={`${exp.organization} certificate`}
                    loading="eager"
                    decoding="async"
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="cert-carousel-control right"
            onClick={showNext}
            aria-label="Show next certificate"
          >
            <ChevronRight aria-hidden="true" />
          </button>

          <div className="cert-carousel-dots" aria-hidden="true">
            {experienceData.map((exp, index) => (
              <span key={exp.id} className={index === activeIndex ? 'is-active' : ''} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
