import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math';
import type { Scene } from '@babylonjs/core/scene';
import { activeLevelId, getLevelById, setActiveLevelId, type LevelId } from '../../levels/registry.ts';
import { buildLevelMeshes } from '../level/buildMeshes.ts';
import { mergeStaticLevelMeshes } from '../level/mergeStaticMeshes.ts';
import { sampleFloorY } from '../level/query.ts';
import { registerMission16SectorColliders } from '../level/registerColliders.ts';
import type { LevelLayer } from '../level/layers.ts';
import { spriteBillboard, SPRITE_SIZES, type SpriteAssetKey } from '../textures/sprites.ts';
import type { SectorId } from '../render/sectors.ts';
import type { TodPeriod } from '../game/tod.ts';

export interface PropBillboard {
  id: string;
  mesh: Mesh;
  x: number;
  z: number;
  sector: SectorId;
  layer: LevelLayer;
}

const SKY_GRADIENTS: Record<TodPeriod, { horizon: [number, number, number]; mid: [number, number, number]; zenith: [number, number, number]; stars?: boolean }> = {
  // Colors tuned to map cleanly onto Freedoom PLAYPAL blue / sunset / indigo ramps.
  day: {
    horizon: [192, 206, 255],
    mid: [118, 134, 255],
    zenith: [46, 56, 224],
  },
  dawn: {
    horizon: [255, 186, 116],
    mid: [188, 150, 212],
    zenith: [72, 72, 200],
  },
  dusk: {
    horizon: [248, 128, 72],
    mid: [152, 78, 132],
    zenith: [36, 36, 136],
  },
  night: {
    horizon: [28, 32, 76],
    mid: [12, 14, 48],
    zenith: [4, 4, 18],
    stars: true,
  },
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function makeSkyTexture(scene: Scene, period: TodPeriod): RawTexture {
  const w = 256;
  const h = 128;
  const data = new Uint8Array(w * h * 4);
  const g = SKY_GRADIENTS[period];

  for (let y = 0; y < h; y++) {
    // Babylon CreateSphere: v=0 is zenith (+Y), v=0.5 is horizon, v=1 is nadir (-Y).
    const v = y / (h - 1);
    const t = Math.max(0, Math.min(1, (0.51 - v) / 0.34));
    let r: number;
    let gr: number;
    let b: number;
    if (t < 0.5) {
      const k = t / 0.5;
      r = lerp(g.horizon[0], g.mid[0], k);
      gr = lerp(g.horizon[1], g.mid[1], k);
      b = lerp(g.horizon[2], g.mid[2], k);
    } else {
      const k = (t - 0.5) / 0.5;
      r = lerp(g.mid[0], g.zenith[0], k);
      gr = lerp(g.mid[1], g.zenith[1], k);
      b = lerp(g.mid[2], g.zenith[2], k);
    }
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dither = (BAYER4[(y & 3) * 4 + (x & 3)]! / 15 - 0.5) * 14;
      const haze =
        period === 'day' && t > 0.08 && t < 0.55
          ? Math.max(0, Math.sin(x * 0.075 + y * 0.14) * Math.cos(x * 0.032 - y * 0.09)) * 18 * Math.sin(t * Math.PI)
          : 0;
      const star =
        g.stars && t > 0.25 && ((x * 73 + y * 151) % 197) === 0
          ? 200
          : 0;
      data[idx] = Math.max(0, Math.min(255, Math.round(r + dither + haze + star)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(gr + dither + haze + star)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b + dither + haze + star)));
      data[idx + 3] = 255;
    }
  }

  const tex = RawTexture.CreateRGBATexture(
    data,
    w,
    h,
    scene,
    false,
    false,
    Texture.BILINEAR_SAMPLINGMODE,
  );
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  tex.name = `skyTex_${period}`;
  return tex;
}

function buildSky(scene: Scene): { skyDome: Mesh; skyTextures: Record<TodPeriod, RawTexture> } {
  const sky = MeshBuilder.CreateSphere(
    'skyDome',
    { diameter: 700, segments: 32, sideOrientation: Mesh.BACKSIDE },
    scene,
  );
  sky.isPickable = false;
  sky.infiniteDistance = true;
  sky.isVisible = true;

  const skyTextures: Record<TodPeriod, RawTexture> = {
    dawn: makeSkyTexture(scene, 'dawn'),
    day: makeSkyTexture(scene, 'day'),
    dusk: makeSkyTexture(scene, 'dusk'),
    night: makeSkyTexture(scene, 'night'),
  };

  const mat = new StandardMaterial('skyMat', scene);
  mat.disableLighting = true;
  mat.specularColor = Color3.Black();
  mat.diffuseColor = Color3.Black();
  mat.ambientColor = Color3.Black();
  mat.emissiveColor = Color3.White();
  mat.diffuseTexture = skyTextures.day;
  mat.backFaceCulling = false;
  sky.material = mat;
  return { skyDome: sky, skyTextures };
}

export interface WorldRefs {
  skyDome: Mesh;
  skyTextures: Record<TodPeriod, RawTexture>;
  tunnelLights: Mesh[];
  doorPanels: Mesh[];
  litMeshes: Mesh[];
  propBillboards: PropBillboard[];
  meshMergeStats: import('../level/mergeStaticMeshes.ts').MeshMergeStats;
}

function resolveLevelId(): LevelId {
  if (typeof globalThis !== 'undefined' && 'location' in globalThis) {
    const loc = globalThis as unknown as { location?: { search: string } };
    const q = new URLSearchParams(loc.location?.search ?? '').get('level');
    if (q === 'testbox' || q === 'mission16') return q;
  }
  return activeLevelId();
}

export function buildMission16World(scene: Scene): WorldRefs {
  const levelId = resolveLevelId();
  setActiveLevelId(levelId);
  const level = getLevelById(levelId);
  registerMission16SectorColliders();
  const built = buildLevelMeshes(scene, level);
  const { litMeshes, stats: meshMergeStats } = mergeStaticLevelMeshes(built.litMeshes);
  const { skyDome, skyTextures } = buildSky(scene);
  const propBillboards: PropBillboard[] = [];
  const litExtra: Mesh[] = [];

  for (const t of level.map.things) {
    if (t.kind !== 'sprite' || !t.subtype) continue;
    const key = t.subtype as SpriteAssetKey;
    const layer: LevelLayer = t.layer ?? 'street';
    const [defW, defH] = SPRITE_SIZES[key] ?? [1.0, 1.5];
    const w = t.w ?? defW;
    const h = t.h ?? defH;
    const floorY = sampleFloorY(level, t.x, t.z, layer);
    const sector: SectorId =
      layer === 'platform'
        ? 'platform'
        : layer === 'mezz'
          ? 'concourse'
          : layer === 'train'
            ? 'train'
            : Math.abs(t.x) > 8 && Math.abs(t.z) > 8
              ? 'plaza'
              : 'street';
    propBillboards.push(
      spriteBillboard(
        scene,
        litExtra,
        t.id,
        t.x,
        floorY + h * 0.5,
        t.z,
        key,
        w,
        h,
        sector,
        layer,
      ),
    );
  }

  return {
    skyDome,
    skyTextures,
    tunnelLights: [],
    doorPanels: [],
    litMeshes,
    propBillboards,
    meshMergeStats,
  };
}
