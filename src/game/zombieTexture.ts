import type { TexAtlas } from '../engine/textures.ts';

export function buildZombieTexture(): TexAtlas {
  const w = 24;
  const h = 40;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let a = 0;
      let r = 180,
        g = 40,
        b = 200;
      const cx = x - w / 2;
      const head = y < 12 && cx * cx + (y - 6) * (y - 6) < 36;
      const body = y >= 10 && y < 28 && Math.abs(cx) < 7;
      const legs = y >= 28 && (Math.abs(cx - 3) < 3 || Math.abs(cx + 3) < 3);
      if (head || body || legs) {
        a = 255;
        if (head) {
          g = 200;
          r = 120;
          b = 220;
        }
        if (body) {
          r = 90;
          g = 30;
          b = 120;
        }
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