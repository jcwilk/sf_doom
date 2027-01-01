import { Color3 } from '@babylonjs/core/Maths/math';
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
  procedural?: string;
  flat?: boolean;
  tileable?: boolean;
  alpha?: boolean;
  metersPerTile?: number;
  facade?: boolean;
};

const env = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
const base = env?.BASE_URL ?? '/sf_doom/';
const texCache = new Map<string, Texture>();
const matCache = new Map<string, StandardMaterial>();

const DEFAULT_TILE_M = 2;
const FACADE_HEIGHT_M = 4;
const FACADE_WIDTH_M = 8;

function loadTex(
  scene: Scene,
  file: string,
  name: string,
  opts: { tileable?: boolean; alpha?: boolean; facade?: boolean },
): Texture {
  const path = `${base}assets/sf/${file}`;
  const hit = texCache.get(path);
  if (hit) return hit;
  const tex = new Texture(path, scene, false, true, Texture.NEAREST_SAMPLINGMODE);
  tex.name = name;
  if (opts.facade) {
    tex.wrapU = Texture.WRAP_ADDRESSMODE;
    tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  } else if (opts.tileable) {
    tex.wrapU = Texture.WRAP_ADDRESSMODE;
    tex.wrapV = Texture.WRAP_ADDRESSMODE;
  } else {
    tex.wrapU = Texture.CLAMP_ADDRESSMODE;
    tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  }
  tex.uScale = 1;
  tex.vScale = 1;
  tex.hasAlpha = !!opts.alpha;
  texCache.set(path, tex);
  return tex;
}

export function metersPerTile(surface: string): number {
  if (!(surface in table)) return DEFAULT_TILE_M;
  const def = table[surface as SurfaceId] as SurfaceDef;
  return def.metersPerTile ?? (def.tileable ? DEFAULT_TILE_M : FACADE_WIDTH_M);
}

export function isFacadeSurface(surface: string): boolean {
  if (!(surface in table)) return surface.startsWith('facade_');
  const def = table[surface as SurfaceId] as SurfaceDef;
  return !!def.facade || surface.startsWith('facade_');
}

export function facadeVisualHeightM(surface: string): number {
  void surface;
  return FACADE_HEIGHT_M;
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
  opts?: { vertexUv?: boolean; facade?: boolean },
): StandardMaterial {
  const vertexUv = opts?.vertexUv ?? true;
  const facade = opts?.facade ?? isFacadeSurface(surface);
  const key = `${surface}:${sector}:${vertexUv}:${facade}`;
  const cached = matCache.get(key);
  if (cached) return cached;

  const matName = name ?? `surf_${surface}`;
  const mat = new StandardMaterial(matName, scene);
  mat.disableLighting = true;
  mat.specularColor = Color3.Black();
  mat.diffuseColor = Color3.Black();
  mat.metadata = { sector, surface };

  if (!(surface in table)) {
    warnTextureMissing(surface);
    mat.emissiveColor = new Color3(0.45, 0.45, 0.48);
    matCache.set(key, mat);
    return mat;
  }

  const def = table[surface as SurfaceId] as SurfaceDef;
  const [r, g, b] = def.tint;
  mat.emissiveColor = new Color3(r, g, b);
  mat.metadata = { sector, surface, baseTint: def.tint };

  if (def.flat) {
    matCache.set(key, mat);
    return mat;
  }

  const tex = loadTex(scene, def.file, matName, {
    tileable: def.tileable && !facade,
    alpha: def.alpha,
    facade,
  });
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