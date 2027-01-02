/**
 * Minimal regression level for the Doom-style sector mesh builder:
 * - World-space UVs with Doom lower/upper pegging
 * - Clean T-junction splitting (stairs + recessed window)
 * - Exact normals & backface culling (visible ceilings + walls)
 * - Sky sector with real blue-gradient sky dome
 */
import { LevelAuthor } from '../src/level/author.ts';
import { buildLevel } from '../src/level/derive.ts';
import type { BuiltLevel } from '../src/level/types.ts';

export function testboxMap(): BuiltLevel {
  const A = new LevelAuthor('testbox', 'UV / steps / sky / window regression');

  // Main indoor room (10x10m, floor 0, ceiling 3.5m).
  // East edge (x=10) is split automatically by step_0 (z=3..7).
  // North edge (z=10) is split automatically by window_sill (x=3..7).
  A.rect('main_room', 0, 0, 10, 10, 0, 3.5, 'plaza_paver', 'platform_ceiling', 'plaza', {
    layer: 'street',
    light: 0.95,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 1, middleTex: 'concrete_station', upperTex: 'concrete_station', lowerTex: 'stairs_step' },
      { edge: 2, middleTex: 'concrete_station', upperTex: 'concrete_station', lowerTex: 'concrete_station' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });

  // 4 ascending steps going east (x=10..14, z=3..7), each 1m deep x 0.25m rise.
  const stepFloors = [0.25, 0.5, 0.75, 1.0] as const;
  for (let i = 0; i < 4; i++) {
    const x0 = 10 + i;
    const x1 = x0 + 1;
    const f = stepFloors[i]!;
    A.rect(`step_${i}`, x0, 3, x1, 7, f, f + 3.5, 'stairs_step', 'platform_ceiling', 'stairs', {
      layer: 'street',
      light: 0.92,
      walls: [
        { edge: 0, middleTex: 'concrete_station' },
        { edge: 1, lowerTex: 'stairs_step', upperTex: 'concrete_station' },
        { edge: 2, middleTex: 'concrete_station' },
        { edge: 3, lowerTex: 'stairs_step', upperTex: 'concrete_station' },
      ],
    });
  }

  // Upper landing room (x=14..20, z=2..8, floor 1.0, ceiling 4.5).
  A.rect('upper_room', 14, 2, 20, 8, 1.0, 4.5, 'platform_floor', 'platform_ceiling', 'plaza', {
    layer: 'street',
    light: 0.98,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 1, middleTex: 'facade_mission_b' },
      { edge: 2, middleTex: 'station_wall_tile' },
      { edge: 3, middleTex: 'concrete_station' },
    ],
  });

  // Real 3D Doom window alcove (x=3..7, z=10..10.6, sill floor=1.0, lintel ceil=2.5).
  A.rect('window_alcove', 3, 10, 7, 10.6, 1.0, 2.5, 'concrete_station', 'concrete_station', 'plaza', {
    layer: 'street',
    light: 0.95,
    walls: [
      { edge: 0, lowerTex: 'concrete_station', upperTex: 'concrete_station' },
      { edge: 1, middleTex: 'concrete_station' },
      { edge: 2, lowerTex: 'concrete_station', upperTex: 'concrete_station' },
      { edge: 3, middleTex: 'concrete_station' },
    ],
  });

  // Open sky courtyard north of main_room (x=0..12, z=10.6..25, floor=0, ceil=7.5, sky=true).
  // Wall height 7.5m lets the blue sky gradient shine clearly above the streetwall facades.
  A.rect('sky_court', 0, 10.6, 12, 25, 0, 7.5, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
    light: 1.0,
    walls: [
      { edge: 0, middleTex: 'facade_mission_d', lowerTex: 'facade_mission_d', upperTex: 'facade_mission_d' },
      { edge: 1, middleTex: 'facade_mission_b' },
      { edge: 2, middleTex: 'facade_mission_a' },
      { edge: 3, middleTex: 'facade_mission_c' },
    ],
  });

  A.thing({ id: 'player_start', kind: 'player_start', x: 5, z: 5, yaw: 0 });
  A.thing({ id: 'look_steps', kind: 'waypoint', x: 8, z: 5 });
  A.thing({ id: 'look_window', kind: 'waypoint', x: 5, z: 7 });

  return buildLevel(A.build());
}

let cachedTestbox: BuiltLevel | null = null;

export function getTestboxLevel(): BuiltLevel {
  if (!cachedTestbox) cachedTestbox = testboxMap();
  return cachedTestbox;
}

export const TESTBOX_CAPTURE_VIEWS = {
  steps: { x: 5.5, z: 5.0, yaw: 0, layer: 'street' as const, label: 'Main room looking east at 4 steps + upper room' },
  window: { x: 5.0, z: 6.2, yaw: Math.PI / 2, layer: 'street' as const, label: 'Main room looking north through window to sky court' },
  court: { x: 2.2, z: 12.6, yaw: Math.PI * 0.3, layer: 'street' as const, label: 'Sky court facades and sky gradient' },
} as const;
