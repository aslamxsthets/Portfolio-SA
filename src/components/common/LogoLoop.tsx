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

const wrapLoopOffset = (offset: number, width: number) => {
  if (width <= 0) return 0;
  return ((offset % width) + width) % width - width;
};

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
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    moved: boolean;
    position: number;
    animationOffset: number;
  } | null>(null);
  const loopWidthRef = useRef(0);
  const [loopDuration, setLoopDuration] = useState(90);
  const loopDirection = speed < 0 ? (direction === 'right' ? 'left' : 'right') : direction;
  const absoluteSpeed = Math.max(Math.abs(speed), 1);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const updateDuration = () => {
      const width = list.getBoundingClientRect().width;
      if (width > 0) {
        loopWidthRef.current = width;
        setLoopDuration(width / absoluteSpeed);
      }
    };

    updateDuration();
    const observer = new ResizeObserver(updateDuration);
    observer.observe(list);
    return () => observer.disconnect();
  }, [absoluteSpeed, logos]);

  const finishDrag = (pointerId: number, root: HTMLDivElement) => {
    const drag = dragRef.current;
    const track = loopRef.current;
    const loopWidth = loopWidthRef.current;
    if (!drag || drag.pointerId !== pointerId || !track || loopWidth <= 0) return;

    const phase = loopDirection === 'left'
      ? -drag.position / loopWidth
      : (drag.position + loopWidth) / loopWidth;
    const normalizedPhase = ((phase % 1) + 1) % 1;
    const durationValue = window.getComputedStyle(track).animationDuration;
    const parsedDuration = Number.parseFloat(durationValue) || loopDuration;
    const duration = durationValue.endsWith('ms') ? parsedDuration / 1000 : parsedDuration;
    const animation = track.getAnimations()[0];

    if (animation) {
      animation.pause();
      animation.currentTime = normalizedPhase * duration * 1000;
    } else {
      track.style.animationDelay = `-${normalizedPhase * duration}s`;
    }

    track.style.translate = '';
    void window.getComputedStyle(track).transform;
    track.style.animationPlayState = '';
    animation?.play();
    dragRef.current = null;
    delete root.dataset.dragging;
  };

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
        if (event.button !== 0 || loopWidthRef.current <= 0) return;
        dragRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          moved: false,
          position: 0,
          animationOffset: 0,
        };
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        const track = loopRef.current;
        if (drag?.pointerId !== event.pointerId || !track) return;
        const loopWidth = loopWidthRef.current;
        if (!drag.moved) {
          if (Math.abs(event.clientX - drag.startX) <= 4) return;
          track.style.animationPlayState = 'paused';
          const transform = window.getComputedStyle(track).transform;
          drag.animationOffset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m41;
          drag.moved = true;
          event.currentTarget.dataset.dragging = '';
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        event.preventDefault();
        drag.position = wrapLoopOffset(drag.animationOffset + event.clientX - drag.startX, loopWidth);
        if (loopWidth > 0) {
          track.style.translate = `${drag.position - drag.animationOffset}px 0`;
        }
      }}
      onPointerUp={(event) => {
        if (dragRef.current?.pointerId !== event.pointerId) return;
        if (dragRef.current.moved) finishDrag(event.pointerId, event.currentTarget);
        else dragRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={(event) => {
        if (dragRef.current?.pointerId !== event.pointerId) return;
        if (dragRef.current.moved) finishDrag(event.pointerId, event.currentTarget);
        else dragRef.current = null;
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
