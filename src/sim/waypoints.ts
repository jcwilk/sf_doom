import type { AreaName } from '../events/catalog.ts';

export interface Waypoint {
  id: string;
  x: number;
  z: number;
  area: AreaName;
}

export const WAYPOINTS: Waypoint[] = [
  { id: 'spawn', x: -4.2, z: 24.0, area: 'street_mission' },
  { id: 'plaza_center', x: 10, z: 12, area: 'plaza_16th' },
  { id: 'clipper', x: 8, z: 11, area: 'plaza_16th' },
  { id: 'zombie_plaza', x: 13.5, z: 19, area: 'plaza_16th' },
  { id: 'ne_round_east', x: 36, z: 18, area: 'plaza_16th' },
  { id: 'ne_plaza_gate', x: 35, z: 22.3, area: 'plaza_16th' },
  { id: 'ne_deck_w0', x: 0, z: 22.5, area: 'plaza_16th' },
  { id: 'ne_deck_probe', x: 19, z: 22.5, area: 'plaza_16th' },
  { id: 'ne_deck_ns', x: 17, z: 22.5, area: 'plaza_16th' },
  { id: 'ne_deck_n', x: 17, z: 26.2, area: 'plaza_16th' },
  { id: 'ne_deck_s', x: 17, z: 21.5, area: 'plaza_16th' },
  { id: 'ne_pit_top', x: 32.2, z: 22.3, area: 'stairs_16th' },
  { id: 'ne_pit_mid', x: 25.5, z: 22.3, area: 'stairs_16th' },
  { id: 'ne_tunnel_end', x: 12.75, z: 22.5, area: 'stairs_16th' },
  { id: 'ne_mezz_landing', x: 11.2, z: 22.5, area: 'concourse_16th' },
  { id: 'ne_mezz_land_w', x: 8.5, z: 22.5, area: 'concourse_16th' },
  { id: 'ne_mezz_land_n', x: 11.2, z: 26.0, area: 'concourse_16th' },
  { id: 'ne_mezz_stair_mouth', x: 14.0, z: 22.5, area: 'concourse_16th' },
  { id: 'ne_mezz_east', x: 14.0, z: 22.3, area: 'concourse_16th' },
  { id: 'ne_mezz_north', x: 16.5, z: 29.5, area: 'concourse_16th' },
  { id: 'ne_mezz_spine_n', x: 16.2, z: 24, area: 'concourse_16th' },
  { id: 'ne_mezz_spine', x: 16.2, z: 0, area: 'concourse_16th' },
  { id: 'ne_mezz_lobby', x: 16.2, z: -14, area: 'concourse_16th' },
  { id: 'mural_approach', x: -10, z: -6, area: 'street_mission' },
  { id: 'mural', x: -12.4, z: -6, area: 'street_mission' },
  { id: 'kiosk_w', x: -11.5, z: -22, area: 'plaza_16th' },
  { id: 'sw_plaza_nw', x: -36, z: -21, area: 'plaza_16th' },
  { id: 'sw_plaza_top', x: -36, z: -28.5, area: 'plaza_16th' },
  { id: 'stairs_top', x: -31, z: -28.5, area: 'stairs_16th' },
  { id: 'stairs_mid', x: -14.8, z: -28.5, area: 'stairs_16th' },
  { id: 'mezz_turn', x: -10.5, z: -26.5, area: 'concourse_16th' },
  { id: 'mezz_turn2', x: -7.0, z: -21.0, area: 'concourse_16th' },
  { id: 'mezz_lobby', x: 0, z: -16, area: 'concourse_16th' },
  { id: 'concourse', x: 0, z: -10.75, area: 'concourse_16th' },
  { id: 'plat_stair_top', x: 0, z: -2.5, area: 'concourse_16th' },
  { id: 'plat_stair_bot', x: 0, z: 7.2, area: 'platform_16th' },
  { id: 'platform', x: 0, z: 10, area: 'platform_16th' },
  { id: 'train_entry', x: 2.6, z: 10.5, area: 'platform_16th' },
];

export const WAYPOINT_EDGES: [string, string][] = [
  ['spawn', 'plaza_center'],
  ['plaza_center', 'clipper'],
  ['plaza_center', 'zombie_plaza'],
  ['ne_deck_w0', 'ne_deck_probe'],
  ['ne_deck_probe', 'ne_deck_ns'],
  ['ne_deck_ns', 'ne_deck_n'],
  ['ne_deck_ns', 'ne_deck_s'],
  ['spawn', 'ne_deck_w0'],
  ['plaza_center', 'ne_round_east'],
  ['ne_round_east', 'ne_plaza_gate'],
  ['ne_plaza_gate', 'ne_pit_top'],
  ['ne_pit_top', 'ne_pit_mid'],
  ['ne_pit_mid', 'ne_tunnel_end'],
  ['ne_tunnel_end', 'ne_mezz_landing'],
  ['ne_mezz_landing', 'ne_mezz_land_w'],
  ['ne_mezz_landing', 'ne_mezz_land_n'],
  ['ne_mezz_landing', 'ne_mezz_east'],
  ['ne_mezz_land_n', 'ne_mezz_north'],
  ['ne_mezz_east', 'ne_mezz_stair_mouth'],
  ['ne_mezz_stair_mouth', 'ne_tunnel_end'],
  ['ne_tunnel_end', 'ne_pit_mid'],
  ['ne_mezz_east', 'ne_mezz_spine_n'],
  ['ne_mezz_spine_n', 'ne_mezz_spine'],
  ['ne_mezz_north', 'ne_mezz_spine_n'],
  ['ne_mezz_landing', 'ne_mezz_north'],
  ['ne_mezz_spine', 'ne_mezz_lobby'],
  ['ne_mezz_lobby', 'mezz_lobby'],
  ['plaza_center', 'mural_approach'],
  ['zombie_plaza', 'plaza_center'],
  ['mural_approach', 'mural'],
  ['mural_approach', 'kiosk_w'],
  ['mural', 'kiosk_w'],
  ['kiosk_w', 'sw_plaza_nw'],
  ['sw_plaza_nw', 'sw_plaza_top'],
  ['sw_plaza_top', 'stairs_top'],
  ['stairs_top', 'stairs_mid'],
  ['stairs_mid', 'mezz_turn'],
  ['mezz_turn', 'mezz_turn2'],
  ['mezz_turn2', 'mezz_lobby'],
  ['mezz_lobby', 'concourse'],
  ['concourse', 'plat_stair_top'],
  ['plat_stair_top', 'plat_stair_bot'],
  ['plat_stair_bot', 'platform'],
  ['platform', 'train_entry'],
];

const wpMap = new Map(WAYPOINTS.map((w) => [w.id, w]));

export function getWaypoint(id: string): Waypoint {
  const w = wpMap.get(id);
  if (!w) throw new Error(`unknown waypoint: ${id}`);
  return w;
}

export function shortestPath(fromId: string, toId: string): string[] {
  if (fromId === toId) return [fromId];
  const adj = new Map<string, string[]>();
  for (const [a, b] of WAYPOINT_EDGES) {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  }
  const q = [fromId];
  const prev = new Map<string, string | null>([[fromId, null]]);
  while (q.length) {
    const n = q.shift()!;
    if (n === toId) break;
    for (const nb of adj.get(n) ?? []) {
      if (prev.has(nb)) continue;
      prev.set(nb, n);
      q.push(nb);
    }
  }
  if (!prev.has(toId)) return [fromId, toId];
  const path: string[] = [];
  let cur: string | null = toId;
  while (cur) {
    path.unshift(cur);
    cur = prev.get(cur) ?? null;
  }
  return path;
}
