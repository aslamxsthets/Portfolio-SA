import type { Theme } from '../ui/theme';

/**
 * Full-document snapshots of the page in a given theme.
 *
 * We capture the whole document (not just the viewport) so a snapshot stays valid
 * while the user scrolls; the shader picks the visible window using the live scroll
 * offset. The theme is applied to html2canvas' *cloned* document via `onclone`, so the
 * live page never flickers during pre-capture.
 */

export interface Snapshot {
  theme: Theme;
  canvas: HTMLCanvasElement;
  /** Texture pixels per CSS pixel. */
  scale: number;
  /** Layout this snapshot is valid for; see {@link layoutKey}. */
  key: string;
  ms: number;
}

const BACKGROUND: Record<Theme, string> = {
  light: '#f1f3f9',
  dark: '#080a10',
};

const isCoarsePointer = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Device-pixel ratio used for both the snapshots and the overlay canvas. */
export function renderScale(): number {
  const cap = isCoarsePointer() ? 1.5 : 2;
  return Math.min(window.devicePixelRatio || 1, cap);
}

export function documentSize(): { width: number; height: number } {
  const el = document.documentElement;
  return { width: el.clientWidth, height: Math.max(el.scrollHeight, el.clientHeight) };
}

/**
 * Identifies the layout a snapshot depends on. Viewport height is deliberately
 * excluded (mobile URL-bar show/hide changes it without reflowing the document).
 */
export function layoutKey(scale: number): string {
  const { width, height } = documentSize();
  return `${width}x${height}@${scale}`;
}

export async function capturePage(theme: Theme, scale: number, maxTextureSize: number): Promise<Snapshot> {
  const t0 = performance.now();
  const key = layoutKey(scale);
  const { width, height } = documentSize();

  // Never exceed what the GPU can hold; the shader handles scale != canvas DPR.
  const safeScale = Math.min(scale, maxTextureSize / width, maxTextureSize / height);

  // Lazy-loaded: html2canvas is ~200 KB and only needed after first paint.
  const { default: html2canvas } = await import('html2canvas');
  const canvas = await html2canvas(document.body, {
    scale: safeScale,
    backgroundColor: BACKGROUND[theme],
    x: 0,
    y: 0,
    width,
    height,
    scrollX: 0,
    scrollY: 0,
    // The clone iframe renders without a scrollbar, so give it the live page's
    // scrollbar-less width; otherwise centred content shifts by half a scrollbar.
    windowWidth: width,
    windowHeight: document.documentElement.clientHeight,
    logging: false,
    useCORS: true,
    onclone: (doc) => {
      doc.documentElement.dataset.theme = theme;
      doc.documentElement.classList.toggle('dark', theme === 'dark');
      doc.documentElement.style.colorScheme = theme;
      // Tailwind 4 can emit OKLCH colors; html2canvas 1.x only parses RGB/hex colors.
      // Resolve computed colors in the browser and inline RGB values in the cloned page.
      const probe = doc.createElement('canvas');
      probe.width = probe.height = 1;
      const ctx = probe.getContext('2d', { willReadFrequently: true });
      const colorCache = new Map<string, string>();
      const unsupportedColor = /(?:oklch|oklab|color)\(/i;
      const toRgba = (value: string) => {
        if (!ctx || !value || value === 'none' || value === 'transparent' || !unsupportedColor.test(value)) {
          return value;
        }
        const cached = colorCache.get(value);
        if (cached) return cached;
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000';
        ctx.fillStyle = value;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        const rgba = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
        colorCache.set(value, rgba);
        return rgba;
      };
      const normalizeColorFunctions = (value: string) =>
        value.replace(/(?:oklch|oklab|color)\([^)]*\)/gi, (color) => toRgba(color));
      doc.querySelectorAll<HTMLElement>('*').forEach((el) => {
        const style = doc.defaultView?.getComputedStyle(el);
        if (!style) return;
        el.style.color = toRgba(style.color);
        el.style.backgroundColor = toRgba(style.backgroundColor);
        el.style.borderTopColor = toRgba(style.borderTopColor);
        el.style.borderRightColor = toRgba(style.borderRightColor);
        el.style.borderBottomColor = toRgba(style.borderBottomColor);
        el.style.borderLeftColor = toRgba(style.borderLeftColor);
        el.style.outlineColor = toRgba(style.outlineColor);
        el.style.textDecorationColor = toRgba(style.textDecorationColor);
        el.style.webkitTextStrokeColor = toRgba(style.webkitTextStrokeColor);
        el.style.boxShadow = 'none';
        el.style.textShadow = 'none';
        el.style.transition = 'none';
        el.style.animation = 'none';
        el.style.backgroundImage = normalizeColorFunctions(style.backgroundImage);
      });
      // The live toggle is drawn above the overlay, so leave a hole for it. `visibility`
      // (not data-html2canvas-ignore) keeps its box in the layout so the nav doesn't shift.
      doc.querySelectorAll<HTMLElement>('[data-ink-live]').forEach((el) => {
        el.style.visibility = 'hidden';
      });
    },
  });

  return { theme, canvas, scale: safeScale, key, ms: performance.now() - t0 };
}
