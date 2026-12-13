import gsap from 'gsap';
import { capturePage, layoutKey, renderScale } from '../capture/capture';
import { inkParams } from '../gl/params';
import { InkRenderer, type InkFrame, type InkSource } from '../gl/renderer';
import { applyTheme, getTheme, otherTheme, type Theme } from './theme';
import { ThemeIcon } from './themeIcon';

export interface Point {
  x: number;
  y: number;
}

const EASE = 'power2.inOut';
const FADE_OUT = 0.15;
const RESIZE_DEBOUNCE_MS = 250;
/** CSS cross-fade used without WebGL2, with reduced motion, or before snapshots are ready. */
const cssFadeDuration = () => window.matchMedia('(max-width: 640px)').matches ? 0.45 : 1.1;

/**
 * Spread shape over time. `growth`: base radius at progress 1 relative to the farthest
 * corner. `cleanupFrom`: fraction of the (linear) duration after which a uniform extra
 * reach slowly eats whatever the noise left behind, so the page is fully covered exactly
 * at the end. `cleanupReach`: that extra reach at t = 1, relative to the farthest corner.
 */
export const SPREAD = { growth: 0.7, cleanupFrom: 0.45, cleanupReach: 0.4, cleanupPow: 2 };

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Everything needed to reproduce a transition exactly ("replay last click"). */
export interface ClickRecord {
  point: Point;
  seed: InkFrame['seed'];
  from: Theme;
}

const REPLAY_HOLD_MS = 400;

type ActiveFrame = Omit<InkFrame, 'progress' | 'radius' | 'time' | 'cleanup'>;

/**
 * Orchestrates the theme transition:
 *  1. keeps fresh snapshots of both themes on the GPU (pre-captured, re-captured on layout change)
 *  2. on toggle, covers the page with the "from" image, flips the live DOM underneath,
 *     spreads the ink, then fades the overlay away onto the already-flipped page
 *  3. if toggled mid-spread, freezes the frame on screen and spreads the next ink over it
 *  4. falls back to a CSS colour cross-fade without WebGL2 or with reduced motion
 */
export class InkTransition {
  private readonly renderer: InkRenderer | null;
  private readonly toggleButton: HTMLButtonElement | null;
  private readonly icon: ThemeIcon | null;
  private readonly onThemeChange?: (theme: Theme) => void;
  private readonly state = { progress: 0, time: 0 };
  private tween: gsap.core.Tween | null = null;
  private fade: gsap.core.Tween | null = null;
  private frame: ActiveFrame | null = null;
  private cssFadeTimer = 0;
  private replayTimer = 0;
  private last: ClickRecord | null = null;
  private pendingToggle: { point?: Point } | null = null;

  private captureGen = 0;
  private capturing = false;
  private captureQueued = false;
  private resizeTimer = 0;
  private disposed = false;
  private bodyObserver: ResizeObserver | null = null;
  private readonly handleResize = () => {
    this.renderer?.resize(renderScale());
    if (this.frame) this.draw();
    this.scheduleCapture(RESIZE_DEBOUNCE_MS);
  };
  private readonly handleMotionChange = () => this.scheduleCapture(0);

  constructor(
    canvas: HTMLCanvasElement,
    toggleButton: HTMLButtonElement | null,
    opts: { webgl?: boolean } = {},
    onThemeChange?: (theme: Theme) => void,
  ) {
    this.toggleButton = toggleButton;
    this.onThemeChange = onThemeChange;
    this.icon = toggleButton ? new ThemeIcon(toggleButton) : null;
    this.icon?.set(getTheme());

    this.renderer = opts.webgl === false ? null : InkRenderer.create(canvas);
    if (!this.renderer) {
      document.documentElement.dataset.ink = 'css';
      return;
    }
    document.documentElement.dataset.ink = 'webgl';

    this.renderer.resize(renderScale());
    this.renderer.watchContext(
      () => this.cancel(),
      () => this.scheduleCapture(0),
    );

    window.addEventListener('resize', this.handleResize);
    // Catches document-height changes that aren't window resizes (late fonts, images).
    this.bodyObserver = new ResizeObserver(() => this.scheduleCapture(RESIZE_DEBOUNCE_MS));
    this.bodyObserver.observe(document.body);
    // Snapshots are skipped under reduced motion; take them if the preference is lifted.
    reducedMotion.addEventListener('change', this.handleMotionChange);

    void document.fonts.ready.then(() => {
      if (!this.disposed) this.scheduleCapture(350);
    });
    // Start warming both theme snapshots as soon as the page is mounted. If the user
    // toggles before the GPU textures are ready, toggle() waits and then runs the ink.
    this.scheduleCapture(0);
  }

