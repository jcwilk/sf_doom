/**
 * 16th & Mission — Doom-style sector map (DR-12).
 * Coordinates: meters, origin = intersection center, +X east, +Z north.
 */
import { LevelAuthor } from '../src/level/author.ts';
import { buildLevel } from '../src/level/derive.ts';
import type { BuiltLevel } from '../src/level/types.ts';
import type { SurfaceId } from '../src/world/materials.ts';

const ROAD = 8;
const SW = 4;
const FACADE_W = ['facade_mission_a', 'facade_mission_b', 'facade_mission_c', 'facade_mission_d'] as const;

function westFacadeBlock(
  A: LevelAuthor,
  id: string,
  z0: number,
  z1: number,
  h: number,
  tex: SurfaceId,
  tag: 'street' | 'plaza' = 'street',
) {
  A.rect(id, -22, z0, -12, z1, 0, h, 'sidewalk', 'sidewalk', tag, {
    walls: [{ edge: 1, middleTex: tex, blocking: false }],
  });
}

function eastFacadeBlock(A: LevelAuthor, id: string, z0: number, z1: number, h: number, tex: SurfaceId) {
  A.rect(id, 12, z0, 22, z1, 0, h, 'sidewalk', 'sidewalk', 'street', {
    walls: [{ edge: 3, middleTex: tex, blocking: false }],
  });
}

