import React, { useEffect, useRef } from 'react';

type Ripple = { x: number; y: number; started: number };

/** Transparent canvas grid with cursor-triggered expanding shape waves. */
export const CursorWave: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const cell = 54;
    const ripples: Ripple[] = [];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastRipple = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || performance.now() - lastRipple < 55) return;
      lastRipple = performance.now();
      ripples.push({ x: event.clientX, y: event.clientY, started: lastRipple });
      if (ripples.length > 5) ripples.shift();
    };

    const draw = (now: number) => {
      context.clearRect(0, 0, width, height);
      const lightTheme = document.documentElement.dataset.theme === 'light';
      const columns = Math.ceil(width / cell) + 1;
      const rows = Math.ceil(height / cell) + 1;

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const x = column * cell + cell / 2;
          const y = row * cell + cell / 2;
          let energy = 0;

          for (let index = ripples.length - 1; index >= 0; index--) {
            const ripple = ripples[index];
            const age = (now - ripple.started) / 1000;
            if (age > 2.2) {
              ripples.splice(index, 1);
              continue;
            }
            const distance = Math.hypot(x - ripple.x, y - ripple.y);
            const ring = Math.max(0, 1 - Math.abs(distance - age * 340) / 190);
            energy = Math.max(energy, ring * (1 - age / 2.2));
          }

          const scale = (lightTheme ? .32 : .12) + energy * 1.05;
          const radius = (lightTheme ? 3.1 : 2.4) * scale;
          context.save();
          context.translate(x, y);
          context.rotate(energy * .55);
          context.fillStyle = lightTheme
            ? `rgba(83, 61, 135, ${.28 + energy * .42})`
            : `rgba(184, 161, 255, ${.12 + energy * .38})`;
          context.shadowBlur = lightTheme ? 2 + energy * 16 : energy * 14;
          context.shadowColor = lightTheme ? 'rgba(95,70,150,.46)' : 'rgba(157,123,255,.55)';

          const shape = (column * 7 + row * 11) % 3;
          if (shape === 0) {
            context.beginPath();
            context.arc(0, 0, radius, 0, Math.PI * 2);
            context.fill();
          } else if (shape === 1) {
            context.fillRect(-radius, -radius, radius * 2, radius * 2);
          } else {
            context.beginPath();
            context.moveTo(0, -radius * 1.25);
            context.lineTo(radius * 1.1, radius);
            context.lineTo(-radius * 1.1, radius);
            context.closePath();
            context.fill();
          }
          context.restore();
        }
      }

      if (ripples.length && !reducedMotion.matches) frame = requestAnimationFrame(draw);
      else frame = 0;
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const onResize = () => {
      resize();
      start();
    };

    resize();
    start();
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointermove', start, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointermove', start);
    };
  }, []);

  return <canvas className="cursor-wave" ref={canvasRef} aria-hidden="true" />;
};
