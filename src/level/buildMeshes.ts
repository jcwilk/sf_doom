import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Scene } from '@babylonjs/core/scene';
import earcut from 'earcut';
import type { BuiltLevel, DerivedLine } from './types.ts';
import { LEVEL_LAYERS } from './layers.ts';
import {
  facadeVisualHeightM,
  isFacadeSurface,
  metersPerTile,
  surfaceMaterial,
} from '../world/materials.ts';
import type { SectorId } from '../render/sectors.ts';
import type { SectorWallOverride } from './types.ts';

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

function sectorCentroid(level: BuiltLevel, si: number) {
  const s = level.map.sectors[si]!;
  let x = 0;
  let z = 0;
  for (const vi of s.vertexIndices) {
    x += level.map.vertices[vi]!.x;
    z += level.map.vertices[vi]!.z;
  }
  const n = s.vertexIndices.length;
  return { x: x / n, z: z / n };
}

function appendQuad(
  positions: number[],
  indices: number[],
  uvs: number[],
  nx: number,
  nz: number,
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number],
  uv: [[number, number], [number, number], [number, number], [number, number]],
) {
  const base = positions.length / 3;
  const pts = [a, b, c, d];
  for (let i = 0; i < 4; i++) {
    positions.push(pts[i]![0], pts[i]![1], pts[i]![2]);
    uvs.push(uv[i]![0], uv[i]![1]);
  }
  const cx = (a[0] + b[0] + c[0] + d[0]) / 4;
  const cz = (a[2] + b[2] + c[2] + d[2]) / 4;
  const towards = nx * cx + nz * cz;
  if (towards > 0) {
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  } else {
    indices.push(base, base + 3, base + 2, base, base + 2, base + 1);
  }
}

function wallUvSpan(
  tex: string,
  len: number,
  y0: number,
  y1: number,
  uOff: number,
  vOff: number,
): { u: [number, number, number, number]; v: [number, number, number, number] } {
  const facade = isFacadeSurface(tex);
  const mptU = facade ? 8 : metersPerTile(tex);
  const mptV = facade ? facadeVisualHeightM(tex) : metersPerTile(tex);
  const uEnd = len / mptU + uOff;
  const vEnd = facade ? 1 + vOff : (y1 - y0) / mptV + vOff;
  const v0 = vOff;
  return {
    u: [uOff, uEnd, uEnd, uOff],
    v: [v0, v0, vEnd, vEnd],
  };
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
  frontSi: number,
  level: BuiltLevel,
  uOff = 0,
  vOff = 0,
) {
  if (y1 - y0 < 0.04) return;
  const c = sectorCentroid(level, frontSi);
  const mx = (x1 + x2) / 2;
  const mz = (z1 + z2) / 2;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz) || 1;
  let nx = -dz / len;
  let nz = dx / len;
  if (nx * (c.x - mx) + nz * (c.z - mz) < 0) {
    nx = -nx;
    nz = -nz;
  }
  const span = wallUvSpan(tex, len, y0, y1, uOff, vOff);
  const uv = span.u.map((u, i) => [u, span.v[i]!] as [number, number]);

  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  appendQuad(
    positions,
    indices,
    uvs,
    nx,
    nz,
    [x1, y0, z1],
    [x2, y0, z2],
    [x2, y1, z2],
    [x1, y1, z1],
    uv as [[number, number], [number, number], [number, number], [number, number]],
  );
  const mesh = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.uvs = uvs;
  vd.applyToMesh(mesh);
  mesh.createNormals(true);
  const facade = isFacadeSurface(tex);
  mesh.material = surfaceMaterial(scene, tex, sector, name, { vertexUv: true, facade });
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
  const tex = surface === 'floor' ? s.floorTex : s.ceilTex;
  const mpt = metersPerTile(tex);
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const vi of s.vertexIndices) {
    const v = level.map.vertices[vi]!;
    positions.push(v.x, y, v.z);
    uvs.push(v.x / mpt, v.z / mpt);
  }
  const mesh = new Mesh(`${s.id}_${surface}`, scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = tris;
  vd.uvs = uvs;
  vd.applyToMesh(mesh);
  mesh.createNormals(true);
  const sid = tagSector(mesh, s.tag);
  mesh.material = surfaceMaterial(scene, tex, sid, mesh.name, { vertexUv: true });
  lit.push(mesh);
}

function wallOverride(sector: BuiltLevel['map']['sectors'][0], edge: number): SectorWallOverride | undefined {
  return sector.walls?.find((w) => w.edge === edge);
}