  destroy(): void {
    this.disposed = true;
    this.captureGen++;
    window.clearTimeout(this.resizeTimer);
    window.clearTimeout(this.cssFadeTimer);
    window.clearTimeout(this.replayTimer);
    window.removeEventListener('resize', this.handleResize);
    reducedMotion.removeEventListener('change', this.handleMotionChange);
    this.bodyObserver?.disconnect();
    this.tween?.kill();
    this.fade?.kill();
    this.icon?.kill();
    this.renderer?.canvas.classList.remove('is-active');
    this.renderer?.dispose();
    document.documentElement.classList.remove('theme-fade');
    document.documentElement.classList.remove('ink-view-active');
  }

  get isWebGL(): boolean {
    return this.renderer !== null;
  }

  get isAnimating(): boolean {
    return this.frame !== null;
  }

  /** The most recent click, for "replay last click". */
  get lastClick(): ClickRecord | null {
    return this.last;
  }

  /**
   * Toggle the theme, spreading from `point` (viewport CSS px) or from the toggle button.
   * `seed` reproduces a previous spread exactly.
   */
  toggle(point?: Point, seed?: InkFrame['seed']): void {
    if (this.disposed) return;
    window.clearTimeout(this.replayTimer);
    const compact = window.matchMedia('(max-width: 640px)').matches;
    // The live DOM always holds the latest target, so this is right even mid-transition.
    const to = otherTheme(getTheme());
    const renderer = this.renderer;
    const scale = renderScale();
    const key = layoutKey(scale);
    const interrupting = this.frame !== null;

    if (!compact && renderer && !renderer.isLost && !reducedMotion.matches &&
      (!renderer.hasValid(to, key) || (!interrupting && !renderer.hasValid(getTheme(), key)))) {
      this.pendingToggle = { point };
      this.scheduleCapture(0);
      return;
    }

    const canAnimate =
      renderer !== null &&
      !renderer.isLost &&
      !compact &&
      !reducedMotion.matches &&
      renderer.hasValid(to, key) &&
      (interrupting || renderer.hasValid(getTheme(), key));

    if (!canAnimate || !renderer) {
      this.cancel();
      this.crossFade(to, point);
      if (renderer && !compact && !reducedMotion.matches) this.scheduleCapture(0);
      return;
    }

    // Interrupted: freeze exactly what is on screen and spread the new ink over it.
    let from: InkSource = getTheme();
    if (interrupting) {
      this.tween?.kill();
      this.fade?.kill();
      this.tween = this.fade = null;
      renderer.resize(scale);
      const frozen = this.currentFrame();
      from = frozen && renderer.freeze(frozen) ? 'composite' : getTheme();
    }

    const center = point ?? this.toggleCenter();
    const maxDist = farthestCorner(center);
    const frameSeed = seed ?? randomSeed();
    this.last = { point: center, seed: frameSeed, from: otherTheme(to) };
    this.frame = { from, to, center, maxDist, seed: frameSeed };
    this.state.progress = 0;
    this.state.time = 0;

    const chromeFrom = this.icon?.readChrome();
    renderer.resize(scale);
    this.draw();
    // Same task: the overlay (showing "from") and the flipped DOM hit the screen together.
    gsap.set(renderer.canvas, { opacity: 1 });
    renderer.canvas.classList.add('is-active');
    applyTheme(to, this.toggleButton);
    this.onThemeChange?.(to);

    const duration = inkParams.duration;
    this.icon?.morphTo(to, {
      duration,
      ease: EASE,
      timeScale: inkParams.timeScale,
      chromeFrom,
      chromeDelay: this.inkArrival(center, maxDist, this.toggleCenter()) * duration,
    });

    this.tween = gsap.to(this.state, {
      progress: 1,
      duration,
      ease: EASE,
      onUpdate: () => {
        // Tween-local seconds: slow motion slows the drift too, so it looks identical.
        this.state.time = this.tween?.time() ?? 0;
        this.draw();
      },
      onComplete: () => this.finish(),
    });
    this.tween.timeScale(inkParams.timeScale);
  }

