import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Scene } from '@babylonjs/core/scene';
import { activeLevelId, getLevelById, setActiveLevelId, type LevelId } from '../../levels/registry.ts';
import { buildLevelMeshes } from '../level/buildMeshes.ts';
import { registerMission16SectorColliders } from '../level/registerColliders.ts';
import { spriteBillboard, type SpriteAssetKey } from '../textures/sprites.ts';

import type { SectorId } from '../render/sectors.ts';

export interface PropBillboard {
  id: string;
  mesh: Mesh;
  x: number;
  z: number;
  sector: SectorId;
}

function buildSky(scene: Scene): Mesh {
  const sky = MeshBuilder.CreateSphere('skyDome', { diameter: 800, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
  sky.isPickable = false;
  sky.infiniteDistance = true;
  sky.scaling.set(1, 0.35, 1);
  sky.position.y = 45;
  sky.isVisible = false;
  const mat = new StandardMaterial('skyMat', scene);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.emissiveColor.set(0.52, 0.72, 0.95);
  sky.material = mat;
  return sky;
}

export interface WorldRefs {
  skyDome: Mesh;
  tunnelLights: Mesh[];
  doorPanels: Mesh[];
  litMeshes: Mesh[];
  propBillboards: PropBillboard[];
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
  const { litMeshes } = buildLevelMeshes(scene, level);
  const skyDome = buildSky(scene);
  const propBillboards: PropBillboard[] = [];
  const litExtra: Mesh[] = [];

  for (const t of level.map.things) {
    if (t.kind !== 'sprite' || !t.subtype) continue;
    const sector = t.z > -5 && Math.abs(t.x) < 20 ? 'plaza' : 'street';
    propBillboards.push(
      spriteBillboard(
        scene,
        litExtra,
        t.id,
        t.x,
        t.subtype.includes('palm') ? 2.2 : t.subtype === 'bus_shelter' ? 1.1 : 1.4,
        t.z,
        t.subtype as SpriteAssetKey,
        t.subtype === 'bus_shelter' ? 2.2 : 0.75,
        t.subtype === 'palm_tree' ? 2.6 : 1.3,
        sector,
      ),
    );
  }

  return {
    skyDome,
    tunnelLights: [],
    doorPanels: [],
    litMeshes: [...litMeshes, ...litExtra],
    propBillboards,
  };
}