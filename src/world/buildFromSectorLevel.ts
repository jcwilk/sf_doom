import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math';
import type { Scene } from '@babylonjs/core/scene';
import { activeLevelId, getLevelById, setActiveLevelId, type LevelId } from '../../levels/registry.ts';
import { buildLevelMeshes, type LevelMeshMeta } from '../level/buildMeshes.ts';
import { surfaceMaterial, surfaceWorldHeight, surfaceWorldWidth } from '../world/materials.ts';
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

const SKY_HORIZON_PALETTE: Record<
  TodPeriod,
  {
    hillFar: [number, number, number];
    hillNear: [number, number, number];
    skyline: [number, number, number];
    ground: [number, number, number];
    window?: [number, number, number];
  }
> = {
  day: {
    hillFar: [130, 144, 174],
    hillNear: [104, 116, 140],
    skyline: [84, 88, 104],
    ground: [68, 72, 82],
  },
  dawn: {
    hillFar: [158, 124, 142],
    hillNear: [122, 96, 116],
    skyline: [92, 74, 92],
    ground: [66, 56, 68],
    window: [248, 212, 142],
  },
  dusk: {
    hillFar: [110, 74, 108],
    hillNear: [78, 56, 86],
    skyline: [58, 44, 68],
    ground: [40, 34, 48],
    window: [248, 198, 112],
  },
  night: {
    hillFar: [22, 26, 54],
    hillNear: [16, 20, 42],
    skyline: [12, 14, 30],
    ground: [8, 10, 20],
    window: [236, 194, 108],
  },
};

function gauss(x: number, center: number, width: number): number {
  let d = x - center;
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return Math.exp(-(d * d) / (2 * width * width));
}