  /**
   * Re-run the last click: snap back to the theme it started from, hold briefly (a clean
   * first frame for the recording), then spread again with the same point and seed.
   */
  replay(): boolean {
    const last = this.last;
    if (!last) return false;
    window.clearTimeout(this.replayTimer);
    this.cancel();
    this.icon?.kill();
    if (getTheme() !== last.from) {
      applyTheme(last.from, this.toggleButton);
      this.onThemeChange?.(last.from);
      this.icon?.set(last.from);
    }
    this.replayTimer = window.setTimeout(() => this.toggle(last.point, last.seed), REPLAY_HOLD_MS);
    return true;
  }

  /** Live playback rate (slow motion), applied to a running transition too. */
  setTimeScale(scale: number): void {
    inkParams.timeScale = scale;
    this.tween?.timeScale(scale);
    this.fade?.timeScale(scale);
    this.icon?.setTimeScale(scale);
  }

  private currentFrame(): InkFrame | null {
    if (!this.frame) return null;
    const { progress, time } = this.state;
    const { maxDist } = this.frame;
    const linear = Math.min(1, time / inkParams.duration);
    const ramp = Math.max(0, (linear - SPREAD.cleanupFrom) / (1 - SPREAD.cleanupFrom));
    // Second term only acts in the last ~3% (≈40ms): a guarantee for unlucky seeds so the
    // final frame is exactly the "to" snapshot before the fade (measured residual is 0).
    const cleanup =
      ramp ** SPREAD.cleanupPow * maxDist * SPREAD.cleanupReach + Math.max(0, (linear - 0.97) / 0.03) * maxDist;
    return { ...this.frame, progress, time, radius: progress * maxDist * SPREAD.growth, cleanup };
  }

  private draw(): void {
    const frame = this.currentFrame();
    if (this.renderer && frame) this.renderer.draw(frame);
  }

  private finish(): void {
    const canvas = this.renderer?.canvas;
    this.tween = null;
    if (!canvas) return;
    this.fade = gsap
      .to(canvas, { opacity: 0, duration: FADE_OUT, ease: 'none', onComplete: () => this.hide() })
      .timeScale(inkParams.timeScale);
  }

  private hide(): void {
    this.fade = null;
    this.frame = null;
    this.renderer?.canvas.classList.remove('is-active');
    if (this.captureQueued) this.scheduleCapture(0);
  }

  private cancel(): void {
    if (!this.frame) return;
    this.tween?.kill();
    this.fade?.kill();
    this.tween = null;
    this.hide();
  }

  /** Plain CSS colour transition (no WebGL2, reduced motion, or snapshots not ready yet). */
  private crossFade(to: Theme, point?: Point): void {
    const root = document.documentElement;
    const motion = !reducedMotion.matches;

    const transitionDocument = document as Document & {
      startViewTransition?: (update: () => void) => { finished: Promise<void> };
    };
    if (transitionDocument.startViewTransition) {
      const center = point ?? this.toggleCenter();
      const compact = window.matchMedia('(max-width: 640px)').matches;
      root.style.setProperty('--ink-view-x', `${center.x}px`);
      root.style.setProperty('--ink-view-y', `${center.y}px`);
      root.style.setProperty('--ink-view-duration', motion ? (compact ? '0.75s' : '2.2s') : '0.45s');
      root.classList.add('ink-view-active');
      try {
        const transition = transitionDocument.startViewTransition(() => {
          applyTheme(to, this.toggleButton);
          this.onThemeChange?.(to);
        });
        if (motion) {
          this.icon?.morphTo(to, { duration: compact ? 0.75 : inkParams.duration, ease: EASE, timeScale: 1 });
        } else {
          this.icon?.set(to);
        }
        const cleanup = () => {
          root.classList.remove('ink-view-active');
          root.style.removeProperty('--ink-view-x');
          root.style.removeProperty('--ink-view-y');
          root.style.removeProperty('--ink-view-duration');
          if (this.captureQueued) this.scheduleCapture(0);
        };
        void transition.finished.then(cleanup, cleanup);
      } catch {
        root.classList.remove('ink-view-active');
        root.style.removeProperty('--ink-view-x');
        root.style.removeProperty('--ink-view-y');
        root.style.removeProperty('--ink-view-duration');
        this.startCssFade(to, motion);
      }
      return;
    }

    this.startCssFade(to, motion);
  }