function wallsForLine(scene: Scene, lit: Mesh[], level: BuiltLevel, l: DerivedLine, edgeOnFront: number) {
  const fSec = level.map.sectors[l.front.sectorIndex]!;
  const fFloor = fSec.floor;
  const fCeil = fSec.sky ? fFloor + 12 : fSec.ceil;
  let bFloor = fFloor;
  let bCeil = fCeil;
  if (l.back) {
    const bSec = level.map.sectors[l.back.sectorIndex]!;
    bFloor = bSec.floor;
    bCeil = bSec.sky ? bFloor + 12 : bSec.ceil;
  }
  const sid = sectorIdFromTag(fSec.tag);
  const ov = wallOverride(fSec, edgeOnFront);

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
      l.front.sectorIndex,
      level,
      l.front.uOff,
      l.front.vOff,
    );
    return;
  }

  const useLower =
    ov?.lowerTop !== undefined
      ? { y0: fFloor, y1: ov.lowerTop, tex: l.front.lowerTex }
      : fFloor > bFloor + 0.04
        ? { y0: bFloor, y1: fFloor, tex: l.front.lowerTex }
        : null;

  let useUpper: { y0: number; y1: number; tex: string } | null = null;
  if (ov?.upperBase !== undefined) {
    useUpper = { y0: ov.upperBase, y1: fCeil, tex: l.front.upperTex };
  } else if (l.back && fCeil < bCeil - 0.04 && !level.map.sectors[l.back.sectorIndex]!.sky) {
    useUpper = { y0: fCeil, y1: bCeil, tex: l.front.upperTex };
  }

  if (useLower) {
    addWallSegment(
      scene,
      lit,
      `wl_${fSec.id}`,
      l.x1,
      l.z1,
      l.x2,
      l.z2,
      useLower.y0,
      useLower.y1,
      useLower.tex,
      sid,
      l.front.sectorIndex,
      level,
      l.front.uOff,
      l.front.vOff,
    );
  }
  if (useUpper) {
    addWallSegment(
      scene,
      lit,
      `wu_${fSec.id}`,
      l.x1,
      l.z1,
      l.x2,
      l.z2,
      useUpper.y0,
      useUpper.y1,
      useUpper.tex,
      sid,
      l.front.sectorIndex,
      level,
      l.front.uOff,
      l.front.vOff,
    );
  }

  if (!l.blocking && !useLower && !useUpper) {
    if (Math.abs(fFloor - bFloor) < 0.08 && Math.abs(fCeil - bCeil) < 0.08) return;
  }

  if (l.blocking && Math.abs(fFloor - bFloor) < 0.08) {
    const y0 = Math.max(fFloor, bFloor);
    const y1 = Math.min(fCeil, bCeil);
    const gapMid = ov?.lowerTop !== undefined && ov.upperBase !== undefined;
    if (gapMid && ov.lowerTop !== undefined && ov.upperBase !== undefined) {
      const midTop = ov.lowerTop;
      const midBot = ov.upperBase;
      if (midTop < midBot - 0.04) {
        addWallSegment(
          scene,
          lit,
          `wm_${fSec.id}`,
          l.x1,
          l.z1,
          l.x2,
          l.z2,
          midTop,
          midBot,
          l.front.middleTex,
          sid,
          l.front.sectorIndex,
          level,
        );
      }
    } else {
      addWallSegment(
        scene,
        lit,
        `wm_${fSec.id}`,
        l.x1,
        l.z1,
        l.x2,
        l.z2,
        y0,
        y1,
        l.front.middleTex,
        sid,
        l.front.sectorIndex,
        level,
      );
    }
  }
}

function edgeIndexForLine(level: BuiltLevel, l: DerivedLine): number {
  const s = level.map.sectors[l.front.sectorIndex]!;
  const verts = s.vertexIndices;
  for (let e = 0; e < verts.length; e++) {
    const v1 = verts[e]!;
    const v2 = verts[(e + 1) % verts.length]!;
    if (
      (v1 === l.v1 && v2 === l.v2) ||
      (v1 === l.v2 && v2 === l.v1)
    ) {
      return e;
    }
  }
  return 0;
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
  for (const layer of LEVEL_LAYERS) {
    for (const l of level.linesByLayer[layer]) {
      wallsForLine(scene, litMeshes, level, l, edgeIndexForLine(level, l));
    }
  }
  return { litMeshes };
}