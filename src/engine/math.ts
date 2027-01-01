export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function normalizeAngle(a: number): number {
  while (a <= -Math.PI) a += Math.PI * 2;
  while (a > Math.PI) a -= Math.PI * 2;
  return a;
}

export interface RayHit {
  dist: number;
  wallIndex: number;
  side: number;
  hitX: number;
  hitY: number;
}

export function rayWallIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  walls: { x1: number; y1: number; x2: number; y2: number }[],
): RayHit | null {
  let best: RayHit | null = null;
  const len = Math.hypot(dx, dy);
  const ndx = dx / len;
  const ndy = dy / len;

  for (let wi = 0; wi < walls.length; wi++) {
    const w = walls[wi];
    const ex = w.x2 - w.x1;
    const ey = w.y2 - w.y1;
    const denom = ndx * ey - ndy * ex;
    if (Math.abs(denom) < 1e-8) continue;
    const rx = w.x1 - ox;
    const ry = w.y1 - oy;
    const t = (rx * ey - ry * ex) / denom;
    const u = (rx * ndy - ry * ndx) / denom;
    if (t > 0.02 && u >= 0 && u <= 1) {
      if (!best || t < best.dist) {
        best = {
          dist: t,
          wallIndex: wi,
          side: u < 0.5 ? 0 : 1,
          hitX: ox + ndx * t,
          hitY: oy + ndy * t,
        };
      }
    }
  }
  return best;
}

export function hasLineOfSight(
  ox: number,
  oy: number,
  tx: number,
  ty: number,
  walls: { x1: number; y1: number; x2: number; y2: number }[],
  margin = 0.12,
): boolean {
  const dx = tx - ox;
  const dy = ty - oy;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) return true;
  const hit = rayWallIntersect(ox, oy, dx, dy, walls);
  return !hit || hit.dist >= dist - margin;
}