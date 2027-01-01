import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { LevelMeshMeta } from './buildMeshes.ts';

export interface MeshMergeStats {
  meshesBefore: number;
  meshesAfter: number;
  mergedGroups: number;
  skippedMeshes: number;
}

function portalBucket(meta: LevelMeshMeta): string {
  if (meta.layer !== 'platform') return 'na';
  const isSouthStairCore =
    meta.minZ >= -2.05 && meta.maxZ <= 5.05 && meta.minX >= -1.85 && meta.maxX <= 1.85;
  return isSouthStairCore ? 'stair_core' : 'open';
}

function unionMeta(meshes: Mesh[]): LevelMeshMeta {
  const first = meshes[0]!.metadata as LevelMeshMeta;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const m of meshes) {
    const meta = m.metadata as LevelMeshMeta;
    minX = Math.min(minX, meta.minX);
    maxX = Math.max(maxX, meta.maxX);
    minZ = Math.min(minZ, meta.minZ);
    maxZ = Math.max(maxZ, meta.maxZ);
    cx += meta.centerX;
    cy += meta.centerY;
    cz += meta.centerZ;
  }
  const n = meshes.length;
  return {
    ...first,
    minX,
    maxX,
    minZ,
    maxZ,
    centerX: cx / n,
    centerY: cy / n,
    centerZ: cz / n,
  };
}

function mergeEligible(mesh: Mesh): boolean {
  const meta = mesh.metadata as LevelMeshMeta | undefined;
  if (!meta || meta.minX === undefined) return false;
  const mat = mesh.material;
  if (!mat || mat.getClassName() !== 'StandardMaterial') return false;
  const sm = mat as StandardMaterial;
  if (!sm.backFaceCulling) return false;
  if (sm.alpha < 0.98) return false;
  if (mesh.name.includes('wm_')) return false;
  return true;
}

function mergeKey(mesh: Mesh): string | null {
  if (!mergeEligible(mesh)) return null;
  const meta = mesh.metadata as LevelMeshMeta;
  const mat = mesh.material!;
  return `${mat.uniqueId}::${meta.layer}::${meta.sector}::${portalBucket(meta)}::${mesh.sideOrientation}`;
}

/**
 * Merge static quads that share material + visibility bucket (layer/sector/portal class).
 * Skips portals, alpha, and two-sided surfaces; unions visibility AABBs on merged meshes.
 */
export function mergeStaticLevelMeshes(meshes: Mesh[]): { litMeshes: Mesh[]; stats: MeshMergeStats } {
  const groups = new Map<string, Mesh[]>();
  const out: Mesh[] = [];
  let skippedMeshes = 0;

  for (const mesh of meshes) {
    const key = mergeKey(mesh);
    if (!key) {
      skippedMeshes++;
      mesh.freezeWorldMatrix();
      out.push(mesh);
      continue;
    }
    const list = groups.get(key);
    if (list) list.push(mesh);
    else groups.set(key, [mesh]);
  }

  let mergedGroups = 0;
  for (const group of groups.values()) {
    if (group.length === 1) {
      const m = group[0]!;
      m.freezeWorldMatrix();
      m.cullingStrategy = Mesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY;
      out.push(m);
      continue;
    }
    let merged: Mesh | null = null;
    try {
      const mergedMeta = unionMeta(group);
      merged = Mesh.MergeMeshes(group, true, true, undefined, false, false);
      if (merged) {
        merged.metadata = mergedMeta;
        merged.freezeWorldMatrix();
        merged.cullingStrategy = Mesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY;
        mergedGroups++;
        out.push(merged);
        continue;
      }
    } catch {
      merged = null;
    }
    for (const m of group) {
      if (m !== merged) m.freezeWorldMatrix();
      out.push(m);
    }
  }

  return {
    litMeshes: out,
    stats: {
      meshesBefore: meshes.length,
      meshesAfter: out.length,
      mergedGroups,
      skippedMeshes,
    },
  };
}