import { VIEW_W, VIEW_H } from '../config.ts';

/** Freedoom PLAYPAL (assets/palette/playpal.bin) when loaded; else fallback LUT. */
let playPalCache: Uint8Array | null = null;

export function setPlayPal(data: Uint8Array) {
  playPalCache = data;
}

export function buildPalette256(): Uint8Array {
  if (playPalCache && playPalCache.length >= 768) return playPalCache;
  const lut = new Uint8Array(256 * 3);
  let i = 0;
  const push = (r: number, g: number, b: number) => {
    lut[i++] = r;
    lut[i++] = g;
    lut[i++] = b;
  };

  for (let g = 0; g < 16; g++) {
    const v = Math.round((g / 15) * 255);
    push(v, v, v);
  }
  const browns = [
    [28, 18, 12],
    [48, 32, 22],
    [72, 48, 32],
    [96, 64, 44],
    [120, 82, 56],
    [148, 104, 70],
  ];
  for (const [r, g, b] of browns) push(r, g, b);
  const reds = [
    [48, 12, 12],
    [96, 24, 24],
    [152, 40, 32],
    [200, 64, 48],
  ];
  for (const [r, g, b] of reds) push(r, g, b);
  const blues = [
    [12, 20, 48],
    [24, 40, 88],
    [48, 72, 128],
    [80, 112, 168],
    [120, 152, 200],
  ];
  for (const [r, g, b] of blues) push(r, g, b);
  const greens = [
    [16, 40, 20],
    [32, 72, 36],
    [56, 112, 52],
    [96, 152, 72],
    [140, 200, 100],
  ];
  for (const [r, g, b] of greens) push(r, g, b);
  const cyans = [
    [16, 48, 56],
    [32, 96, 112],
    [64, 144, 160],
  ];
  for (const [r, g, b] of cyans) push(r, g, b);
  const yellows = [
    [56, 48, 16],
    [112, 96, 32],
    [168, 144, 48],
    [216, 184, 64],
  ];
  for (const [r, g, b] of yellows) push(r, g, b);
  while (i < 256 * 3) push(128, 128, 128);
  return lut;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function nearestIndex(r: number, g: number, b: number, lut: Uint8Array): number {
  let best = 0;
  let bestD = 1e9;
  for (let idx = 0; idx < 256; idx++) {
    const dr = r - lut[idx * 3];
    const dg = g - lut[idx * 3 + 1];
    const db = b - lut[idx * 3 + 2];
    const d = dr * dr + dg * dg + db * db;
    if (d < bestD) {
      bestD = d;
      best = idx;
    }
  }
  return best;
}

let scratch: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function scratch2d(): CanvasRenderingContext2D {
  if (!scratch) {
    scratch = document.createElement('canvas');
    scratch.width = VIEW_W;
    scratch.height = VIEW_H;
    scratchCtx = scratch.getContext('2d', { willReadFrequently: true });
  }
  return scratchCtx!;
}

/** Copy WebGL game view → 2D scratch, quantize, return scratch for HUD blit. */
export function quantizeWebGLFrame(
  webglCanvas: HTMLCanvasElement,
  lut: Uint8Array,
  dither = true,
): HTMLCanvasElement {
  const ctx = scratch2d();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(webglCanvas, 0, 0, VIEW_W, VIEW_H);
  const src = ctx.getImageData(0, 0, VIEW_W, VIEW_H);
  const out = src.data;
  for (let y = 0; y < VIEW_H; y++) {
    for (let x = 0; x < VIEW_W; x++) {
      const si = (y * VIEW_W + x) * 4;
      let r = out[si];
      let g = out[si + 1];
      let b = out[si + 2];
      if (dither) {
        const t = (BAYER[(x & 3) | ((y & 3) << 2)] - 7.5) * 4;
        r = clamp8(r + t);
        g = clamp8(g + t);
        b = clamp8(b + t);
      }
      const idx = nearestIndex(r, g, b, lut);
      out[si] = lut[idx * 3];
      out[si + 1] = lut[idx * 3 + 1];
      out[si + 2] = lut[idx * 3 + 2];
      out[si + 3] = 255;
    }
  }
  ctx.putImageData(src, 0, 0);
  return scratch!;
}

function clamp8(v: number) {
  return Math.max(0, Math.min(255, v));
}

export async function loadPlayPalIntoPalette() {
  try {
    const base = import.meta.env.BASE_URL ?? '/sf_doom/';
    const res = await fetch(`${base}assets/palette/playpal.bin`);
    if (res.ok) setPlayPal(new Uint8Array(await res.arrayBuffer()));
  } catch {
    /* fallback LUT */
  }
}