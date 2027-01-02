import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';
import earcut from 'earcut';
import type { BuiltLevel, DerivedLine, DerivedSide, LevelSectorDef } from './types.ts';
import { LEVEL_LAYERS, type LevelLayer } from './layers.ts';
import { sectorCeilY } from './query.ts';
import {
  isAlphaSurface,
  surfaceMaterial,
  surfaceWorldHeight,
  surfaceWorldWidth,
} from '../world/materials.ts';
import type { SectorId } from '../render/sectors.ts';

function sectorIdFromTag(tag: string): SectorId {
  if (tag === 'plaza') return 'plaza';
  if (tag === 'stairs') return 'stairs';
  if (tag === 'concourse') return 'concourse';
  if (tag === 'platform') return 'platform';
  if (tag === 'train') return 'train';
  if (tag === 'tunnel') return 'tunnel';
  return 'street';
}

export interface LevelMeshMeta {
  sector: SectorId;
  layer: LevelLayer;
  sectorLight: number;
  centerX: number;
  centerY: number;
  centerZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function attachMeta(
  mesh: Mesh,
  sec: LevelSectorDef,
  cx: number,
  cy: number,
  cz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): SectorId {
  const sector = sectorIdFromTag(sec.tag);
  mesh.metadata = {
    sector,
    layer: sec.layer,
    sectorLight: sec.light,
    centerX: cx,
    centerY: cy,
    centerZ: cz,
    minX,
    maxX,
    minZ,
    maxZ,
  } satisfies LevelMeshMeta;
  return sector;
}

function triangulateXZ(level: BuiltLevel, vertexIndices: number[]): number[] {
  const flat: number[] = [];
  for (const vi of vertexIndices) {
    const v = level.map.vertices[vi]!;
    flat.push(v.x, v.z);
  }
  return earcut(flat);
}

type PegMode = 'lower' | 'upper' | 'middle' | 'fit';

function computeWallUVs(
  tex: string,
  uStart: number,
  segLen: number,
  y0L: number,
  y0R: number,
  y1L: number,
  y1R: number,
  peg: PegMode,
  uOff: number,
  vOff: number,
): { u0: number; u1: number; v0L: number; v0R: number; v1L: number; v1R: number } {
  if (peg === 'fit') {
    return { u0: uOff, u1: 1 + uOff, v0L: vOff, v0R: vOff, v1L: 1 + vOff, v1R: 1 + vOff };
  }
  const wM = surfaceWorldWidth(tex);
  const hM = surfaceWorldHeight(tex);
  const u0 = uStart / wM + uOff;
  const u1 = (uStart + segLen) / wM + uOff;
  if (peg === 'upper') {
    // Doom upper-wall pegging: anchor top of texture (v=1) at ceiling, extending downward.
    const yRef = Math.max(y1L, y1R);
    return {
      u0,
      u1,
      v0L: 1 - (yRef - y0L) / hM + vOff,
      v0R: 1 - (yRef - y0R) / hM + vOff,
      v1L: 1 - (yRef - y1L) / hM + vOff,
      v1R: 1 - (yRef - y1R) / hM + vOff,
    };
  }
  // Lower and middle walls: anchor bottom of texture (v=0) at floor, extending upward.
  const yRef = Math.min(y0L, y0R);
  return {
    u0,
    u1,
    v0L: (y0L - yRef) / hM + vOff,
    v0R: (y0R - yRef) / hM + vOff,
    v1L: (y1L - yRef) / hM + vOff,
    v1R: (y1R - yRef) / hM + vOff,
  };
}

/**
 * Emit one vertical wall quad facing INTO `side.sectorIndex`.
 * For a CCW sector polygon, edge `(side.x1, side.z1) -> (side.x2, side.z2)` has:
 * - inward normal `(-dz, 0, dx) / len`
 * - viewer-left endpoint `pL = (side.x2, side.z2)`, viewer-right endpoint `pR = (side.x1, side.z1)`
 * - Babylon left-handed front-face winding `(BL, BR, TR, BL, TR, TL)` = `(0, 1, 2, 0, 2, 3)`.
 */
function addWallQuad(
  scene: Scene,
  lit: Mesh[],
  name: string,
  side: DerivedSide,
  sec: LevelSectorDef,
  y0L: number,
  y0R: number,
  y1L: number,
  y1R: number,
  tex: string,
  peg: PegMode,
  doubleSided = false,
  surfaceOffset = 0,
) {
  const topL = Math.max(y0L, y1L);
  const topR = Math.max(y0R, y1R);
  if (Math.max(topL - y0L, topR - y0R) < 0.02) return;
  const dx = side.x2 - side.x1;
  const dz = side.z2 - side.z1;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return;

  const nx = -dz / len;
  const nz = dx / len;

  // Viewer-left is (x2, z2), viewer-right is (x1, z1) when looking from inside CCW sector.
  let lx = side.x2;
  let lz = side.z2;
  let rx = side.x1;
  let rz = side.z1;
  if (surfaceOffset > 0) {
    lx += nx * surfaceOffset;
    lz += nz * surfaceOffset;
    rx += nx * surfaceOffset;
    rz += nz * surfaceOffset;
  }

  const { u0, u1, v0L, v0R, v1L, v1R } = computeWallUVs(
    tex,
    side.uStart,
    len,
    y0L,
    y0R,
    topL,
    topR,
    peg,
    side.uOff,
    side.vOff,
  );

  const positions = [
    lx, y0L, lz, // 0: BL
    rx, y0R, rz, // 1: BR
    rx, topR, rz, // 2: TR
    lx, topL, lz, // 3: TL
  ];
  const normals = [
    nx, 0, nz,
    nx, 0, nz,
    nx, 0, nz,
    nx, 0, nz,
  ];
  const uvs = [
    u0, v0L,
    u1, v0R,
    u1, v1R,
    u0, v1L,
  ];
  const indices = [0, 1, 2, 0, 2, 3];

  const mesh = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.normals = normals;
  vd.uvs = uvs;
  vd.indices = indices;
  vd.applyToMesh(mesh);

  const cx = (lx + rx) * 0.5;
  const cy = (y0L + y0R + topL + topR) * 0.25;
  const cz = (lz + rz) * 0.5;
  const sector = attachMeta(
    mesh,
    sec,
    cx,
    cy,
    cz,
    Math.min(lx, rx),
    Math.max(lx, rx),
    Math.min(lz, rz),
    Math.max(lz, rz),
  );
  const need2S = doubleSided || isAlphaSurface(tex);
  mesh.material = surfaceMaterial(scene, tex, sector, `${name}_mat`, {
    doubleSided: need2S,
    lightGroup: sec.id,
  });
  lit.push(mesh);
}

function buildHorizontalSurface(
  scene: Scene,
  lit: Mesh[],
  level: BuiltLevel,
  si: number,
  y: number,
  surface: 'floor' | 'ceil' | 'deck',
) {
  const s = level.map.sectors[si]!;
  const tris = triangulateXZ(level, s.vertexIndices);
  if (!tris.length) return;

  const tex =
    surface === 'floor' ? s.floorTex : surface === 'deck' ? (s.deckTex ?? 'plaza_paver') : s.ceilTex;
  const wM = surfaceWorldWidth(tex);
  const hM = surfaceWorldHeight(tex);
  const rot = surface === 'floor' ? (s.floorRot ?? 0) : 0;
  const cosR = rot ? Math.cos(rot) : 1;
  const sinR = rot ? Math.sin(rot) : 0;

  let nx = 0;
  let ny = surface === 'ceil' ? -1 : 1;
  let nz = 0;
  let scaleX = 1;
  let scaleZ = 1;
  if (surface === 'ceil' && s.ceilSlope) {
    const span = s.ceilSlope.c1 - s.ceilSlope.c0;
    const slope = Math.abs(span) > 1e-6 ? (s.ceilSlope.y1 - s.ceilSlope.y0) / span : 0;
    const hyp = Math.hypot(1, slope);
    const inv = 1 / hyp;
    if (s.ceilSlope.axis === 'x') {
      nx = slope * inv;
      ny = -inv;
      scaleX = hyp;
    } else {
      nz = slope * inv;
      ny = -inv;
      scaleZ = hyp;
    }
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const vi of s.vertexIndices) {
    const v = level.map.vertices[vi]!;
    const vy = surface === 'ceil' ? sectorCeilY(s, v.x, v.z) : y;
    positions.push(v.x, vy, v.z);
    normals.push(nx, ny, nz);
    const rx = v.x * cosR - v.z * sinR;
    const rz = v.x * sinR + v.z * cosR;
    uvs.push((rx * scaleX) / wM, (rz * scaleZ) / hM);
    sumX += v.x;
    sumY += vy;
    sumZ += v.z;
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
  }

  // earcut outputs cross2D > 0 (normal +Y = floor/deck). Reverse each triangle for ceilings (normal -Y).
  const indices =
    surface !== 'ceil'
      ? tris
      : tris.reduce<number[]>((acc, _, i) => {
          if (i % 3 === 0) acc.push(tris[i]!, tris[i + 2]!, tris[i + 1]!);
          return acc;
        }, []);

  const stairFloorUnderDeck =
    surface === 'floor' && s.deckY !== undefined && s.floor < s.deckY - 0.25;
  const mesh = new Mesh(`${s.id}_${surface}`, scene);
  if (stairFloorUnderDeck) {
    mesh.sideOrientation = Mesh.DOUBLESIDE;
  }
  const vd = new VertexData();
  vd.positions = positions;
  vd.normals = normals;
  vd.indices = indices;
  vd.uvs = uvs;
  vd.applyToMesh(mesh);

  const n = s.vertexIndices.length || 1;
  const metaSec = surface === 'deck' ? { ...s, tag: 'plaza' as const, light: 1 } : s;
  const sector = attachMeta(mesh, metaSec, sumX / n, sumY / n, sumZ / n, minX, maxX, minZ, maxZ);
  mesh.material = surfaceMaterial(scene, tex, sector, `${s.id}_${surface}_mat`, {
    doubleSided: stairFloorUnderDeck,
    lightGroup: surface === 'deck' ? `${s.id}_deck` : s.id,
  });
  lit.push(mesh);
}

function wallsOnSide(
  scene: Scene,
  lit: Mesh[],
  level: BuiltLevel,
  _l: DerivedLine,
  side: DerivedSide,
  other: DerivedSide | null,
  suffix: string,
  lineIdx: number,
) {
  const fSec = level.map.sectors[side.sectorIndex]!;
  const ov = side.override;
  const tag = `${fSec.id}_${lineIdx}_${suffix}`;

  // Viewer-left is (x2, z2), viewer-right is (x1, z1).
  const lx = side.x2;
  const lz = side.z2;
  const rx = side.x1;
  const rz = side.z1;
  const fCeilL = sectorCeilY(fSec, lx, lz);
  const fCeilR = sectorCeilY(fSec, rx, rz);

  if (!other) {
    if (ov?.openSky) return;
    addWallQuad(
      scene,
      lit,
      `w_${tag}`,
      side,
      fSec,
      fSec.floor,
      fSec.floor,
      fCeilL,
      fCeilR,
      side.middleTex,
      ov?.fit ? 'fit' : 'middle',
      false,
    );
    return;
  }

  const bSec = level.map.sectors[other.sectorIndex]!;
  const bOv = other.override;
  const bCeilL = sectorCeilY(bSec, lx, lz);
  const bCeilR = sectorCeilY(bSec, rx, rz);

  const floorsMatch = Math.abs(fSec.floor - bSec.floor) < 0.04;

  // Same-height partition (fare gates, room dividers) — only when `solidWall: true` is set explicitly.
  if (ov?.solidWall && !ov?.openSky && floorsMatch) {
    const tex =
      ov.wallTex ?? ov.middleTex ?? ov.lowerTex ?? ov.upperTex ?? side.middleTex;
    addWallQuad(
      scene,
      lit,
      `ws_${tag}`,
      side,
      fSec,
      fSec.floor,
      fSec.floor,
      fCeilL,
      fCeilR,
      tex,
      ov.fit ? 'fit' : 'middle',
      ov.solidDoubleSided ?? true,
    );
  }

  // Lower wall facing INTO fSec:
  // Either explicit window sill (`lowerTop`) or a step/building rising on the neighbor side (`bSec.floor > fSec.floor`).
  // An explicit `openSky: true` on a 2-sided edge marks an open layer-portal seam (suppresses step closure wall).
  if (ov?.lowerTop !== undefined && ov.lowerTop > fSec.floor + 0.02) {
    addWallQuad(
      scene,
      lit,
      `wl_${tag}`,
      side,
      fSec,
      fSec.floor,
      fSec.floor,
      Math.min(ov.lowerTop, fCeilL),
      Math.min(ov.lowerTop, fCeilR),
      side.lowerTex,
      ov.fit ? 'fit' : 'lower',
      false,
    );
  } else if (!ov?.openSky && bSec.floor > fSec.floor + 0.02) {
    const useFit = ov?.fit || bOv?.fit;
    addWallQuad(
      scene,
      lit,
      `wl_${tag}`,
      side,
      fSec,
      fSec.floor,
      fSec.floor,
      Math.min(bSec.floor, fCeilL),
      Math.min(bSec.floor, fCeilR),
      side.lowerTex,
      useFit ? 'fit' : 'lower',
      false,
    );
  }

  // Upper wall facing INTO fSec:
  // Classic Doom sky hack: never draw upper walls between two sky sectors.
  if (ov?.upperBase !== undefined && Math.max(fCeilL, fCeilR) - ov.upperBase > 0.02) {
    addWallQuad(
      scene,
      lit,
      `wu_${tag}`,
      side,
      fSec,
      Math.max(ov.upperBase, fSec.floor),
      Math.max(ov.upperBase, fSec.floor),
      fCeilL,
      fCeilR,
      side.upperTex,
      ov.fit ? 'fit' : 'upper',
      false,
    );
  } else if (
    !ov?.openSky &&
    Math.max(fCeilL - bCeilL, fCeilR - bCeilR) > 0.02 &&
    !(fSec.sky && bSec.sky) &&
    !(fSec.sky && !bSec.sky && Math.max(bCeilL, bCeilR) <= fSec.floor + 0.05)
  ) {
    const useFit = ov?.fit || bOv?.fit;
    const botL = Math.min(fCeilL, Math.max(bCeilL, fSec.floor));
    const botR = Math.min(fCeilR, Math.max(bCeilR, fSec.floor));
    addWallQuad(
      scene,
      lit,
      `wu_${tag}`,
      side,
      fSec,
      botL,
      botR,
      fCeilL,
      fCeilR,
      side.upperTex,
      useFit ? 'fit' : 'upper',
      false,
    );
  }

  // Explicit 2-sided portal mid-texture (railing, hanging sign, fare gate).
  if (ov?.portalTex) {
    const openBot = Math.max(fSec.floor, bSec.floor, ov.lowerTop ?? -Infinity);
    const openTop = Math.min(fCeilL, fCeilR, bCeilL, bCeilR, ov.upperBase ?? Infinity);
    const y0 = ov.midY0 ?? openBot;
    const y1 = ov.midY1 ?? openTop;
    const usePortalFit = ov.portalFit ?? Boolean(ov.fit && !ov.upperTex);
    if (y1 - y0 > 0.02) {
      addWallQuad(
        scene,
        lit,
        `wm_${tag}`,
        side,
        fSec,
        y0,
        y0,
        y1,
        y1,
        ov.portalTex,
        usePortalFit ? 'fit' : 'lower',
        ov.midDoubleSided ?? true,
        ov.midOffset ?? 0,
      );
    }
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
    buildHorizontalSurface(scene, litMeshes, level, si, s.floor, 'floor');
    const maxCeil = s.ceilSlope ? Math.max(s.ceilSlope.y0, s.ceilSlope.y1) : s.ceil;
    if (!s.sky && maxCeil > s.floor + 0.1) {
      buildHorizontalSurface(scene, litMeshes, level, si, s.ceil, 'ceil');
    }
    if (s.deckY !== undefined && s.deckTex && s.floor >= s.deckY - 0.35) {
      buildHorizontalSurface(scene, litMeshes, level, si, s.deckY, 'deck');
    }
  }
  let lineIdx = 0;
  for (const layer of LEVEL_LAYERS) {
    for (const l of level.linesByLayer[layer]) {
      wallsOnSide(scene, litMeshes, level, l, l.front, l.back, 'f', lineIdx);
      if (l.back) {
        wallsOnSide(scene, litMeshes, level, l, l.back, l.front, 'b', lineIdx);
      }
      lineIdx++;
    }
  }
  return { litMeshes };
}
