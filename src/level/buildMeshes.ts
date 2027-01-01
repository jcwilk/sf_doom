import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Scene } from '@babylonjs/core/scene';
import earcut from 'earcut';
import type { BuiltLevel, DerivedLine } from './types.ts';
import { surfaceMaterial } from '../world/materials.ts';
import type { SectorId } from '../render/sectors.ts';

const TEX_SCALE = 0.35;

function sectorIdFromTag(tag: string): SectorId {
  if (tag === 'plaza') return 'plaza';
  if (tag === 'stairs') return 'stairs';
  if (tag === 'concourse') return 'concourse';
  if (tag === 'platform') return 'platform';
  if (tag === 'train') return 'train';
  if (tag === 'tunnel') return 'tunnel';
  return 'street';
}

function tagSector(mesh: Mesh, tag: string) {
  const sector = sectorIdFromTag(tag);
  mesh.metadata = { ...(mesh.metadata ?? {}), sector };
  return sector;
}

function triangulateXZ(map: BuiltLevel, vertexIndices: number[]): number[] {
  const flat: number[] = [];
  for (const vi of vertexIndices) {
    const v = map.map.vertices[vi]!;
    flat.push(v.x, v.z);
  }
  return earcut(flat);
}

function pushQuad(
  positions: number[],
  indices: number[],
  uvs: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number],
  uvLen: number,
) {
  const base = positions.length / 3;
  for (const p of [a, b, c, d]) {
    positions.push(p[0], p[1], p[2]);
    uvs.push(p[0] * TEX_SCALE, p[2] * TEX_SCALE);
  }
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  void uvLen;
}

function addWallSegment(
  scene: Scene,
  lit: Mesh[],
  name: string,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  y0: number,
  y1: number,
  tex: string,
  sector: SectorId,
) {
  if (y1 - y0 < 0.05) return;
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const len = Math.hypot(x2 - x1, z2 - z1);
  pushQuad(
    positions,
    indices,
    uvs,
    [x1, y0, z1],
    [x2, y0, z2],
    [x2, y1, z2],
    [x1, y1, z1],
    len,
  );
  const mesh = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.uvs = uvs;
  vd.applyToMesh(mesh);
  mesh.createNormals(true);
  mesh.material = surfaceMaterial(scene, tex as never, sector, name, { u: len * TEX_SCALE, v: (y1 - y0) * TEX_SCALE });
  (mesh.material as StandardMaterial).backFaceCulling = false;
  tagSector(mesh, sector);
  lit.push(mesh);
}

function buildPolygonFloor(
  scene: Scene,
  lit: Mesh[],
  level: BuiltLevel,
  si: number,
  y: number,
  surface: 'floor' | 'ceil',
) {
  const s = level.map.sectors[si]!;
  const tris = triangulateXZ(level, s.vertexIndices);
  if (!tris.length) return;
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const vi of s.vertexIndices) {
    const v = level.map.vertices[vi]!;
    positions.push(v.x, y, v.z);
    uvs.push(v.x * TEX_SCALE, v.z * TEX_SCALE);
  }
  const mesh = new Mesh(`${s.id}_${surface}`, scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = tris;
  vd.uvs = uvs;
  vd.applyToMesh(mesh);
  mesh.createNormals(true);
  const tex = surface === 'floor' ? s.floorTex : s.ceilTex;
  const sid = tagSector(mesh, s.tag);
  mesh.material = surfaceMaterial(scene, tex, sid, mesh.name, { u: 4, v: 4 });
  lit.push(mesh);
}

function wallsForLine(scene: Scene, lit: Mesh[], level: BuiltLevel, l: DerivedLine) {
  const fSec = level.map.sectors[l.front.sectorIndex]!;
  const fFloor = fSec.floor;
  const fCeil = fSec.sky ? fFloor + 14 : fSec.ceil;
  let bFloor = fFloor;
  let bCeil = fCeil;
  if (l.back) {
    const bSec = level.map.sectors[l.back.sectorIndex]!;
    bFloor = bSec.floor;
    bCeil = bSec.sky ? bFloor + 14 : bSec.ceil;
  }
  const sid = sectorIdFromTag(fSec.tag);
  if (!l.back) {
    addWallSegment(
      scene,
      lit,
      `w_${fSec.id}_${l.v1}`,
      l.x1,
      l.z1,
      l.x2,
      l.z2,
      fFloor,
      fCeil,
      l.front.middleTex,
      sid,
    );
    return;
  }
  if (!l.blocking && Math.abs(fFloor - bFloor) < 0.08 && Math.abs(fCeil - bCeil) < 0.08) return;
  if (fFloor > bFloor + 0.05) {
    addWallSegment(scene, lit, `wl_${fSec.id}`, l.x1, l.z1, l.x2, l.z2, bFloor, fFloor, l.front.lowerTex, sid);
  }
  if (fCeil < bCeil - 0.05) {
    addWallSegment(scene, lit, `wu_${fSec.id}`, l.x1, l.z1, l.x2, l.z2, fCeil, bCeil, l.front.upperTex, sid);
  }
  if (l.blocking && Math.abs(fFloor - bFloor) < 0.08) {
    const y0 = Math.max(fFloor, bFloor);
    const y1 = Math.min(fCeil, bCeil);
    addWallSegment(scene, lit, `wm_${fSec.id}`, l.x1, l.z1, l.x2, l.z2, y0, y1, l.front.middleTex, sid);
  }
}

export interface LevelMeshes {
  litMeshes: Mesh[];
}

export function buildLevelMeshes(scene: Scene, level: BuiltLevel): LevelMeshes {
  const litMeshes: Mesh[] = [];
  for (let si = 0; si < level.map.sectors.length; si++) {
    const s = level.map.sectors[si]!;
    if (s.tag === 'void') continue;
    buildPolygonFloor(scene, litMeshes, level, si, s.floor, 'floor');
    if (!s.sky && s.ceil > s.floor + 0.2) {
      buildPolygonFloor(scene, litMeshes, level, si, s.ceil, 'ceil');
    }
  }
  for (const l of level.lines) {
    wallsForLine(scene, litMeshes, level, l);
  }
  return { litMeshes };
}