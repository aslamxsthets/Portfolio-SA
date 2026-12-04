import React from 'react';

interface SectionHeadingProps {
  chapter?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  align?: 'left' | 'center';
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  title,
  subtitle,
  badge,
  align = 'center'
}) => {
  const isCenter = align === 'center';

  return (
    <div className={`section-heading mb-10 ${isCenter ? 'text-center' : 'text-left'}`}>
      {badge && <p className="eyebrow mb-3">{badge}</p>}
      <h2 className="section-title relative inline-block">
        {title}
        <span className="section-heading-rule" />
      </h2>

      {subtitle && (
        <p className={`section-heading-copy ${isCenter ? 'mx-auto' : ''}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
};
