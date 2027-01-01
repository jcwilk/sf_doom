import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Material } from '@babylonjs/core/Materials/material';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math';
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { SectorId } from '../render/sectors.ts';
import type { LevelLayer } from '../level/layers.ts';
import type { PropBillboard } from '../world/buildFromSectorLevel.ts';
import { surfaceMaterial, type SurfaceId } from '../world/materials.ts';

const base = import.meta.env.BASE_URL ?? '/sf_doom/';

export type SpriteAssetKey =
  | 'zombie_a'
  | 'zombie_b'
  | 'zombie_c'
  | 'pedestrian_a'
  | 'pedestrian_b'
  | 'pedestrian_c'
  | 'palm_tree'
  | 'street_tree'
  | 'bus_shelter'
  | 'trash_can'
  | 'newspaper_box'
  | 'streetlight_blue'
  | 'clipper_card';

const SPRITE_FILES: Record<SpriteAssetKey, string> = {
  zombie_a: 'zombie_a.png',
  zombie_b: 'zombie_b.png',
  zombie_c: 'zombie_c.png',
  pedestrian_a: 'pedestrian_a.png',
  pedestrian_b: 'pedestrian_b.png',
  pedestrian_c: 'pedestrian_c.png',
  palm_tree: 'palm_tree.png',
  street_tree: 'street_tree.png',
  bus_shelter: 'bus_shelter.png',
  trash_can: 'trash_can.png',
  newspaper_box: 'newspaper_box.png',
  streetlight_blue: 'streetlight_blue.png',
  clipper_card: 'clipper_card.png',
};

/** Default physical dimensions (width, height in meters) matching each sprite's pixel aspect ratio. */
export const SPRITE_SIZES: Record<SpriteAssetKey, [number, number]> = {
  zombie_a: [0.85, 1.75],
  zombie_b: [0.85, 1.75],
  zombie_c: [0.85, 1.75],
  pedestrian_a: [0.8, 1.75],
  pedestrian_b: [0.8, 1.75],
  pedestrian_c: [0.8, 1.75],
  palm_tree: [4.2, 6.4],
  street_tree: [2.4, 4.6],
  bus_shelter: [3.8, 2.7],
  trash_can: [0.75, 1.0],
  newspaper_box: [0.65, 1.0],
  streetlight_blue: [1.5, 5.0],
  clipper_card: [0.5, 0.34],
};

const spriteTexCache = new WeakMap<Scene, Map<SpriteAssetKey, Texture>>();

export function spriteTexture(scene: Scene, key: SpriteAssetKey, name: string) {
  let cache = spriteTexCache.get(scene);
  if (!cache) {
    cache = new Map();
    spriteTexCache.set(scene, cache);
  }
  const hit = cache.get(key);
  if (hit) return hit;

  const file = SPRITE_FILES[key];
  const tex = new Texture(`${base}assets/sf/${file}`, scene, true, true, Texture.NEAREST_SAMPLINGMODE);
  tex.hasAlpha = true;
  tex.wrapU = Texture.CLAMP_ADDRESSMODE;
  tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  tex.name = name;
  cache.set(key, tex);
  return tex;
}

export function makeSpriteMaterial(scene: Scene, name: string, tex: Texture): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.disableLighting = true;
  mat.specularColor = Color3.Black();
  mat.diffuseColor = Color3.Black();
  mat.ambientColor = Color3.Black();
  mat.emissiveColor = Color3.White();
  // Attach texture ONLY to diffuseTexture (never emissiveTexture) so emissiveColor multiplies cleanly
  // and alphaCutOff discards transparent sprite background pixels.
  mat.diffuseTexture = tex;
  mat.useAlphaFromDiffuseTexture = true;
  mat.transparencyMode = Material.MATERIAL_ALPHATEST;
  mat.alphaCutOff = 0.5;
  mat.backFaceCulling = false;
  return mat;
}

export function spriteBillboard(
  scene: Scene,
  lit: Mesh[],
  id: string,
  x: number,
  y: number,
  z: number,
  sprite: SpriteAssetKey | SurfaceId,
  w: number,
  h: number,
  sector: SectorId,
  layer: LevelLayer = 'street',
): PropBillboard {
  const mesh = MeshBuilder.CreatePlane(id, { width: w, height: h }, scene);
  mesh.billboardMode = Mesh.BILLBOARDMODE_Y;
  mesh.position.set(x, y, z);
  if (sprite in SPRITE_FILES) {
    const tex = spriteTexture(scene, sprite as SpriteAssetKey, id);
    mesh.material = makeSpriteMaterial(scene, `${id}Mat`, tex);
  } else {
    mesh.material = surfaceMaterial(scene, sprite as SurfaceId, sector, id, { doubleSided: true });
  }
  mesh.metadata = { sector, layer, centerX: x, centerY: y, centerZ: z };
  lit.push(mesh);
  return { id, mesh, x, z, sector, layer };
}

export function makeZombieFrames(scene: Scene): Texture[] {
  return ['zombie_a', 'zombie_b', 'zombie_c'].map((k, i) =>
    spriteTexture(scene, k as SpriteAssetKey, `zf${i}`),
  );
}
