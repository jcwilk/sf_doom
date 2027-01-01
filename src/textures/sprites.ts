import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math';
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { SectorId } from '../render/sectors.ts';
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

export function spriteTexture(scene: Scene, key: SpriteAssetKey, name: string) {
  const file = SPRITE_FILES[key];
  const tex = new Texture(`${base}assets/sf/${file}`, scene, false, true, Texture.NEAREST_SAMPLINGMODE);
  tex.hasAlpha = true;
  tex.name = name;
  return tex;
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
): PropBillboard {
  const mesh = MeshBuilder.CreatePlane(id, { width: w, height: h }, scene);
  mesh.billboardMode = Mesh.BILLBOARDMODE_Y;
  mesh.position.set(x, y, z);
  if (sprite in SPRITE_FILES) {
    const mat = new StandardMaterial(`${id}Mat`, scene);
    mat.disableLighting = true;
    mat.specularColor = Color3.Black();
    mat.diffuseColor = Color3.Black();
    mat.emissiveColor = Color3.White();
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    const tex = spriteTexture(scene, sprite as SpriteAssetKey, id);
    mat.emissiveTexture = tex;
    mat.diffuseTexture = tex;
    mesh.material = mat;
  } else {
    mesh.material = surfaceMaterial(scene, sprite as SurfaceId, sector, id);
  }
  mesh.metadata = { sector };
  lit.push(mesh);
  return { id, mesh, x, z, sector };
}

export function makeZombieFrames(scene: Scene): Texture[] {
  return ['zombie_a', 'zombie_b', 'zombie_c'].map((k, i) =>
    spriteTexture(scene, k as SpriteAssetKey, `zf${i}`),
  );
}