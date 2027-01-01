import { VIEW_W, VIEW_H, FOV, EYE_Z } from './constants.ts';
import { HAND_PHONE_H, HAND_PHONE_W, HAND_PHONE_X, HAND_PHONE_Y } from '../layout/viewOverlays.ts';
import { rayWallIntersect, normalizeAngle } from './math.ts';
import type { WallDef, SectorDef } from './map.ts';
import { sampleTex, type TexAtlas } from './textures.ts';

export interface SpriteDraw {
  x: number;
  y: number;
  tex: number;
  scale: number;
  flip?: boolean;
  tint?: [number, number, number];
}

export interface SkyColors {
  top: [number, number, number];
  horizon: [number, number, number];
  fog: [number, number, number];
}

export class SectorRenderer {
  private imageData: ImageData;
  private depth: Float32Array;

  constructor(private ctx: CanvasRenderingContext2D) {
    this.imageData = ctx.createImageData(VIEW_W, VIEW_H);
    this.depth = new Float32Array(VIEW_W);
  }

  renderFrame(opts: {
    px: number;
    py: number;
    angle: number;
    walls: WallDef[];
    sectors: SectorDef[];
    textures: TexAtlas[];
    sprites: SpriteDraw[];
    sky: SkyColors;
    floorTint: [number, number, number];
    phoneRaised: boolean;
    phoneTex: TexAtlas;
    trainWindowStripe?: number;
    interiorCeiling?: boolean;
  }) {
    const data = this.imageData.data;
    const { px, py, angle, walls, sectors, textures, sky, floorTint } = opts;
    const ceilSky: [number, number, number] = opts.interiorCeiling
      ? [42, 44, 50]
      : sky.top;

    const playerSector = 0;
    const sec = sectors[playerSector] ?? sectors[0];
    const floorZ = sec.floorZ;
    const ceilZ = sec.ceilZ;

    for (let x = 0; x < VIEW_W; x++) {
      const camX = (2 * x) / VIEW_W - 1;
      const rayA = normalizeAngle(angle + Math.atan(camX * Math.tan(FOV / 2)));
      const rdx = Math.cos(rayA);
      const rdy = Math.sin(rayA);
      const hit = rayWallIntersect(px, py, rdx, rdy, walls);

      if (!hit) {
        this.depth[x] = 1e9;
        for (let y = 0; y < VIEW_H; y++) {
          const t = y / VIEW_H;
          const [r, g, b] = opts.interiorCeiling
            ? ceilSky
            : lerpColor(sky.top, sky.horizon, t < 0.45 ? t / 0.45 : 1);
          setPx(data, x, y, r, g, b, 255);
        }
        continue;
      }

      const dist = hit.dist;
      this.depth[x] = dist;
      const wall = walls[hit.wallIndex];
      const frontSector = sectors[wall.sectorFront] ?? sec;
      const h = (frontSector.ceilZ - frontSector.floorZ) / dist;
      const wallTop = Math.floor((VIEW_H / 2) - (h * (EYE_Z - frontSector.floorZ)) / (ceilZ - floorZ || 1));
      const wallBot = Math.floor((VIEW_H / 2) + (h * (frontSector.ceilZ - EYE_Z)) / (ceilZ - floorZ || 1));
      const tex = textures[wall.texture] ?? textures[0];
      const wx = wall.x2 - wall.x1;
      const wy = wall.y2 - wall.y1;
      const wallLen = Math.hypot(wx, wy) || 1;
      let u = ((hit.hitX - wall.x1) * wx + (hit.hitY - wall.y1) * wy) / wallLen;
      if (hit.side) u = 1 - u;
      u = u - Math.floor(u);

      for (let y = 0; y < VIEW_H; y++) {
        if (y < wallTop) {
          const t = y / (VIEW_H / 2);
          const [r, g, b] = opts.interiorCeiling ? ceilSky : lerpColor(sky.top, sky.horizon, t);
          setPx(data, x, y, r, g, b, 255);
        } else if (y > wallBot) {
          const shade = clamp(1 - dist / 22, 0.25, 1);
          setPx(data, x, y, floorTint[0] * shade, floorTint[1] * shade, floorTint[2] * shade, 255);
        } else {
          const v = (y - wallTop) / (wallBot - wallTop + 0.001);
          let [r, g, b] = sampleTex(tex, u, v);
          let shade = clamp(1 - dist / 20, 0.35, 1) * (frontSector.light / 255);
          if (hit.side) shade *= 0.75;
          setPx(data, x, y, r * shade, g * shade, b * shade, 255);
        }
      }
    }

    if (opts.trainWindowStripe !== undefined) {
      drawTrainWindows(data, opts.trainWindowStripe, sky);
    }

    const sorted = [...opts.sprites].sort((a, b) => dist2(opts.px, opts.py, b.x, b.y) - dist2(opts.px, opts.py, a.x, a.y));
    for (const sp of sorted) {
      this.drawSprite(data, opts.px, opts.py, angle, sp, textures);
    }

    if (opts.phoneRaised) {
      drawPhoneOverlay(data, opts.phoneTex);
    } else {
      drawHandPhone(data, opts.phoneTex);
    }

    this.ctx.putImageData(this.imageData, 0, 0);
  }

  getDepthAt(x: number): number {
    return this.depth[clampInt(x, 0, VIEW_W - 1)];
  }

