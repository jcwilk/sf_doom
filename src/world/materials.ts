import { Color3 } from '@babylonjs/core/Maths/math';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { SectorId } from '../render/sectors.ts';
import table from '../../assets/materials.json';
import { makePixelTexture } from '../textures/procedural.ts';

export type SurfaceId = keyof typeof table;

type SurfaceDef = {
  file: string;
  tint: [number, number, number];
  procedural?: string;
  /** Solid plaster/paint — no Freedoom grain (swap art via `file` later). */
  flat?: boolean;
};

const base = import.meta.env.BASE_URL ?? '/sf_doom/';
const texCache = new Map<string, Texture>();
const matCache = new Map<string, StandardMaterial>();

function loadTex(scene: Scene, file: string, name: string): Texture {
  const path = `${base}assets/${file}`;
  const hit = texCache.get(path);
  if (hit) return hit;
  const tex = new Texture(path, scene, false, true, Texture.NEAREST_SAMPLINGMODE);
  tex.name = name;
  texCache.set(path, tex);
  return tex;
}

export function surfaceMaterial(
  scene: Scene,
  surface: SurfaceId,
  sector: SectorId,
  name?: string,
): StandardMaterial {
  const key = `${surface}:${sector}`;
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

  if (def.flat) {
    mat.metadata = { sector, surface, baseTint: def.tint };
    matCache.set(key, mat);
    return mat;
  }

  let tex: Texture;
  if (def.procedural === 'mural') {
    tex = makePixelTexture(scene, `${matName}Tex`, 'mural');
  } else {
    tex = loadTex(scene, def.file, matName);
  }
  mat.emissiveTexture = tex;
  mat.diffuseTexture = tex;
  mat.metadata = { sector, surface, baseTint: def.tint };
  matCache.set(key, mat);
  return mat;
}

export function listSurfaces(): SurfaceId[] {
  return Object.keys(table) as SurfaceId[];
}