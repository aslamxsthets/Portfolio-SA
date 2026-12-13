import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import './DepthCarousel.css';

interface DepthCarouselProps {
  children: React.ReactNode;
  cardWidth?: number;
  cardHeight?: number;
  radius?: number;
  tint?: string;
  depth?: number;
  spread?: number;
  tilt?: number;
  tiltDirection?: 'left' | 'right';
  perspective?: number;
  visibleCards?: number;
  falloff?: number;
  blur?: number;
  duration?: number;
  ease?: string;
  loop?: boolean;
  showControls?: boolean;
  showIndicators?: boolean;
  className?: string;
  label: string;
}

interface CarouselSettings {
  count: number;
  depth: number;
  spread: number;
  tilt: number;
  tiltDirection: 'left' | 'right';
  visibleCards: number;
  falloff: number;
  blur: number;
  duration: number;
  ease: string;
  loop: boolean;
  cardWidth: number;
}

interface DragState {
  x: number;
  startPosition: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  moved: boolean;
  pointerId: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export default function DepthCarousel({
  children,
  cardWidth = 340,
  cardHeight = 380,
  radius = 18,
  tint = '#05060a',
  depth = 220,
  spread = 90,
  tilt = 22,
  tiltDirection = 'right',
  perspective = 1400,
  visibleCards = 4,
  falloff = 0.2,
  blur = 6,
  duration = 700,
  ease = 'power3.out',
  loop = true,
  showControls = true,
  showIndicators = true,
  className = '',
  label,
}: DepthCarouselProps) {
  const cards = useMemo(() => React.Children.toArray(children), [children]);
  const count = cards.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const overlayRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const positionRef = useRef(0);
  const focusRef = useRef(0);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const scaleRef = useRef(1);
  const settingsRef = useRef<CarouselSettings>({
    count,
    depth,
    spread,
    tilt,
    tiltDirection,
    visibleCards,
    falloff,
    blur,
    duration,
    ease,
    loop,
    cardWidth,
  });
  const dragRef = useRef<DragState | null>(null);
  const reducedMotionRef = useRef(false);
  const [active, setActive] = useState(0);

  settingsRef.current = {
    count,
    depth,
    spread,
    tilt,
    tiltDirection,
    visibleCards,
    falloff,
    blur,
    duration,
    ease,
    loop,
    cardWidth,
  };

  const layout = useCallback((position: number) => {
    const settings = settingsRef.current;
    if (!settings.count) return;
    const direction = settings.tiltDirection === 'left' ? -1 : 1;
    const scale = scaleRef.current;

    for (let index = 0; index < settings.count; index++) {
      const card = cardRefs.current[index];
      if (!card) continue;

      let distance = index - position;
      if (settings.loop && settings.count > 1) {
        distance = ((distance % settings.count) + settings.count) % settings.count;
        if (distance > settings.count / 2) distance -= settings.count;
      }

      const behind = Math.max(0, distance);
      const absoluteDistance = Math.abs(distance);
      const shown = absoluteDistance <= settings.visibleCards + 0.5;
      const translateZ = -settings.depth * distance;
      const translateX = direction * settings.spread * distance;
      const rotateY = direction * settings.tilt * clamp(distance, 0, 1);
      let opacity = distance < 0 ? Math.max(0, 1 + distance) : 1;
      if (!shown) opacity = 0;

      const brightness = Math.max(0.15, 1 - behind * settings.falloff);
      const blurAmount = settings.blur > 0
        ? Math.min(settings.blur, (behind / Math.max(1, settings.visibleCards)) * settings.blur)
        : 0;

      card.style.transform = `translate(-50%, -50%) scale(${scale}) translateX(${translateX.toFixed(2)}px) translateZ(${translateZ.toFixed(2)}px) rotateY(${rotateY.toFixed(3)}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.filter = `brightness(${brightness.toFixed(3)}) blur(${blurAmount.toFixed(2)}px)`;
      card.style.zIndex = String(Math.round(2000 - distance * 20));
      card.style.pointerEvents = shown && opacity > 0.05 ? 'auto' : 'none';

      const overlay = overlayRefs.current[index];
      if (overlay) overlay.style.opacity = clamp(behind * settings.falloff * 1.25, 0, 0.86).toFixed(3);
    }
  }, []);

  const tweenTo = useCallback((target: number, animate: boolean) => {
    tweenRef.current?.kill();
    const settings = settingsRef.current;
    const proxy = { position: positionRef.current };
    const tweenDuration = animate && !reducedMotionRef.current ? settings.duration / 1000 : 0;
    tweenRef.current = gsap.to(proxy, {
      position: target,
      duration: tweenDuration,
      ease: settings.ease,
      onUpdate: () => {
        positionRef.current = proxy.position;
        layout(proxy.position);
      },
      onComplete: () => {
        if (settings.count > 0) {
          positionRef.current = ((positionRef.current % settings.count) + settings.count) % settings.count;
        }
        layout(positionRef.current);
      },
    });
  }, [layout]);

  const setFocus = useCallback((rawIndex: number, animate = true) => {
    const settings = settingsRef.current;
    if (!settings.count) return;
    const index = settings.loop
      ? ((rawIndex % settings.count) + settings.count) % settings.count
      : clamp(rawIndex, 0, settings.count - 1);
    let distance = index - positionRef.current;
    if (settings.loop && settings.count > 1) {
      distance = ((distance % settings.count) + settings.count) % settings.count;
      if (distance > settings.count / 2) distance -= settings.count;
    }
    tweenTo(positionRef.current + distance, animate);
    if (index !== focusRef.current) {
      focusRef.current = index;
      setActive(index);
    }
  }, [tweenTo]);

  const navigateBy = useCallback((step: number) => {
    setFocus(focusRef.current + step, true);
  }, [setFocus]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      const settings = settingsRef.current;
      scaleRef.current = clamp(width / (settings.cardWidth + 120), 0.55, 1);
      layout(positionRef.current);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [layout]);

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (settingsRef.current.count < 2) return;
    if (event.target instanceof Element && event.target.closest('button, a')) return;
    tweenRef.current?.kill();
    dragRef.current = {
      x: event.clientX,
      startPosition: positionRef.current,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
      pointerId: event.pointerId,
    };
  }, []);

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const settings = settingsRef.current;
    const stepPixels = Math.max(settings.cardWidth * 0.55 * scaleRef.current, 40);
    const deltaX = event.clientX - drag.x;
    if (!drag.moved && Math.abs(deltaX) > 4) {
      drag.moved = true;
      rootRef.current?.setPointerCapture(drag.pointerId);
    }
    if (!drag.moved) return;

    const now = performance.now();
    const elapsed = Math.max(now - drag.lastTime, 1);
    drag.velocity = (event.clientX - drag.lastX) / elapsed;
    drag.lastX = event.clientX;
    drag.lastTime = now;
    positionRef.current = drag.startPosition - deltaX / stepPixels;
    layout(positionRef.current);
  }, [layout]);

  const onPointerEnd = useCallback(() => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (!drag.moved) return;
    const settings = settingsRef.current;
    const stepPixels = Math.max(settings.cardWidth * 0.55 * scaleRef.current, 40);
    const projectedPosition = positionRef.current - (drag.velocity * 180) / stepPixels;
    setFocus(Math.round(projectedPosition), true);
  }, [setFocus]);

  const onKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigateBy(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigateBy(1);
    }
  }, [navigateBy]);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    layout(positionRef.current);
  }, [layout, count, cardWidth, cardHeight, radius, depth, spread, tilt, tiltDirection, visibleCards, falloff, blur]);

  useEffect(() => () => {
    tweenRef.current?.kill();
  }, []);

  return (
    <div
      ref={rootRef}
      className={`depth-carousel ${className}`.trim()}
      style={{ '--dc-perspective': `${perspective}px`, height: `${cardHeight + 48}px` } as React.CSSProperties}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      <div className="depth-carousel__stage">
        {cards.map((card, index) => (
          <div
            key={React.isValidElement(card) && card.key !== null ? card.key : index}
            className="depth-carousel__card"
            ref={(element) => { cardRefs.current[index] = element; }}
            style={{ width: cardWidth, height: cardHeight, borderRadius: radius }}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}`}
            aria-hidden={active !== index}
            onClick={() => setFocus(index, true)}
          >
            <div className="depth-carousel__content">{card}</div>
            <span
              className="depth-carousel__tint"
              ref={(element) => { overlayRefs.current[index] = element; }}
              style={{ background: tint }}
            />
          </div>
        ))}
      </div>

      {showControls && count > 1 && (
        <>
          <button
            type="button"
            className="depth-carousel__arrow depth-carousel__arrow--prev"
            aria-label="Previous slide"
            onClick={() => navigateBy(-1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="depth-carousel__arrow depth-carousel__arrow--next"
            aria-label="Next slide"
            onClick={() => navigateBy(1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      )}

      {showIndicators && count > 1 && (
        <div className="depth-carousel__dots" role="tablist" aria-label="Slides">
          {cards.map((_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-label={`Go to slide ${index + 1}`}
              className={`depth-carousel__dot${active === index ? ' is-active' : ''}`}
              onClick={() => setFocus(index, true)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