  private drawSprite(
    data: Uint8ClampedArray,
    px: number,
    py: number,
    angle: number,
    sp: SpriteDraw,
    textures: TexAtlas[],
  ) {
    const dx = sp.x - px;
    const dy = sp.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.2) return;
    const spriteAngle = Math.atan2(dy, dx);
    let rel = normalizeAngle(spriteAngle - angle);
    if (rel < -FOV / 2 - 0.2 || rel > FOV / 2 + 0.2) return;
    const screenX = Math.floor((0.5 + rel / FOV) * VIEW_W);
    const h = Math.floor((sp.scale * VIEW_H) / dist);
    const w = h >> 1;
    const tex = textures[sp.tex] ?? textures[0];
    const top = (VIEW_H / 2) - h / 2;
    for (let sx = -w; sx < w; sx++) {
      const col = screenX + sx;
      if (col < 0 || col >= VIEW_W) continue;
      if (dist >= this.depth[col]) continue;
      const u = (sx + w) / (2 * w);
      for (let sy = 0; sy < h; sy++) {
        const y = Math.floor(top + sy);
        if (y < 0 || y >= VIEW_H) continue;
        const v = sy / h;
        let [r, g, b] = sampleTex(tex, u, v);
        if (sp.tint) {
          r = (r + sp.tint[0]) / 2;
          g = (g + sp.tint[1]) / 2;
          b = (b + sp.tint[2]) / 2;
        }
        const shade = clamp(1 - dist / 18, 0.4, 1);
        const i = (y * VIEW_W + col) * 4;
        if (tex.data[(Math.floor(v * tex.h) * tex.w + Math.floor(u * tex.w)) * 4 + 3] === 0) continue;
        data[i] = r * shade;
        data[i + 1] = g * shade;
        data[i + 2] = b * shade;
        data[i + 3] = 255;
      }
    }
  }
}

function dist2(ax: number, ay: number, bx: number, by: number) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function setPx(data: Uint8ClampedArray, x: number, y: number, r: number, g: number, b: number, a: number) {
  const i = (y * VIEW_W + x) * 4;
  data[i] = r;
  data[i + 1] = g;
  data[i + 2] = b;
  data[i + 3] = a;
}

function lerpColor(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function clampInt(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Math.floor(v)));
}

function drawTrainWindows(data: Uint8ClampedArray, offset: number, sky: SkyColors) {
  const y0 = 80;
  const y1 = 200;
  for (let y = y0; y < y1; y++) {
    for (let x = 40; x < VIEW_W - 40; x += 120) {
      const wx = x + ((offset * 0.4) % 120);
      if (wx < 40 || wx > VIEW_W - 60) continue;
      for (let dy = 0; dy < 70; dy++) {
        const yy = y + dy;
        if (yy >= VIEW_H) break;
        const stripe = Math.floor((wx + dy + offset) / 12) % 2;
        const c = stripe ? [30, 30, 40] : lerpColor(sky.horizon, sky.fog, 0.4);
        for (let dx = 0; dx < 90; dx++) {
          const xx = Math.floor(wx + dx);
          if (xx < 0 || xx >= VIEW_W) continue;
          setPx(data, xx, yy, c[0], c[1], c[2], 255);
        }
      }
    }
  }
}

function drawHandPhone(data: Uint8ClampedArray, phone: TexAtlas) {
  const pw = HAND_PHONE_W;
  const ph = HAND_PHONE_H;
  const baseX = HAND_PHONE_X;
  const baseY = HAND_PHONE_Y;
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const xx = baseX + x;
      const yy = baseY + y;
      if (xx >= VIEW_W || yy >= VIEW_H) continue;
      const palm =
        x > 8 && x < 42 && y > ph - 55 && y < ph - 8 && (x + y) % 5 !== 0;
      const thumb = x > 42 && x < 62 && y > ph - 42 && y < ph - 12;
      if (palm || thumb) {
        setPx(data, xx, yy, 210, 170, 135, 255);
        continue;
      }
      const u = (x - 22) / 56;
      const v = (y - 18) / 98;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const [r, g, b] = sampleTex(phone, u, v);
      setPx(data, xx, yy, r, g, b, 255);
    }
  }
}

function drawPhoneOverlay(data: Uint8ClampedArray, phone: TexAtlas) {
  const pw = 200;
  const ph = 280;
  const baseX = (VIEW_W - pw) / 2;
  const baseY = (VIEW_H - ph) / 2 - 20;
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const u = x / pw;
      const v = y / ph;
      let [r, g, b] = sampleTex(phone, u, v);
      if (v > 0.15 && v < 0.85 && u > 0.1 && u < 0.9) {
        r = 40 + (x + y) % 50;
        g = 80 + (x * 2 + y) % 60;
        b = 120;
      }
      const xx = Math.floor(baseX + x);
      const yy = Math.floor(baseY + y);
      if (xx < 0 || yy < 0 || xx >= VIEW_W || yy >= VIEW_H) continue;
      setPx(data, xx, yy, r, g, b, 255);
    }
  }
}

export function buildPhoneTexture(): TexAtlas {
  const w = 32;
  const h = 48;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const border = x < 2 || y < 2 || x > w - 3 || y > h - 3;
      const screen = x > 4 && x < w - 5 && y > 6 && y < h - 10;
      let r = 30,
        g = 28,
        b = 35,
        a = 255;
      if (border) {
        r = 50;
        g = 50;
        b = 55;
      }
      if (screen) {
        r = 25;
        g = 45;
        b = 70;
      }
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  return { data, w, h };
}