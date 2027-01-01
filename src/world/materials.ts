import { Color3 } from '@babylonjs/core/Maths/math';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { SectorId } from '../render/sectors.ts';
import table from '../../assets/materials.json';

export type SurfaceId = keyof typeof table;

type SurfaceDef = {
  file: string;
  tint: [number, number, number];
  procedural?: string;
  flat?: boolean;
  tileable?: boolean;
  alpha?: boolean;
};

const env = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
const base = env?.BASE_URL ?? '/sf_doom/';
const texCache = new Map<string, Texture>();
const matCache = new Map<string, StandardMaterial>();

function loadTex(
  scene: Scene,
  file: string,
  name: string,
  opts: { tileable?: boolean; alpha?: boolean },
): Texture {
  const path = `${base}assets/sf/${file}`;
  const hit = texCache.get(path);
  if (hit) return hit;
  const tex = new Texture(path, scene, false, true, Texture.NEAREST_SAMPLINGMODE);
  tex.name = name;
  if (opts.tileable) {
    tex.wrapU = Texture.WRAP_ADDRESSMODE;
    tex.wrapV = Texture.WRAP_ADDRESSMODE;
    tex.uScale = 2;
    tex.vScale = 2;
  } else {
    tex.wrapU = Texture.CLAMP_ADDRESSMODE;
    tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  }
  tex.hasAlpha = !!opts.alpha;
  texCache.set(path, tex);
  return tex;
}

export function surfaceMaterial(
  scene: Scene,
  surface: SurfaceId,
  sector: SectorId,
  name?: string,
  uvScale?: { u: number; v: number },
): StandardMaterial {
  const key = `${surface}:${sector}:${uvScale?.u ?? 0}:${uvScale?.v ?? 0}`;
  const cached = matCache.get(key);
  if (cached) return cached;

  const def = table[surface] as SurfaceDef;
  const matName = name ?? `surf_${surface}`;
  const mat = new StandardMaterial(matName, scene);
  mat.disableLighting = true;
  mat.specularColor = Color3.Black();
  mat.diffuseColor = Color3.Black();
  const [r, g, b] = def.tint;
  mat.emissiveColor = new Color3(r, g, b);
  mat.metadata = { sector, surface, baseTint: def.tint };

  if (def.flat) {
    matCache.set(key, mat);
    return mat;
  }

  const tex = loadTex(scene, def.file, matName, {
    tileable: def.tileable,
    alpha: def.alpha,
  });
  if (uvScale) {
    tex.uScale = uvScale.u;
    tex.vScale = uvScale.v;
  }
  mat.emissiveTexture = tex;
  mat.diffuseTexture = tex;
  if (def.alpha) {
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
  }
  matCache.set(key, mat);
  return mat;
}

export function listSurfaces(): SurfaceId[] {
  return Object.keys(table) as SurfaceId[];
}