function makeSkyTexture(scene: Scene, period: TodPeriod): RawTexture {
  const w = 512;
  const h = 256;
  const data = new Uint8Array(w * h * 4);
  const g = SKY_GRADIENTS[period];
  const hp = SKY_HORIZON_PALETTE[period];

  // Precompute 360-degree impressionistic San Francisco horizon profiles (DR-01):
  // rolling hills (Twin Peaks + Sutro needle, Bernal Heights, Potrero Hill) + low Mission roofline band.
  const farHillV = new Float32Array(w);
  const nearHillV = new Float32Array(w);
  const skylineV = new Float32Array(w);
  const skylineTone = new Float32Array(w);
  const towerTip = new Uint8Array(w);

  for (let x = 0; x < w; x++) {
    const u = x / w;
    const ang = u * Math.PI * 2;
    // Far SF hill ridge (peaks around v=0.43..0.478)
    const twinPeaks = 0.038 * gauss(u, 0.50, 0.045) + 0.032 * gauss(u, 0.57, 0.038);
    const bernal = 0.028 * gauss(u, 0.74, 0.06);
    const potrero = 0.034 * gauss(u, 0.01, 0.06);
    const nob = 0.026 * gauss(u, 0.25, 0.065);
    const undul = 0.008 * Math.sin(ang * 3 + 0.6) + 0.005 * Math.cos(ang * 7 - 1.1);
    farHillV[x] = 0.482 - (twinPeaks + bernal + potrero + nob + Math.max(0, undul));

    // Closer hillside / tree-line band
    const nearUndul =
      0.012 * Math.sin(ang * 4 - 0.8) +
      0.007 * Math.cos(ang * 9 + 0.4) +
      0.014 * gauss(u, 0.53, 0.08) +
      0.016 * gauss(u, 0.02, 0.075);
    nearHillV[x] = 0.492 - Math.max(0, nearUndul);

    // Impressionistic stepped Mission & distant downtown city skyline
    const blockIdx = Math.floor(x / 6);
    const hash = Math.sin(blockIdx * 127.1 + 311.7) * 43758.5453;
    const frac = hash - Math.floor(hash);
    const downtownBoost = gauss(u, 0.25, 0.085) * (0.022 + 0.034 * (frac > 0.5 ? frac : 0.25));
    const lowRise = 0.010 + frac * 0.016;
    skylineV[x] = 0.502 - (lowRise + downtownBoost);
    skylineTone[x] = (frac - 0.5) * 16;

    // Sutro Tower silhouette above Twin Peaks saddle (u ~ 0.535)
    const sutroDx = Math.abs(u - 0.535) * w;
    if (sutroDx < 2.2) towerTip[x] = sutroDx < 0.7 ? 2 : 1;
  }

  for (let y = 0; y < h; y++) {
    // Babylon CreateSphere: v=0 is zenith (+Y), v=0.5 is horizon, v=1 is nadir (-Y).
    const v = y / (h - 1);
    const t = Math.max(0, Math.min(1, (0.51 - v) / 0.34));
    let baseR: number;
    let baseG: number;
    let baseB: number;
    if (t < 0.5) {
      const k = t / 0.5;
      baseR = lerp(g.horizon[0], g.mid[0], k);
      baseG = lerp(g.horizon[1], g.mid[1], k);
      baseB = lerp(g.horizon[2], g.mid[2], k);
    } else {
      const k = (t - 0.5) / 0.5;
      baseR = lerp(g.mid[0], g.zenith[0], k);
      baseG = lerp(g.mid[1], g.zenith[1], k);
      baseB = lerp(g.mid[2], g.zenith[2], k);
    }

    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dither = (BAYER4[(y & 3) * 4 + (x & 3)]! / 15 - 0.5) * 10;
      let r = baseR;
      let gr = baseG;
      let b = baseB;

      const fV = farHillV[x]!;
      const nV = nearHillV[x]!;
      const sV = skylineV[x]!;

      if (v >= 0.506) {
        // Below horizon: grounded urban haze so sky never leaks under far facades
        const gk = Math.min(1, (v - 0.506) / 0.04);
        r = lerp(hp.skyline[0], hp.ground[0], gk);
        gr = lerp(hp.skyline[1], hp.ground[1], gk);
        b = lerp(hp.skyline[2], hp.ground[2], gk);
      } else if (v >= sV) {
        // Low impressionistic Mission roofline / distant downtown skyline
        const tone = skylineTone[x]!;
        const shade = 1 - Math.max(0, (v - sV) / 0.03) * 0.12;
        r = hp.skyline[0] * shade + tone;
        gr = hp.skyline[1] * shade + tone * 0.9;
        b = hp.skyline[2] * shade + tone * 0.8;
        if (hp.window && v > sV + 0.004 && v < 0.502 && (x % 3 === 1) && (y % 3 === 1)) {
          const wh = ((x * 53 + y * 97) % 19);
          if (wh === 0 || (period === 'night' && wh < 3)) {
            r = hp.window[0];
            gr = hp.window[1];
            b = hp.window[2];
          }
        }
      } else if (v >= nV) {
        const k = Math.min(1, (v - nV) / 0.025);
        r = lerp(hp.hillNear[0] + 6, hp.hillNear[0] - 6, k);
        gr = lerp(hp.hillNear[1] + 6, hp.hillNear[1] - 6, k);
        b = lerp(hp.hillNear[2] + 6, hp.hillNear[2] - 6, k);
      } else if (v >= fV) {
        const k = Math.min(1, (v - fV) / 0.03);
        r = lerp(hp.hillFar[0] + 8, hp.hillFar[0] - 6, k);
        gr = lerp(hp.hillFar[1] + 8, hp.hillFar[1] - 6, k);
        b = lerp(hp.hillFar[2] + 8, hp.hillFar[2] - 6, k);
      } else if (towerTip[x] && v >= fV - (towerTip[x] === 2 ? 0.022 : 0.015)) {
        // Impressionistic Sutro Tower spire silhouette
        r = hp.hillFar[0] - 12;
        gr = hp.hillFar[1] - 12;
        b = hp.hillFar[2] - 10;
      } else {
        // Open sky with soft coastal haze & night stars
        const haze =
          period === 'day' && t > 0.08 && t < 0.55
            ? Math.max(0, Math.sin(x * 0.04 + y * 0.07) * Math.cos(x * 0.018 - y * 0.045)) * 10 * Math.sin(t * Math.PI)
            : 0;
        const star =
          g.stars && t > 0.25 && ((x * 73 + y * 151) % 389) === 0
            ? 200
            : 0;
        r += haze + star;
        gr += haze + star;
        b += haze + star;
      }

      data[idx] = Math.max(0, Math.min(255, Math.round(r + dither)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(gr + dither)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b + dither)));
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

  if (levelId === 'mission16') {
    const signW = surfaceWorldWidth('bart_sign');
    const signH = surfaceWorldHeight('bart_sign');
    const sign = MeshBuilder.CreatePlane(
      'ne_bart_sign_plane',
      { width: signW, height: signH, sideOrientation: Mesh.DOUBLESIDE },
      scene,
    );
    sign.position.set(12.52, -4.22, 23.0);
    sign.rotation.y = Math.PI / 2;
    sign.isPickable = false;
    const sector: SectorId = 'concourse';
    sign.material = surfaceMaterial(scene, 'bart_sign', sector, 'ne_bart_sign_mat', {
      doubleSided: true,
      lightGroup: 'mezz_ne_sign_plane',
    });
    sign.metadata = {
      sector,
      layer: 'mezz',
      sectorLight: 0.98,
      centerX: 12.52,
      centerY: -4.22,
      centerZ: 23,
      minX: 12.48,
      maxX: 12.56,
      minZ: 21.1,
      maxZ: 24.9,
      alwaysVisibleNeSign: true,
    } satisfies LevelMeshMeta & { alwaysVisibleNeSign: boolean };
    litMeshes.push(sign);
  }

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
