import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import './LogoLoop.css';

export interface LogoLoopItem {
  src: string;
  alt: string;
  title?: string;
}

export interface LogoLoopProps {
  logos: LogoLoopItem[];
  speed?: number;
  direction?: 'left' | 'right';
  width?: number | string;
  logoHeight?: number;
  gap?: number;
  hoverSpeed?: number;
  pauseOnHover?: boolean;
  fadeOut?: boolean;
  fadeOutWidth?: number;
  scaleOnHover?: boolean;
  ariaLabel?: string;
  className?: string;
}

export const LogoLoop: React.FC<LogoLoopProps> = ({
  logos,
  speed = 120,
  direction = 'left',
  width = '100%',
  logoHeight = 28,
  gap = 32,
  hoverSpeed,
  pauseOnHover = true,
  fadeOut = true,
  fadeOutWidth = .12,
  scaleOnHover = false,
  ariaLabel = 'Partner logos',
  className = '',
}) => {
  const listRef = useRef<HTMLUListElement>(null);
  const loopRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; lastX: number } | null>(null);
  const dragOffsetRef = useRef(0);
  const loopWidthRef = useRef(0);
  const [loopDuration, setLoopDuration] = useState(90);
  const loopDirection = speed < 0 ? (direction === 'right' ? 'left' : 'right') : direction;
  const absoluteSpeed = Math.max(Math.abs(speed), 1);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const updateDuration = () => {
      if (list.scrollWidth > 0) {
        loopWidthRef.current = list.scrollWidth;
        setLoopDuration(list.scrollWidth / absoluteSpeed);
      }
    };

    updateDuration();
    const observer = new ResizeObserver(updateDuration);
    observer.observe(list);
    return () => observer.disconnect();
  }, [absoluteSpeed, logos]);

  const style = useMemo<React.CSSProperties>(() => ({
    width,
    '--logoloop-gap': `${gap}px`,
    '--logoloop-logo-height': `${logoHeight}px`,
    '--logoloop-duration': `${loopDuration}s`,
    '--logoloop-fade-width': `${Math.max(0, Math.min(fadeOutWidth, .5)) * 100}%`,
    '--logoloop-hover-duration': `${loopDuration * absoluteSpeed / Math.max(hoverSpeed ?? absoluteSpeed, 1)}s`,
  } as React.CSSProperties), [absoluteSpeed, fadeOutWidth, gap, hoverSpeed, logoHeight, loopDuration, width]);

  if (!logos.length) return null;

  return (
    <div
      className={`logoloop ${fadeOut ? 'logoloop--fade' : ''} ${scaleOnHover ? 'logoloop--scale-hover' : ''} ${className}`}
      style={style}
      role="region"
      aria-label={ariaLabel}
      data-direction={loopDirection}
      data-draggable=""
      data-pause-on-hover={pauseOnHover ? '' : undefined}
      data-hover-speed={hoverSpeed}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        dragRef.current = { pointerId: event.pointerId, lastX: event.clientX };
        event.currentTarget.dataset.dragging = '';
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (dragRef.current?.pointerId !== event.pointerId || !loopRef.current) return;
        const delta = event.clientX - dragRef.current.lastX;
        dragRef.current.lastX = event.clientX;
        const loopWidth = loopWidthRef.current;
        if (loopWidth > 0) {
          dragOffsetRef.current += delta;
          dragOffsetRef.current %= loopWidth;
          loopRef.current.style.translate = `${dragOffsetRef.current}px 0`;
        }
      }}
      onPointerUp={(event) => {
        if (dragRef.current?.pointerId !== event.pointerId) return;
        dragRef.current = null;
        delete event.currentTarget.dataset.dragging;
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={(event) => {
        dragRef.current = null;
        delete event.currentTarget.dataset.dragging;
      }}
    >
      <div className="logoloop__track" ref={loopRef}>
        {[0, 1].map((copy) => (
          <ul
            className="logoloop__list"
            key={copy}
            ref={copy === 0 ? listRef : undefined}
            aria-hidden={copy === 1 ? true : undefined}
          >
            {logos.map((logo, index) => (
              <li className="logoloop__item" key={`${logo.src}-${index}`} data-logo-title={logo.title ?? logo.alt}>
                <div className="logoloop__content" title={logo.title ?? logo.alt}>
                  <img src={logo.src} alt={copy === 0 ? logo.alt : ''} loading="lazy" draggable={false} />
                  <span className="logoloop__label" aria-hidden={copy === 1 ? true : undefined}>{logo.title ?? logo.alt}</span>
                </div>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
};
