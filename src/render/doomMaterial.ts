import { Color3 } from '@babylonjs/core/Maths/math';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { SectorId } from './sectors.ts';

export interface DoomLitMeshMeta {
  sector: SectorId;
}

export function makeDoomMaterial(
  scene: Scene,
  name: string,
  texture: Texture,
  sector: SectorId,
): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseTexture = texture;
  mat.emissiveTexture = texture;
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.ambientColor = Color3.Black();
  mat.disableLighting = true;
  mat.emissiveColor = new Color3(1, 1, 1);
  mat.metadata = { sector } satisfies DoomLitMeshMeta;
  return mat;
}

export function applyDoomBrightness(
  mat: StandardMaterial,
  level: number,
) {
  const b = Math.max(0.18, Math.min(1.05, level));
  const base = mat.metadata?.baseTint as [number, number, number] | undefined;
  if (base) {
    mat.emissiveColor.set(base[0] * b, base[1] * b * 0.99, base[2] * b * 0.97);
    return;
  }
  mat.emissiveColor.set(b, b * 0.99, b * 0.97);
}