  private startCssFade(to: Theme, motion: boolean): void {
    const root = document.documentElement;
    const duration = cssFadeDuration();
    root.classList.add('theme-fade');
    root.style.setProperty('--theme-fade', `${duration}s`);
    applyTheme(to, this.toggleButton);
    this.onThemeChange?.(to);
    if (motion) {
      const compact = window.matchMedia('(max-width: 640px)').matches;
      this.icon?.morphTo(to, { duration: duration * (compact ? 1 : 1.6), ease: 'power2.inOut', timeScale: 1 });
    } else {
      this.icon?.set(to);
    }
    window.clearTimeout(this.cssFadeTimer);
    this.cssFadeTimer = window.setTimeout(() => {
      root.classList.remove('theme-fade');
      if (this.captureQueued) this.scheduleCapture(0);
    }, duration * 1000 + 50);
  }

  /**
   * Fraction of the duration at which the base ink front reaches `target` (the eased
   * radius inverted; slightly early, since the noise lets the front lead).
   */
  private inkArrival(center: Point, maxDist: number, target: Point): number {
    const dist = Math.hypot(target.x - center.x, target.y - center.y);
    if (dist < 28) return 0;
    const p = Math.min(1, dist / (maxDist * SPREAD.growth * 1.15));
    // Inverse of power3.out, capped: the end-of-spread cleanup sweeps the last corners by ~85%.
    return Math.min(0.85, 1 - Math.cbrt(1 - p));
  }

  private toggleCenter(): Point {
    const r = this.toggleButton?.getBoundingClientRect();
    if (!r) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // ---------- Capture scheduling ----------

  private scheduleCapture(delay: number): void {
    if (this.disposed) return;
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => void this.captureAll(), delay);
  }

  private async captureAll(): Promise<void> {
    if (this.disposed) return;
    const renderer = this.renderer;
    if (!renderer || renderer.isLost || reducedMotion.matches) return;

    // Capturing blocks the main thread; never do it mid-animation (or mid CSS fade, which
    // would bake half-transitioned colours into the snapshot).
    if (this.capturing || this.frame || document.documentElement.classList.contains('theme-fade') || document.documentElement.classList.contains('ink-view-active')) {
      this.captureQueued = true;
      return;
    }

    const scale = renderScale();
    const key = layoutKey(scale);
    const current = getTheme();
    const themes: Theme[] = [current, otherTheme(current)].filter((t) => !renderer.hasValid(t, key));
    this.captureQueued = false;
    if (themes.length === 0) {
      this.resumePendingToggle(current, key);
      return;
    }

    const gen = ++this.captureGen;
    this.capturing = true;
    try {
      for (const theme of themes) {
        const snap = await capturePage(theme, scale, renderer.maxTextureSize);
        if (this.disposed || gen !== this.captureGen) return;
        if (snap.key !== layoutKey(renderScale())) {
          // Layout changed while capturing; this snapshot is already stale.
          this.captureQueued = true;
          break;
        }
        renderer.upload(snap);
        if (import.meta.env.DEV) {
          console.debug(
            `[ink] captured ${theme} ${snap.canvas.width}×${snap.canvas.height} in ${snap.ms.toFixed(0)}ms`,
          );
        }
      }
    } catch (err) {
      console.error('[ink] capture failed', err);
      const pending = this.pendingToggle;
      if (pending) {
        this.pendingToggle = null;
        const to = otherTheme(getTheme());
        this.crossFade(to, pending.point);
      }
    } finally {
      this.capturing = false;
    }
    if (this.captureQueued) this.scheduleCapture(RESIZE_DEBOUNCE_MS);
    this.resumePendingToggle(getTheme(), layoutKey(renderScale()));
  }

  private resumePendingToggle(current: Theme, key: string): void {
    const pending = this.pendingToggle;
    const renderer = this.renderer;
    if (!pending || !renderer || renderer.isLost || reducedMotion.matches) return;
    if (!renderer.hasValid(current, key) || !renderer.hasValid(otherTheme(current), key)) return;
    this.pendingToggle = null;
    this.toggle(pending.point);
  }
}

function farthestCorner(p: Point): number {
  const w = document.documentElement.clientWidth;
  const h = document.documentElement.clientHeight;
  return Math.max(Math.hypot(p.x, p.y), Math.hypot(w - p.x, p.y), Math.hypot(p.x, h - p.y), Math.hypot(w - p.x, h - p.y)) + 4;
}

function randomSeed(): InkFrame['seed'] {
  return { x: Math.random() * 64 - 32, y: Math.random() * 64 - 32, angle: Math.random() * Math.PI * 2 };
}
