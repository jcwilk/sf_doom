export interface WallDef {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  texture: number;
  sectorFront: number;
  sectorBack: number;
  portal?: string;
}

export interface SectorDef {
  floorZ: number;
  ceilZ: number;
  floorTex: number;
  ceilTex: number;
  light: number;
  tag?: string;
}

export interface ThingDef {
  id: string;
  kind: 'zombie' | 'ticket' | 'sign' | 'photo' | 'board' | 'exit';
  x: number;
  y: number;
  label?: string;
}

export interface GameMap {
  id: string;
  name: string;
  walls: WallDef[];
  sectors: SectorDef[];
  playerStart: { x: number; y: number; angle: number };
  things: ThingDef[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

export function pointInSector(
  px: number,
  py: number,
  walls: WallDef[],
  sectorCount: number,
): number {
  // Simple winding: sample sector 0 default; use ray parity per sector bbox from walls
  for (let s = 0; s < sectorCount; s++) {
    if (isInsideSector(px, py, walls, s)) return s;
  }
  return 0;
}

function isInsideSector(px: number, py: number, walls: WallDef[], sector: number): boolean {
  let crossings = 0;
  for (const w of walls) {
    if (w.sectorFront !== sector && w.sectorBack !== sector) continue;
    const { x1, y1, x2, y2 } = w;
    if (y1 <= py && y2 > py) {
      const xinters = x1 + ((py - y1) / (y2 - y1)) * (x2 - x1);
      if (px < xinters) crossings++;
    } else if (y2 <= py && y1 > py) {
      const xinters = x2 + ((py - y2) / (y1 - y2)) * (x1 - x2);
      if (px < xinters) crossings++;
    }
  }
  return crossings % 2 === 1;
}

export function slideMove(
  _x: number,
  _y: number,
  nx: number,
  ny: number,
  radius: number,
  walls: WallDef[],
): { x: number; y: number } {
  let outX = nx;
  let outY = ny;
  for (let iter = 0; iter < 3; iter++) {
    for (const w of walls) {
      const h = segmentCirclePush(outX, outY, radius, w.x1, w.y1, w.x2, w.y2);
      if (h) {
        outX = h.x;
        outY = h.y;
      }
    }
  }
  return { x: outX, y: outY };
}

function segmentCirclePush(
  cx: number,
  cy: number,
  r: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): { x: number; y: number } | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-6) return null;
  let t = ((cx - x1) * dx + (cy - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const nx = x1 + t * dx;
  const ny = y1 + t * dy;
  const distX = cx - nx;
  const distY = cy - ny;
  const d2 = distX * distX + distY * distY;
  if (d2 >= r * r || d2 < 1e-8) return null;
  const d = Math.sqrt(d2);
  const push = (r - d) * 1.02;
  return { x: cx + (distX / d) * push, y: cy + (distY / d) * push };
}