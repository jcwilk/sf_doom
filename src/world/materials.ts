import { Color3 } from '@babylonjs/core/Maths/math';
import { Material } from '@babylonjs/core/Materials/material';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { SectorId } from '../render/sectors.ts';
import table from '../../assets/materials.json';
import { emit } from '../game/events.ts';

export type SurfaceId = keyof typeof table;

type SurfaceDef = {
  file: string;
  tint: [number, number, number];
  flat?: boolean;
  tileable?: boolean;
  alpha?: boolean;
  metersPerTile?: number;
  worldWidth?: number;
  worldHeight?: number;
  facade?: boolean;
};

const env = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
const base = env?.BASE_URL ?? '/sf_doom/';
const texCache = new WeakMap<Scene, Map<string, Texture>>();
const matCache = new WeakMap<Scene, Map<string, StandardMaterial>>();

const DEFAULT_WORLD_M = 2;

function sceneTexMap(scene: Scene): Map<string, Texture> {
  let m = texCache.get(scene);
  if (!m) {
    m = new Map();
    texCache.set(scene, m);
  }
  return m;
}

function sceneMatMap(scene: Scene): Map<string, StandardMaterial> {
  let m = matCache.get(scene);
  if (!m) {
    m = new Map();
    matCache.set(scene, m);
  }
  return m;
}

function loadTex(scene: Scene, file: string, name: string, alpha?: boolean): Texture {
  const path = `${base}assets/sf/${file}`;
  const cache = sceneTexMap(scene);
  const hit = cache.get(path);
  if (hit) return hit;

  // Nearest magnification preserves crisp Doom pixels up close; opaque textures enable mipmaps with
  // nearest-mipmap minification to stop far floor/ceiling shimmer, while alpha cutouts stay unmipped.
  const tex = new Texture(
    path,
    scene,
    !!alpha,
    true,
    alpha ? Texture.NEAREST_SAMPLINGMODE : Texture.NEAREST_NEAREST_MIPNEAREST,
  );
  tex.name = name;
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = 1;
  tex.vScale = 1;
  tex.hasAlpha = !!alpha;
  cache.set(path, tex);
  return tex;
}

export function surfaceWorldWidth(surface: string): number {
  if (!(surface in table)) return DEFAULT_WORLD_M;
  const def = table[surface as SurfaceId] as SurfaceDef;
  return def.worldWidth ?? def.metersPerTile ?? DEFAULT_WORLD_M;
}

export function surfaceWorldHeight(surface: string): number {
  if (!(surface in table)) return DEFAULT_WORLD_M;
  const def = table[surface as SurfaceId] as SurfaceDef;
  return def.worldHeight ?? def.metersPerTile ?? DEFAULT_WORLD_M;
}

export function metersPerTile(surface: string): number {
  return surfaceWorldWidth(surface);
}

export function isFacadeSurface(surface: string): boolean {
  if (!(surface in table)) return surface.startsWith('facade_');
  const def = table[surface as SurfaceId] as SurfaceDef;
  return !!def.facade || surface.startsWith('facade_');
}

export function isAlphaSurface(surface: string): boolean {
  if (!(surface in table)) return false;
  const def = table[surface as SurfaceId] as SurfaceDef;
  return !!def.alpha;
}

function warnTextureMissing(surface: string) {
  const payload = {
    type: 'warning' as const,
    code: 'texture_missing',
    message: `Unknown surface id "${surface}"`,
    tick: 0,
    ts: Date.now(),
  };
  try {
    emit(payload);
  } catch {
    console.warn('[texture_missing]', surface);
  }
}

export function surfaceMaterial(
  scene: Scene,
  surface: SurfaceId | string,
  sector: SectorId,
  name?: string,
  opts?: { doubleSided?: boolean; lightGroup?: string },
): StandardMaterial {
  const doubleSided = opts?.doubleSided ?? false;
  const group = opts?.lightGroup ?? sector;
  const key = `${surface}:${sector}:${group}:${doubleSided ? '2s' : '1s'}`;
  const cache = sceneMatMap(scene);
  const cached = cache.get(key);
  if (cached) return cached;

  const matName = name ?? `surf_${surface}_${group}`;
  const mat = new StandardMaterial(matName, scene);
  // Babylon StandardMaterial with disableLighting=true computes:
  //   finalColor = clamp(emissiveColor, 0, 1) * diffuseTexture.rgb
  // So we attach the texture ONLY to diffuseTexture (never emissiveTexture, which adds instead of multiplies).
  mat.disableLighting = true;
  mat.specularColor = Color3.Black();
  mat.diffuseColor = Color3.Black();
  mat.ambientColor = Color3.Black();
  mat.emissiveColor = new Color3(1, 1, 1);
  mat.backFaceCulling = !doubleSided;
  mat.metadata = { sector, surface };

  if (!(surface in table)) {
    warnTextureMissing(surface);
    mat.emissiveColor = new Color3(0.45, 0.45, 0.48);
    cache.set(key, mat);
    return mat;
  }

  const def = table[surface as SurfaceId] as SurfaceDef;
  mat.metadata = { sector, surface, baseTint: def.tint };

  if (def.flat) {
    cache.set(key, mat);
    return mat;
  }

  const tex = loadTex(scene, def.file, matName, def.alpha);
  mat.diffuseTexture = tex;
  if (def.alpha) {
    mat.useAlphaFromDiffuseTexture = true;
    mat.transparencyMode = Material.MATERIAL_ALPHATEST;
    mat.alphaCutOff = 0.5;
    mat.backFaceCulling = false;
  }
  cache.set(key, mat);
  return mat;
}

export function listSurfaces(): SurfaceId[] {
  return Object.keys(table) as SurfaceId[];
}
