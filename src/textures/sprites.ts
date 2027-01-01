import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math';
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { SectorId } from '../render/sectors.ts';
import type { PropBillboard } from '../world/buildMission16.ts';
import type { SurfaceId } from '../world/materials.ts';
import { surfaceMaterial } from '../world/materials.ts';

const base = import.meta.env.BASE_URL ?? '/sf_doom/';

const SPRITE_FILES: Record<string, string> = {
  zombie: 'assets/sprites/zombie.png',
  trash: 'assets/sprites/trash_can.png',
};

export function spriteTexture(scene: Scene, key: keyof typeof SPRITE_FILES | 'zombie', name: string) {
  const file = SPRITE_FILES[key] ?? SPRITE_FILES.zombie;
  const tex = new Texture(`${base}${file}`, scene, false, true, Texture.NEAREST_SAMPLINGMODE);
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
  surfaceOrSprite: SurfaceId | 'zombie' | 'trash',
  w: number,
  h: number,
  sector: SectorId,
): PropBillboard {
  const mesh = MeshBuilder.CreatePlane(id, { width: w, height: h }, scene);
  mesh.billboardMode = Mesh.BILLBOARDMODE_Y;
  mesh.position.set(x, y + h / 2, z);
  if (surfaceOrSprite === 'zombie' || surfaceOrSprite === 'trash') {
    const mat = new StandardMaterial(`${id}Mat`, scene);
    mat.disableLighting = true;
    mat.specularColor = Color3.Black();
    mat.diffuseColor = Color3.Black();
    mat.emissiveColor = Color3.White();
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    mat.emissiveTexture = spriteTexture(scene, surfaceOrSprite === 'trash' ? 'trash' : 'zombie', id);
    mat.diffuseTexture = mat.emissiveTexture;
    mesh.material = mat;
  } else {
    mesh.material = surfaceMaterial(scene, surfaceOrSprite, sector, id);
  }
  mesh.metadata = { sector };
  lit.push(mesh);
  return { id, mesh, x, z, sector };
}

export function makeZombieFrames(scene: Scene): Texture[] {
  const t = spriteTexture(scene, 'zombie', 'zombie0');
  return [t, t, t];
}