export function mission16Map() {
  const A = new LevelAuthor('mission16', 'Axis-aligned 16th & Mission vertical slice');

  /** Streets */
  A.rect('mission_road', -ROAD, -70, ROAD, 70, 0, 18, 'asphalt', 'asphalt', 'street', { sky: true, light: 1 });
  A.rect('sixteenth_road', -70, -ROAD, 70, ROAD, 0, 18, 'asphalt', 'asphalt', 'street', {
    sky: true,
    walls: [
      { edge: 0, blocking: false },
      { edge: 2, blocking: false },
    ],
  });
  A.rect('sw_sidewalk', -ROAD - SW, -70, -ROAD, 70, 0.05, 3.5, 'sidewalk', 'sidewalk', 'street', { sky: true });
  A.rect('se_sidewalk', ROAD, -70, ROAD + SW, 70, 0.05, 3.5, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    walls: [{ edge: 1, blocking: false }],
  });
  A.rect('nw16_sw', -70, ROAD, -ROAD - SW, ROAD + SW, 0.05, 3.5, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    walls: [
      { edge: 2, blocking: false },
      { edge: 1, blocking: false },
    ],
  });
  A.rect('ne16_sw', ROAD, ROAD, 70, ROAD + SW, 0.05, 3.5, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    walls: [
      { edge: 2, blocking: false },
      { edge: 3, blocking: false },
    ],
  });

  /** Plazas */
  A.rect('sw_plaza', -42, -42, -7, -7, 0.06, 16, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    walls: [
      { edge: 1, blocking: false },
      { edge: 2, blocking: false },
    ],
  });
  A.rect('ne_plaza', 8, 8, 40, 38, 0.06, 16, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    walls: [
      { edge: 3, blocking: false },
      { edge: 0, blocking: false },
    ],
  });

  /** Mission west building row */
  for (let i = 0; i < 11; i++) {
    const z0 = -65 + i * 12;
    const z1 = z0 + 10;
    westFacadeBlock(A, `bw${i}`, z0, z1, 9 + (i % 4), FACADE_W[i % 4]!);
  }
  for (let i = 0; i < 9; i++) {
    const z0 = -60 + i * 14;
    eastFacadeBlock(A, `be${i}`, z0, z0 + 12, 10 + (i % 3), FACADE_W[(i + 1) % 4]!);
  }

  /** Mural plane sector (thin strip west of sidewalk) */
  A.rect('mural_wall', -24, -10, -22, -2, 0, 5, 'sidewalk', 'sidewalk', 'street', {
    walls: [{ edge: 1, middleTex: 'mural' }],
  });

  /** SW BART entrance pit — stepped sectors down toward mezzanine */
  const swSteps = 10;
  for (let i = 0; i < swSteps; i++) {
    const t0 = i / swSteps;
    const t1 = (i + 1) / swSteps;
    const x0 = -34 + t0 * 14;
    const x1 = -34 + t1 * 14;
    const z0 = -37 + t0 * 12;
    const z1 = -37 + t1 * 12;
  const floor = -0.15 - i * 0.78;
    A.rect(`sw_pit_${i}`, x0, z0, x1, z1, floor, floor + 4.5, 'stairs_step', 'bart_entrance_wall', 'stairs', {
      sky: i < 2,
      walls: [
        { edge: 2, middleTex: 'bart_entrance_wall' },
        { edge: 3, middleTex: 'railing_papel_picado', blocking: false },
      ],
    });
  }

  /** Pit mosaic at lower end */
  A.rect('sw_mosaic', -30, -24, -22, -22, -3.2, -1.2, 'bart_entrance_mosaic', 'bart_entrance_mosaic', 'stairs', {
    walls: [{ edge: 2, middleTex: 'bart_entrance_mosaic' }],
  });

  /** SW plaza ramp into mezzanine tunnel */
  for (let i = 0; i < 6; i++) {
    A.rect(`sw_ramp_${i}`, -18 + i * 2.2, -20, -16 + i * 2.2, -12, -8 + i * 1.2, -3.5, 'stairs_step', 'station_wall_tile', 'stairs');
  }

  /** Unpaid / paid mezzanine */
  A.rect('mezz_south', -14, -20, 14, -8, -8, -3.2, 'bart_tile', 'platform_ceiling', 'concourse');
  A.rect('mezz_north', -14, -8, 14, 22, -8, -3.2, 'bart_tile', 'platform_ceiling', 'concourse');

  /** Fare gate bank — posts with gaps */
  for (const [i, x0] of [-5.5, -1.8, 1.8, 5.2].entries()) {
    A.rect(`fare_post_${i}`, x0, -12.3, x0 + 1.2, -9.5, -8, -3.5, 'fare_gate', 'fare_gate', 'concourse', {
      walls: [{ edge: 0, middleTex: 'fare_gate' }],
    });
  }
  A.rect('fare_gap_a', -2.8, -12, 0.2, -9.6, -8, -3.2, 'bart_tile', 'platform_ceiling', 'concourse', {
    walls: [
      { edge: 0, blocking: false },
      { edge: 2, blocking: false },
    ],
  });
  A.rect('agent_booth', 6.5, -12.2, 9, -9.6, -8, -2.8, 'station_wall_tile', 'station_wall_tile', 'concourse');

  /** Platform stairs (mezz → platform) */
  for (let i = 0; i < 8; i++) {
    A.rect(`plat_stair_${i}`, -1.1, -12 - i * 0.65, 1.1, -11.5 - i * 0.65, -8 - i * 0.78, -3.5, 'stairs_step', 'station_wall_tile', 'stairs');
  }

  /** Island platform */
  A.rect('platform_deck', -3.5, -14, 3.5, 20, -13.5, -10.2, 'platform_floor', 'platform_ceiling', 'platform');

  A.rect('plat_edge_w', -3.9, -14, -3.3, 20, -13.48, -10.2, 'platform_edge_yellow', 'platform_ceiling', 'platform');
  A.rect('plat_edge_e', 3.3, -14, 3.9, 20, -13.48, -10.2, 'platform_edge_yellow', 'platform_ceiling', 'platform');

  /** Track beds (−1.1 m below platform) */
  A.rect('track_w', -8, -14, -3.5, 20, -14.6, -10.5, 'asphalt', 'platform_ceiling', 'tunnel');
  A.rect('track_e', 3.5, -14, 9, 20, -14.6, -10.5, 'asphalt', 'platform_ceiling', 'tunnel');

  /** BART train shell on east track */
  A.rect('train_shell', 5.2, -15, 8.2, -4, -13.5, -10.5, 'asphalt', 'asphalt', 'platform', {
    walls: [
      { edge: 3, middleTex: 'train_side' },
      { edge: 1, middleTex: 'train_front' },
    ],
  });

  /** Train interior (enterable) */
  A.rect('train_car', 5.45, -13.8, 7.55, -4.5, -13.5, -10.8, 'train_floor', 'train_ceiling', 'train', {
    walls: [
      { edge: 3, middleTex: 'train_interior' },
      { edge: 1, middleTex: 'train_interior' },
      { edge: 0, middleTex: 'train_interior' },
      { edge: 2, middleTex: 'train_interior', blocking: false },
    ],
  });

  /** Platform sign volume (visual via thin sector ceiling plane) */
  A.rect('plat_sign_vol', -3, -6, 3, -4.5, -10.5, -10.2, 'platform_floor', 'platform_ceiling', 'platform', {
    walls: [{ edge: 2, middleTex: 'bart_sign' }],
  });

  /** Things */
  A.thing({ id: 'player_start', kind: 'player_start', x: -11, z: 22, yaw: -Math.PI / 2 });
  const wp = [
    ['spawn', -11, 22],
    ['plaza_center', 10, 12],
    ['clipper', 8, 11],
    ['zombie_plaza', 14.5, 19],
    ['mural_approach', -8, -10],
    ['mural', -12.4, -6],
    ['kiosk_w', -11.5, -22],
    ['stairs_top', -22, -28],
    ['stairs_mid', 0, -14],
    ['concourse', 0, -11],
    ['platform', 0, -9],
    ['train_entry', 6.2, -9],
  ] as const;
  for (const [id, x, z] of wp) {
    A.thing({ id, kind: 'waypoint', x, z });
  }
  A.thing({ id: 'z1', kind: 'zombie', x: 13.5, z: 18.75, subtype: 'zombie_a' });
  A.thing({ id: 'z2', kind: 'zombie', x: 16, z: 28, subtype: 'zombie_b' });
  A.thing({ id: 'z3', kind: 'zombie', x: 30, z: 14, subtype: 'zombie_c' });
  A.thing({ id: 'clipper', kind: 'collectible_ticket', x: 8, z: 11 });
  A.thing({ id: 'mural', kind: 'collectible_photo', x: -12.4, z: -6 });
  A.thing({ id: 'board', kind: 'train_board', x: 6, z: -9 });

  const sprites = [
    ['palm_ne1', 'palm_tree', 28, 22],
    ['palm_sw1', 'palm_tree', -28, -18],
    ['shelter_sw_m', 'bus_shelter', -9, -24],
    ['light1', 'streetlight_blue', 14, 14],
  ] as const;
  for (const [id, sub, x, z] of sprites) {
    A.thing({ id, kind: 'sprite', x, z, subtype: sub });
  }

  return buildLevel(A.build());
}

export function getMission16Level(): BuiltLevel {
  return mission16Map();
}

/** Capture presets — tuned after sector layout. */
export const CAPTURE_VIEWS = {
  street: { x: -6.5, z: 12, yaw: Math.PI + 0.12, label: 'Mission St west facades' },
  plaza: { x: 18, z: 18, yaw: Math.PI * 0.78, label: 'NE plaza' },
  stairs: { x: -26, z: -27, yaw: 0.45, label: 'SW entrance pit' },
  concourse: { x: -1.2, z: -10.2, yaw: Math.PI / 2 + 0.05, label: 'Fare gates' },
  platform: { x: 0.5, z: -6.2, yaw: Math.PI * 0.52, label: 'Platform + train' },
  train: { x: 6.5, z: -8.5, yaw: Math.PI + 0.25, label: 'Train interior', mapId: 'bart-car' as const },
};

export const MISSION16_FARE_GATE = { minX: -6, maxX: 6, minZ: -12.5, maxZ: -8.5 };