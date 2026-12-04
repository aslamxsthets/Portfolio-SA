import React, { useRef } from 'react';

export const ParallaxCarousel: React.FC<React.PropsWithChildren<{ label: string; className?: string }>> = ({ children, label, className = '' }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; scroll: number; moved: boolean } | null>(null);
  const didDrag = useRef(false);
  const finishTimer = useRef<number | null>(null);
  const finishDrag = (pointerId?: number) => {
    const track = trackRef.current;
    if (!track || !drag.current) return;
    const moved = drag.current.moved;
    drag.current = null;
    if (pointerId !== undefined && track.hasPointerCapture(pointerId)) track.releasePointerCapture(pointerId);
    track.style.scrollBehavior = '';
    delete track.dataset.dragging;
    if (!moved) return;

    const cards = Array.from(track.children) as HTMLElement[];
    const closest = cards.reduce<HTMLElement | null>((best, card) => {
      const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - (track.scrollLeft + track.clientWidth / 2));
      if (!best) return card;
      const bestDistance = Math.abs(best.offsetLeft + best.offsetWidth / 2 - (track.scrollLeft + track.clientWidth / 2));
      return distance < bestDistance ? card : best;
    }, null);
    if (closest) {
      track.scrollTo({
        left: closest.offsetLeft + closest.offsetWidth / 2 - track.clientWidth / 2,
        behavior: 'smooth',
      });
    }
    // Keep the click suppression through the synthetic click fired after pointerup.
    if (finishTimer.current !== null) window.clearTimeout(finishTimer.current);
    finishTimer.current = window.setTimeout(() => { didDrag.current = false; }, 80);
  };
  const moveParallax = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!trackRef.current || drag.current) return;
    for (const card of Array.from(trackRef.current.children) as HTMLElement[]) {
      const rect = card.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        card.style.setProperty('--parallax-x', '0deg');
        card.style.setProperty('--parallax-y', '0deg');
        continue;
      }
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      card.style.setProperty('--parallax-x', `${x * 4}deg`);
      card.style.setProperty('--parallax-y', `${y * -4}deg`);
    }
  };
  return (
    <div
      ref={trackRef}
      className={`parallax-carousel-track ${className}`}
      aria-label={label}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if (finishTimer.current !== null) window.clearTimeout(finishTimer.current);
        didDrag.current = false;
        drag.current = { x: event.clientX, scroll: trackRef.current?.scrollLeft ?? 0, moved: false };
        event.currentTarget.style.scrollBehavior = 'auto';
        event.currentTarget.dataset.dragging = 'true';
        if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (drag.current && trackRef.current) {
          if (Math.abs(event.clientX - drag.current.x) > 6) { drag.current.moved = true; didDrag.current = true; }
          trackRef.current.scrollLeft = drag.current.scroll - (event.clientX - drag.current.x);
        } else moveParallax(event);
      }}
      onPointerUp={(event) => finishDrag(event.pointerId)}
      onPointerCancel={(event) => finishDrag(event.pointerId)}
      onPointerLeave={() => {
        if (!trackRef.current) return;
        for (const card of Array.from(trackRef.current.children)) {
          (card as HTMLElement).style.setProperty('--parallax-x', '0deg');
          (card as HTMLElement).style.setProperty('--parallax-y', '0deg');
        }
      }}
      onClickCapture={(event) => {
        if (didDrag.current) { event.preventDefault(); event.stopPropagation(); }
        didDrag.current = false;
        if (drag.current) finishDrag();
      }}
    >
      {children}
    </div>
  );
};
