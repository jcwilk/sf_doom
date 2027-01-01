/**
 * Minimal regression level for sector mesh UVs, steps, sky, and window walls.
 */
import { LevelAuthor } from '../src/level/author.ts';
import { buildLevel } from '../src/level/derive.ts';
import type { BuiltLevel } from '../src/level/types.ts';

export function testboxMap(): BuiltLevel {
  const A = new LevelAuthor('testbox', 'UV / steps / sky / window regression');

  /** East edge at x=9.5 is open to step sectors (shared two-sided lines). */
  A.rect('main_room', 0, 0, 9.5, 10, 0, 3, 'plaza_paver', 'plaza_paver', 'plaza', {
    walls: [
      { edge: 0, middleTex: 'facade_mission_a' },
      {
        edge: 2,
        lowerTex: 'facade_mission_a',
        lowerTop: 1.2,
        upperTex: 'facade_mission_a',
        upperBase: 2.2,
        blocking: false,
      },
      { edge: 3, middleTex: 'facade_mission_a' },
    ],
  });

  A.rect('upper_room', 10, 2, 20, 8, 1, 4, 'plaza_paver', 'plaza_paver', 'plaza', {
    walls: [
      { edge: 0, middleTex: 'facade_mission_b' },
      { edge: 1, middleTex: 'facade_mission_b' },
      { edge: 2, middleTex: 'facade_mission_b' },
      { edge: 3, middleTex: 'facade_mission_b' },
    ],
  });

  const stepFloors = [0.25, 0.5, 0.75, 1] as const;
  const zBands: [number, number][] = [
    [2, 4],
    [4, 5.5],
    [5.5, 7],
    [7, 8],
  ];
  for (let i = 0; i < 4; i++) {
    const [z0, z1] = zBands[i]!;
    A.rect(`step_${i}`, 9.5, z0, 10.5, z1, stepFloors[i]!, stepFloors[i]! + 3, 'stairs_step', 'concrete_station', 'stairs', {
      walls: [
        { edge: 1, middleTex: 'stairs_step' },
        { edge: 3, blocking: false },
      ],
    });
  }

  /** maxX=9.5 so the south edge shares verts with main_room (portal + window sills). */
  A.rect('sky_court', 0, 10, 9.5, 20, 0, 8, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    walls: [
      {
        edge: 0,
        lowerTex: 'facade_mission_c',
        lowerTop: 1.2,
        upperTex: 'facade_mission_c',
        upperBase: 2.2,
        blocking: false,
      },
      { edge: 1, middleTex: 'facade_mission_c' },
      { edge: 3, middleTex: 'facade_mission_c' },
    ],
  });

  A.thing({ id: 'player_start', kind: 'player_start', x: 4.5, z: 4.5, yaw: 0 });
  A.thing({ id: 'look_steps', kind: 'waypoint', x: 8, z: 5 });
  A.thing({ id: 'look_window', kind: 'waypoint', x: 4.5, z: 7.5 });

  return buildLevel(A.build());
}

export function getTestboxLevel(): BuiltLevel {
  return testboxMap();
}

export const TESTBOX_CAPTURE_VIEWS = {
  steps: { x: 3.2, z: 5, yaw: 0.06, label: 'Main room toward stepped portal' },
  window: { x: 5, z: 11.8, yaw: -Math.PI / 2, label: 'South window to sky court' },
  court: { x: 5, z: 16.5, yaw: 0.75, label: 'Sky courtyard facades' },
} as const;