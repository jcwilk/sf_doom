import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { LevelMeshMeta } from './buildMeshes.ts';

export interface MeshMergeStats {
  meshesBefore: number;
  meshesAfter: number;
  verticesBefore: number;
  verticesAfter: number;
}

function meshVerts(m: Mesh): number {
  return m.getTotalVertices();
}

/** Merge static sector geometry per (material, sector) to cut draw calls; preserves per-sector visibility bounds. */
export function mergeStaticLevelMeshes(meshes: Mesh[]): { litMeshes: Mesh[]; stats: MeshMergeStats } {
  const verticesBefore = meshes.reduce((n, m) => n + meshVerts(m), 0);
  const groups = new Map<string, Mesh[]>();

  for (const mesh of meshes) {
    const mat = mesh.material;
    if (!mat) continue;
    const meta = mesh.metadata as LevelMeshMeta | undefined;
    const sectorId = meta?.sectorId ?? mesh.name;
    const key = `${mat.uniqueId}::${sectorId}`;
    const list = groups.get(key);
    if (list) list.push(mesh);
    else groups.set(key, [mesh]);
  }

  const out: Mesh[] = [];
  for (const group of groups.values()) {
    if (group.length === 1) {
      const m = group[0]!;
      m.freezeWorldMatrix();
      m.cullingStrategy = Mesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY;
      out.push(m);
      continue;
    }
    const merged = Mesh.MergeMeshes(group, true, true, undefined, false, false);
    if (!merged) {
      out.push(...group);
      continue;
    }
    merged.name = group[0]!.name + '_merged';
    merged.metadata = group[0]!.metadata;
    merged.freezeWorldMatrix();
    merged.cullingStrategy = Mesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY;
    for (const m of group) {
      if (m !== merged) m.dispose(false, true);
    }
    out.push(merged);
  }

  const verticesAfter = out.reduce((n, m) => n + meshVerts(m), 0);
  return {
    litMeshes: out,
    stats: {
      meshesBefore: meshes.length,
      meshesAfter: out.length,
      verticesBefore,
      verticesAfter,
    },
  };
}