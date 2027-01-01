export type Texture = Uint8ClampedArray;
export type TexAtlas = { data: Texture; w: number; h: number };

const TEX_SIZE = 64;

function makeTex(paint: (x: number, y: number) => [number, number, number, number]): TexAtlas {
  const data = new Uint8ClampedArray(TEX_SIZE * TEX_SIZE * 4);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const [r, g, b, a] = paint(x, y);
      const i = (y * TEX_SIZE + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  return { data, w: TEX_SIZE, h: TEX_SIZE };
}

function brick(base: [number, number, number], mortar: [number, number, number]): TexAtlas {
  return makeTex((x, y) => {
    const row = Math.floor(y / 8);
    void Math.floor((x + (row % 2) * 8) / 16);
    const mortarLine = y % 8 === 0 || (x + (row % 2) * 8) % 16 === 0;
    const c = mortarLine ? mortar : base;
    const n = ((x * 7 + y * 13) % 5) - 2;
    return [clamp8(c[0] + n), clamp8(c[1] + n), clamp8(c[2] + n), 255];
  });
}

function clamp8(v: number) {
  return Math.max(0, Math.min(255, v));
}

export function buildTextures(): TexAtlas[] {
  const textures: TexAtlas[] = [];
  textures.push(brick([120, 90, 70], [80, 70, 60])); // 0 stucco
  textures.push(
    makeTex((_x, y) => {
      const stripe = Math.floor(y / 4) % 2;
      return stripe ? [40, 40, 50, 255] : [60, 60, 70, 255];
    }),
  ); // 1 BART metal
  textures.push(
    makeTex((x, y) => {
      const t = (x + y) % 16 < 8;
      return t ? [180, 50, 40, 255] : [200, 200, 190, 255];
    }),
  ); // 2 mural-ish
  textures.push(
    makeTex((x, y) => {
      const g = 90 + ((x ^ y) & 7) * 3;
      return [40, g, 50, 255];
    }),
  ); // 3 plaza tile
  textures.push(
    makeTex((x, y) => {
      const wall: [number, number, number, number] = y < 48 ? [30, 30, 35, 255] : [50, 50, 55, 255];
      const win = x > 20 && x < 44 && y > 8 && y < 40;
      return win ? ([120, 180, 220, 255] as [number, number, number, number]) : wall;
    }),
  ); // 4 building
  textures.push(
    makeTex(() => [220, 180, 60, 255] as [number, number, number, number]),
  ); // 5 ticket yellow
  textures.push(
    makeTex((x, y) => {
      const sign = y > 20 && y < 44 && x > 8 && x < 56;
      return sign ? [0, 90, 180, 255] : [100, 100, 110, 255];
    }),
  ); // 6 station sign
  textures.push(
    makeTex((x, _y) => {
      const stripe = Math.floor(x / 8) % 2;
      return stripe ? [255, 200, 0, 255] : [40, 40, 40, 255];
    }),
  ); // 7 BART stripe
  return textures;
}

export function sampleTex(atlas: TexAtlas, u: number, v: number): [number, number, number] {
  const x = Math.floor(u * atlas.w) % atlas.w;
  const y = Math.floor(v * atlas.h) % atlas.h;
  const i = (y * atlas.w + x) * 4;
  return [atlas.data[i], atlas.data[i + 1], atlas.data[i + 2]];
}