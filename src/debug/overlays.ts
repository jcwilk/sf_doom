import type { GameState } from '../game/state.ts';
import { insideNavVolume, NAV_BOUNDS } from '../sim/areas.ts';
import { WAYPOINTS, WAYPOINT_EDGES } from '../sim/waypoints.ts';
import { VIEW_W, VIEW_H } from '../config.ts';

export interface DebugOverlayFlags {
  collision: boolean;
  areas: boolean;
  waypoints: boolean;
  fps: boolean;
  simTick: number;
  fpsValue: number;
  perfFrameMs?: number;
  perfDrawCalls?: number;
  perfActiveMeshes?: number;
  perfVertices?: number;
}

export function parseDebugFlags(param: string | null): Omit<DebugOverlayFlags, 'fpsValue' | 'simTick'> {
  const set = new Set((param ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  return {
    collision: set.has('collision'),
    areas: set.has('areas'),
    waypoints: set.has('waypoints'),
    fps: set.has('fps') || set.has('tick'),
  };
}

/** Project world XZ to crude top-down HUD coords (plaza slice). */
function worldToHud(x: number, z: number): [number, number] {
  const u = ((x + 18) / 36) * VIEW_W * 0.45 + VIEW_W * 0.52;
  const v = ((20 - z) / 38) * VIEW_H * 0.55 + VIEW_H * 0.2;
  return [u, v];
}

export function drawDebugOverlays(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  flags: DebugOverlayFlags,
) {
  if (!flags.collision && !flags.areas && !flags.waypoints && !flags.fps) return;

  ctx.save();
  ctx.globalAlpha = 0.85;

  if (flags.areas) {
    ctx.strokeStyle = '#0f0';
    ctx.lineWidth = 1;
    const corners: [number, number][] = [
      [NAV_BOUNDS.minX, NAV_BOUNDS.minZ],
      [NAV_BOUNDS.maxX, NAV_BOUNDS.minZ],
      [NAV_BOUNDS.maxX, NAV_BOUNDS.maxZ],
      [NAV_BOUNDS.minX, NAV_BOUNDS.maxZ],
    ];
    ctx.beginPath();
    for (let i = 0; i < corners.length; i++) {
      const [hx, hy] = worldToHud(corners[i][0], corners[i][1]);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    const inside = insideNavVolume(state.px, state.pz);
    ctx.fillStyle = inside ? '#0f04' : '#f004';
    ctx.fill();
  }

  if (flags.waypoints) {
    ctx.strokeStyle = '#ff0';
    ctx.fillStyle = '#ff0';
    for (const [a, b] of WAYPOINT_EDGES) {
      const wa = WAYPOINTS.find((w) => w.id === a)!;
      const wb = WAYPOINTS.find((w) => w.id === b)!;
      const [x1, y1] = worldToHud(wa.x, wa.z);
      const [x2, y2] = worldToHud(wb.x, wb.z);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    for (const w of WAYPOINTS) {
      const [hx, hy] = worldToHud(w.x, w.z);
      ctx.fillRect(hx - 2, hy - 2, 4, 4);
    }
  }

  if (flags.collision && state.mapId === '16th-plaza') {
    ctx.strokeStyle = '#f80';
    const [px, py] = worldToHud(state.px, state.pz);
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (flags.fps) {
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    let line = `tick ${flags.simTick}  fps ${flags.fpsValue.toFixed(0)}`;
    if (flags.perfFrameMs !== undefined) {
      line += `  ${flags.perfFrameMs.toFixed(1)}ms  dc ${flags.perfDrawCalls ?? 0}`;
      line += `  mesh ${flags.perfActiveMeshes ?? 0}  vert ${flags.perfVertices ?? 0}`;
    }
    ctx.fillText(line, 4, VIEW_H - 4);
  }

  ctx.restore();
}