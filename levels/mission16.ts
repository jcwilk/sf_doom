/**
 * 16th & Mission — Doom-style layered sector map (DR-12).
 * Coordinates: meters, origin = 16th & Mission intersection center, +X east, +Z north, +Y up.
 * Four explicit layers: 'street' (Y=0), 'mezz' (Y=-8), 'platform' (Y=-13.5), 'train' (Y=-13.5).
 * Every layer is a clean non-overlapping 2D partition; T-junction splitting links adjacent edges.
 */
import { LevelAuthor } from '../src/level/author.ts';
import { buildLevel } from '../src/level/derive.ts';
import type { BuiltLevel } from '../src/level/types.ts';
import type { LevelLayer } from '../src/level/layers.ts';

const ROAD = 8;
const SW = 4;

export function mission16Map(): BuiltLevel {
  const A = new LevelAuthor('mission16', 'Axis-aligned 16th & Mission vertical slice');

  // =========================================================================
  // LAYER 1: 'street' (Y = 0 roads, Y = 0.15 sidewalks/plazas, sky = true)
  // =========================================================================

  // --- Roadway (clean 5-sector cross, zero overlap) ---
  A.rect('intersection', -ROAD, -ROAD, ROAD, ROAD, 0, 18, 'asphalt_plain', 'asphalt_plain', 'street', {
    sky: true,
    layer: 'street',
  });
  A.rect('mission_n', -ROAD, ROAD, ROAD, 56, 0, 18, 'asphalt', 'asphalt', 'street', {
    sky: true,
    layer: 'street',
    floorRot: Math.PI / 2,
  });
  // Impressionistic Mission St north far facades (DR-01: staggered silhouettes closing street edge)
  A.building('mission_far_n_w', -14, 56, 1, 63, 10.5, 'facade_mission_b', { light: 0.76 });
  A.building('mission_far_n_e', 1, 56, 14, 63, 8.0, 'facade_mission_a', { light: 0.72 });
  A.rect('mission_s', -ROAD, -56, ROAD, -ROAD, 0, 18, 'asphalt', 'asphalt', 'street', {
    sky: true,
    layer: 'street',
    floorRot: Math.PI / 2,
  });
  // Distant Mission St skyline backdrop closing the southern vanishing point cleanly
  A.building('mission_far_s', -12, -62, 12, -56, 10, 'facade_mission_c', { light: 0.78 });
  A.rect('sixteenth_w', -56, -ROAD, -ROAD, ROAD, 0, 18, 'asphalt', 'asphalt', 'street', {
    sky: true,
    layer: 'street',
  });
  // Impressionistic 16th St west far facades (kept low so Twin Peaks skyline rises behind)
  A.building('sixteenth_far_w_s', -63, -14, -56, 0, 7.5, 'facade_mission_d', { light: 0.75 });
  A.building('sixteenth_far_w_n', -63, 0, -56, 14, 9.0, 'facade_mission_a', { light: 0.72 });
  A.rect('sixteenth_e', ROAD, -ROAD, 56, ROAD, 0, 18, 'asphalt', 'asphalt', 'street', {
    sky: true,
    layer: 'street',
  });
  // Impressionistic 16th St east far facades (Potrero Hill silhouette behind)
  A.building('sixteenth_far_e_s', 56, -14, 63, 1, 8.5, 'facade_mission_c', { light: 0.75 });
  A.building('sixteenth_far_e_n', 56, 1, 63, 14, 7.0, 'facade_mission_d', { light: 0.72 });

  // --- NW Corner sidewalks + building street walls ---
  A.rect('nw_sw_mission', -ROAD - SW, ROAD, -ROAD, 56, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 1, lowerTex: 'curb' }],
  });
  A.rect('nw_sw_16th', -56, ROAD, -ROAD - SW, ROAD + SW, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 0, lowerTex: 'curb' }],
  });
  A.building('nw_3000_16th', -28, 12, -12, 30, 12, 'facade_cal_savings');
  A.building('nw_mission_2', -28, 30, -12, 43, 9.5, 'facade_mission_a');
  A.building('nw_mission_3', -28, 43, -12, 56, 8, 'facade_mission_d');
  A.building('nw_16th_2', -42, 12, -28, 24, 10.5, 'facade_mission_b');
  A.building('nw_16th_3', -56, 12, -42, 24, 8, 'facade_mission_d');

  // --- NE Plaza + NE BART Entrance Pit (x=20..33, z=18..27) + Street Walls ---
  A.rect('ne_plaza_s', ROAD, ROAD, 40, 18, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_plaza_w', ROAD, 18, 12.4, 27, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_plaza_e', 33.7, 18, 40, 27, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_plaza_n', ROAD, 27, 40, 38, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_sw_mission_n', ROAD, 38, ROAD + SW, 56, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_sw_16th_e', 40, ROAD, 56, ROAD + SW, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
  });

  // NE Entrance Pit (OSM ~x 21.1–33.7, z 18.0–26.7): open top on the EAST, descends WEST; 3 parallel lanes.
  const NE_X_E = 33.7;
  const NE_X_OPEN_W = 21.1;
  const NE_Z_S = 18.0;
  const NE_Z_N = 26.7;
  /** Walkable stair lanes (st1/st2); covered flight uses this south edge so pathing avoids the south pit wall. */
  const NE_Z_WALK_S = 21.0;
  A.rect('ne_plaza_ne_rim', 12.4, NE_Z_N, NE_X_E, 27, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  const neLanes = [
    { id: 'esc', z0: NE_Z_S, z1: 21.0, walk: false },
    { id: 'st1', z0: 21.0, z1: 23.4, walk: true },
    { id: 'st2', z0: 23.4, z1: NE_Z_N, walk: true },
  ] as const;
  const neOpenFloors = [-0.25, -0.65, -1.05, -1.63, -2.21, -2.79, -3.37, -3.95, -4.53, -5.11] as const;
  const neOpenSteps = neOpenFloors.length;
  const neOpenW = (NE_X_E - NE_X_OPEN_W) / neOpenSteps;
  for (const lane of neLanes) {
    for (let i = 0; i < neOpenSteps; i++) {
      const x1 = NE_X_E - i * neOpenW;
      const x0 = x1 - neOpenW;
      const fl = neOpenFloors[i]!;
      const isFirst = i === 0;
      const isLast = i === neOpenSteps - 1;
      const walls: NonNullable<Parameters<typeof A.rect>[10]>['walls'] = [];
      if (lane.id === 'esc') {
        walls.push({
          edge: 0,
          lowerTex: 'bart_entrance_wall',
          portalTex: 'railing_papel_picado',
          midY0: 0.15,
          midY1: 1.35,
          blocking: true,
        });
        walls.push({ edge: 2, lowerTex: 'bart_entrance_wall', blocking: true });
      } else if (lane.id === 'st1') {
        walls.push({ edge: 0, lowerTex: 'bart_entrance_wall', blocking: true });
        walls.push({ edge: 2, lowerTex: 'bart_entrance_wall', blocking: true });
      } else {
        walls.push({ edge: 0, lowerTex: 'bart_entrance_wall', blocking: true });
        walls.push({
          edge: 2,
          lowerTex: 'bart_entrance_wall',
          portalTex: 'railing_papel_picado',
          midY0: 0.15,
          midY1: 1.35,
          blocking: true,
        });
      }
      if (isFirst) walls.push({ edge: 1, openSky: true, blocking: false });
      if (isLast && lane.walk) {
        walls.push({
          edge: 3,
          upperTex: 'bart_entrance_mosaic',
          fit: true,
          portalTex: 'railing_papel_picado',
          midY0: 0.15,
          midY1: 1.35,
          blocking: false,
        });
      }
      if (!lane.walk) {
        walls.push({ edge: 1, lowerTex: 'concrete_station', blocking: true });
        walls.push({ edge: 3, lowerTex: 'concrete_station', blocking: true });
      }
      A.rect(
        `ne_pit_${lane.id}_${i}`,
        x0,
        lane.z0,
        x1,
        lane.z1,
        fl,
        0.15,
        'stairs_step_plaza',
        'bart_entrance_wall',
        'stairs',
        {
          sky: true,
          layer: 'street',
          floorRot: Math.PI / 2,
          light: isLast ? 1.05 : 0.98 - i * 0.008,
          walls,
        },
      );
    }
  }
  // Covered lower flight west x=21.1→12.4 under plaza deck (gentle 0.32 slope so treads & landing stay in view).
  const NE_TUNNEL_X_E = 21.1;
  const NE_TUNNEL_X_W = 12.4;
  // Plaza roof fill south of walkable pit band (no hole beside the covered flight mouth).
  A.rect('ne_plaza_cov_s', NE_TUNNEL_X_W, 18, NE_TUNNEL_X_E, NE_Z_WALK_S, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  const neCovSteps = 10;
  const neCovW = (NE_TUNNEL_X_E - NE_TUNNEL_X_W) / neCovSteps;
  const neCeilSlope = { axis: 'x' as const, c0: NE_TUNNEL_X_E, y0: -1.70, c1: NE_TUNNEL_X_W, y1: -3.20 };
  for (let i = 0; i < neCovSteps; i++) {
    const x1 = NE_TUNNEL_X_E - i * neCovW;
    const x0 = x1 - neCovW;
    const fl = i === neCovSteps - 1 ? -8.0 : Number((-5.11 - ((i + 1) * 2.89) / neCovSteps).toFixed(3));
    const isFirst = i === 0;
    const isLast = i === neCovSteps - 1;
    if (isLast) {
      // Split final step into 3 Z bands so the overhead east-facing BART sign hangs cleanly at the x=12.4 stair mouth.
      A.rect(`ne_tunnel_${i}_s`, x0, NE_Z_WALK_S, x1, 21.8, fl, -3.2, 'stairs_step_plaza', 'platform_ceiling', 'stairs', {
        sky: false,
        layer: 'street',
        floorRot: Math.PI / 2,
        light: 0.96,
        ceilSlope: neCeilSlope,
        deckY: 0.15,
        deckTex: 'plaza_paver',
        walls: [
          { edge: 0, middleTex: 'bart_relief_wall', lowerTex: 'bart_relief_wall', blocking: true },
          { edge: 3, openSky: true, blocking: false },
        ],
      });
      A.rect(`ne_tunnel_${i}`, x0, 21.8, x1, 25.8, fl, -3.2, 'stairs_step_plaza', 'platform_ceiling', 'stairs', {
        sky: false,
        layer: 'street',
        floorRot: Math.PI / 2,
        light: 0.98,
        ceilSlope: neCeilSlope,
        deckY: 0.15,
        deckTex: 'plaza_paver',
        walls: [
          {
            edge: 3,
            openSky: true,
            portalTex: 'bart_sign',
            midY0: -4.05,
            midY1: -3.45,
            fit: true,
            portalFit: true,
            midDoubleSided: false,
            blocking: false,
          },
        ],
      });
      A.rect(`ne_tunnel_${i}_n`, x0, 25.8, x1, NE_Z_N, fl, -3.2, 'stairs_step_plaza', 'platform_ceiling', 'stairs', {
        sky: false,
        layer: 'street',
        floorRot: Math.PI / 2,
        light: 0.96,
        ceilSlope: neCeilSlope,
        deckY: 0.15,
        deckTex: 'plaza_paver',
        walls: [
          { edge: 2, middleTex: 'bart_relief_wall', lowerTex: 'bart_relief_wall', blocking: true },
          { edge: 3, openSky: true, blocking: false },
        ],
      });
      continue;
    }
    A.rect(`ne_tunnel_${i}`, x0, NE_Z_WALK_S, x1, NE_Z_N, fl, -3.2, 'stairs_step_plaza', 'platform_ceiling', 'stairs', {
      sky: false,
      layer: 'street',
      floorRot: Math.PI / 2,
      light: 0.96,
      ceilSlope: neCeilSlope,
      deckY: 0.15,
      deckTex: 'plaza_paver',
      walls: [
        { edge: 0, middleTex: 'bart_relief_wall', lowerTex: 'bart_relief_wall', blocking: true },
        { edge: 2, middleTex: 'bart_relief_wall', lowerTex: 'bart_relief_wall', blocking: true },
        ...(isFirst ? [{ edge: 1, openSky: true, blocking: false }] : []),
      ],
    });
  }
  A.building('ne_street_elev', 10.7, 30.4, 13.9, 33.2, 4.2, 'elevator_pavilion', {
    walls: [
      { edge: 0, lowerTex: 'elevator_pavilion' },
      { edge: 1, lowerTex: 'elevator_pavilion' },
      { edge: 2, lowerTex: 'elevator_pavilion' },
      { edge: 3, lowerTex: 'elevator_pavilion' },
    ],
  });

  // NE Building Street Walls
  A.building('ne_walgreens', 12, 38, 40, 56, 8, 'facade_walgreens');
  A.building('ne_east_block', 40, 12, 56, 38, 10, 'facade_mission_b');

  // --- SE Corner sidewalks + building street walls ---
  A.rect('se_sw_mission', ROAD, -56, ROAD + SW, -ROAD, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
  });
  A.rect('se_sw_16th', ROAD + SW, -ROAD - SW, 56, -ROAD, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
  });
  A.building('se_berek_corner', 12, -38, 36, -12, 12, 'facade_mission_a');
  A.building('se_mission_plaza', 12, -56, 36, -38, 11, 'facade_mission_b');
  A.building('se_16th_victoria', 36, -28, 56, -12, 10, 'facade_mission_c');

  // --- SW Plaza + SW BART Entrance Pit (x=-33..-15, z=-33..-24) + Mural + Street Walls ---
  // Partition sw_plaza_n cleanly around a visible Balmy Alley mural wall at x=-22..-16, z=-10.2..-8.8.
  A.rect('sw_plaza_n_w', -42, -24, -22, -8, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('sw_plaza_n_mid', -22, -24, -16, -10.5, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('sw_plaza_n_strip', -22, -9.2, -16, -8, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  // Balmy Alley Mural Wall facing north toward 16th St and south toward SW plaza (near mural collectible at -12.4, -6).
  A.building('mural_wall', -22, -10.5, -16, -9.2, 3.8, 'mural', {
    walls: [
      { edge: 0, lowerTex: 'mural', fit: true },
      { edge: 1, lowerTex: 'bart_entrance_wall' },
      { edge: 2, lowerTex: 'mural', fit: true },
      { edge: 3, lowerTex: 'bart_entrance_wall' },
    ],
  });
  A.rect('sw_plaza_n_e', -16, -24, -ROAD, -8, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });

  A.rect('sw_plaza_s', -42, -42, -ROAD, -33, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('sw_plaza_w', -42, -33, -33, -24, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('sw_plaza_e', -15, -33, -ROAD, -24, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('sw_sw_mission_s', -ROAD - SW, -56, -ROAD, -42, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
  });
  A.rect('sw_sw_16th_w', -56, -ROAD - SW, -42, -ROAD, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
  });

  // SW BART Entrance Pit:
  // Open upper flight (8 steps, x=-33 -> -21, floor -0.2 -> -4.05, drop 0.55m/step walkable!)
  // Concrete pit walls + papel-picado railing around N/S/E rim + bright figural mosaic band over tunnel mouth at x=-21!
  const swOpenSteps = 8;
  const swStepW = 1.5; // 8 * 1.5 = 12m (-33..-21)
  for (let i = 0; i < swOpenSteps; i++) {
    const x0 = -33 + i * swStepW;
    const x1 = x0 + swStepW;
    const fl = -0.2 - i * 0.55;
    const isLast = i === swOpenSteps - 1;
    A.rect(`sw_pit_${i}`, x0, -33, x1, -24, fl, 0.15, 'stairs_step_plaza', 'bart_entrance_wall', 'stairs', {
      sky: true,
      layer: 'street',
      floorRot: Math.PI / 2,
      light: isLast ? 1.05 : 0.98 - i * 0.01,
      walls: [
        { edge: 0, lowerTex: 'bart_entrance_wall', portalTex: 'railing_papel_picado', midY0: 0.15, midY1: 1.35, blocking: true },
        { edge: 2, lowerTex: 'bart_entrance_wall', portalTex: 'railing_papel_picado', midY0: 0.15, midY1: 1.35, blocking: true },
        ...(isLast
          ? [{ edge: 1, upperTex: 'bart_entrance_mosaic' as const, fit: true, portalTex: 'railing_papel_picado' as const, portalFit: false, midY0: 0.15, midY1: 1.35, blocking: false }]
          : []),
      ],
    });
  }

  // Covered lower flight under plaza (6 steps, x=-21 -> -15, floor -4.6 -> -7.4, continuous sloped soffit -1.45 -> -3.20)
  // East edge at x=-15 is OPEN (openSky + non-blocking) so it visually joins mezz_sw_portal seamlessly with zero wall or ceiling jump!
  const swCoveredSteps = 6;
  const swCovW = 1.0; // 6 * 1.0 = 6m (-21..-15)
  const swCeilSlope = { axis: 'x' as const, c0: -21, y0: -1.45, c1: -15, y1: -3.2 };
  for (let i = 0; i < swCoveredSteps; i++) {
    const x0 = -21 + i * swCovW;
    const x1 = x0 + swCovW;
    const fl = -4.6 - i * 0.56;
    const isLast = i === swCoveredSteps - 1;
    A.rect(`sw_tunnel_${i}`, x0, -33, x1, -24, fl, -3.2, 'stairs_step_plaza', 'platform_ceiling', 'stairs', {
      sky: false,
      layer: 'street',
      floorRot: Math.PI / 2,
      light: 0.96,
      ceilSlope: swCeilSlope,
      deckY: 0.15,
      deckTex: 'plaza_paver',
      walls: [
        { edge: 0, middleTex: 'bart_relief_wall', lowerTex: 'bart_relief_wall', blocking: true },
        { edge: 2, middleTex: 'bart_relief_wall', lowerTex: 'bart_relief_wall', blocking: true },
        ...(isLast ? [{ edge: 1, openSky: true, blocking: false }] : []),
      ],
    });
  }

  // SW Building Street Walls (Wells Fargo west, Mission south blocks)
  A.building('sw_wells_fargo', -56, -42, -42, -12, 7, 'facade_wells_fargo');
  A.building('sw_south_1', -42, -56, -26, -42, 8, 'facade_mission_d');
  A.building('sw_south_2', -26, -56, -12, -42, 11, 'facade_mission_b');

  // =========================================================================
  // LAYER 2: 'mezz' (Y = -8.0, arched vaulted mezzanine + fare gates + stairs)
  // =========================================================================

  // Framed arrival portal directly joining sw_tunnel_5 at x=-15 (open west edge + matching -3.2 ceiling -> zero pop!)
  // Split into 3 Z bands so the overhead "16th St Mission" BART sign is proportioned (4.0m wide) right on the z=-28.5 stair axis.
  A.rect('mezz_sw_portal_s', -15, -33, -14, -30.5, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.95,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 3, openSky: true, blocking: false },
    ],
  });
  A.rect('mezz_sw_portal_c', -15, -30.5, -14, -26.5, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.98,
    walls: [
      { edge: 1, portalTex: 'bart_sign', midY0: -4.1, midY1: -3.5, fit: true, blocking: false },
      { edge: 3, openSky: true, blocking: false },
    ],
  });
  A.rect('mezz_sw_portal_n', -15, -26.5, -14, -24, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.95,
    walls: [
      { edge: 2, middleTex: 'station_wall_tile' },
      { edge: 3, openSky: true, blocking: false },
    ],
  });

  // Wide vaulted mezzanine arrival hall opening north into the main concourse, with concrete arch rib and mosaic mural niche east.
  A.rect('mezz_sw_entry', -14, -33, -5.5, -24, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
    walls: [{ edge: 0, middleTex: 'station_wall_tile' }],
  });
  A.rect('mezz_sw_rib', -5.5, -33, -4.5, -24, -8, -4.1, 'platform_floor', 'bart_entrance_wall', 'concourse', {
    layer: 'mezz',
    light: 0.88,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 1, upperTex: 'station_wall_tile' },
      { edge: 2, upperTex: 'station_wall_tile' },
      { edge: 3, upperTex: 'station_wall_tile' },
    ],
  });
  A.rect('mezz_sw_east', -4.5, -33, 6.0, -24, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.93,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 1, middleTex: 'station_wall_tile' },
    ],
  });
  // Recessed Mission ceramic mosaic feature panel framing the east end of the entrance arrival hall
  A.rect('mezz_sw_mural', 6.0, -31.5, 6.5, -25.5, -6.9, -4.1, 'bart_entrance_wall', 'bart_entrance_wall', 'concourse', {
    layer: 'mezz',
    light: 1.0,
    walls: [
      { edge: 0, middleTex: 'bart_entrance_wall' },
      { edge: 1, middleTex: 'bart_entrance_mosaic', fit: true },
      { edge: 2, middleTex: 'bart_entrance_wall' },
      { edge: 3, lowerTex: 'bart_entrance_wall', upperTex: 'station_wall_tile', blocking: true },
    ],
  });
  A.rect('mezz_sw_hall', -14, -24, 6.0, -20, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      { edge: 1, middleTex: 'station_wall_tile' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });

  // NE entrance unpaid passage (eastern side; feeds southern lobby, not paid hall).
  A.rect('mezz_ne_landing', 6.8, 18, 12.4, 27, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      {
        edge: 0,
        middleTex: 'station_wall_tile',
        lowerTex: 'station_wall_tile',
        upperTex: 'station_wall_tile',
        portalTex: 'station_wall_tile',
        midDoubleSided: false,
        blocking: true,
      },
      { edge: 1, blocking: false },
      { edge: 2, middleTex: 'station_wall_tile' },
    ],
  });
  // Solid tiled pier closing z=18..21 south of the NE stair mouth (no floor/wall void beside stairs).
  A.rect('mezz_ne_portal_pier', 12.4, 18.0, 13.25, NE_Z_WALK_S, -3.2, -3.2, 'station_wall_tile', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.95,
    walls: [
      { edge: 0, lowerTex: 'station_wall_tile', blocking: true },
      { edge: 1, lowerTex: 'station_wall_tile', blocking: true },
      { edge: 2, lowerTex: 'station_wall_tile', blocking: true },
      { edge: 3, lowerTex: 'station_wall_tile', blocking: true },
    ],
  });
  // Continuous arrival portal x=12.4–13.25, z=21.0–27.0 seamlessly joining landing, connector, and north corridor.
  A.rect('mezz_ne_portal', 12.4, NE_Z_WALK_S, 13.25, 27.0, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.97,
    walls: [
      { edge: 1, blocking: false },
      { edge: 2, blocking: false },
      { edge: 3, blocking: false },
    ],
  });
  A.rect('mezz_ne_connector', 13.25, 18, 14.5, 27, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.95,
    walls: [
      {
        edge: 0,
        middleTex: 'station_wall_tile',
        lowerTex: 'station_wall_tile',
        upperTex: 'station_wall_tile',
        portalTex: 'station_wall_tile',
        midDoubleSided: false,
        blocking: true,
      },
      { edge: 2, middleTex: 'station_wall_tile' },
    ],
  });
  A.rect('mezz_ne_north', 6.8, 27, 18.5, 30.5, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.94,
    walls: [
      { edge: 2, middleTex: 'station_wall_tile' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });
  A.rect('mezz_ne_spine', 14.5, -12.3, 18.5, 27, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.94,
    walls: [
      { edge: 1, middleTex: 'station_wall_tile' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });
  A.rect('mezz_ne_west', 14.0, -16.0, 18.5, -12.3, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });

  // Unpaid south fare lobby (x=-14..14, z=-20..-11.5) with vaulted arch ceiling ribs!
  A.rect('mezz_u_bay1', -14, -20, 14, -16.8, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.94,
  });
  A.rect('mezz_u_rib1', -14, -16.8, 14, -16.0, -8, -4.1, 'platform_floor', 'concrete_station', 'concourse', {
    layer: 'mezz',
    light: 0.86,
    walls: [
      { edge: 0, upperTex: 'station_wall_tile' },
      { edge: 2, upperTex: 'station_wall_tile' },
    ],
  });
  A.rect('mezz_u_bay2', -14, -16.0, 14, -12.3, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
  });
  A.rect('mezz_u_rib2', -14, -12.3, 14, -11.5, -8, -4.1, 'platform_floor', 'concrete_station', 'concourse', {
    layer: 'mezz',
    light: 0.88,
    walls: [
      { edge: 0, upperTex: 'station_wall_tile' },
      { edge: 2, upperTex: 'station_wall_tile' },
    ],
  });

  // Fare Gate Bank + Agent Booth (z=-11.5..-10.0, clean 6-sector X partition)
  A.rect('mezz_fg_west_side', -14, -11.5, -7.0, -10.0, -8, -4.3, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.84,
    walls: [
      { edge: 0, portalTex: 'station_wall_tile', midY0: -8, midY1: -5.5, blocking: true },
      { edge: 2, blocking: true },
    ],
  });
  A.rect('mezz_fg_bank_w', -7.0, -11.5, -1.6, -10.0, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.94,
    walls: [
      { edge: 0, portalTex: 'fare_gate', midY0: -8, midY1: -5.3, fit: true, blocking: true },
      { edge: 2, portalTex: 'fare_gate', midY0: -8, midY1: -5.3, fit: true, blocking: true },
    ],
  });
  // Center walkable fare-gate lane (x=-1.6..1.6) with overhead 16th St Mission sign facing south!
  A.rect('mezz_fg_lane', -1.6, -11.5, 1.6, -10.0, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.98,
    walls: [
      { edge: 0, blocking: false },
      { edge: 2, portalTex: 'bart_sign', midY0: -4.95, midY1: -4.35, fit: true, blocking: false },
    ],
  });
  A.rect('mezz_fg_bank_e', 1.6, -11.5, 5.4, -10.0, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.94,
    walls: [
      { edge: 0, portalTex: 'fare_gate', midY0: -8, midY1: -5.3, fit: true, blocking: true },
      { edge: 2, portalTex: 'fare_gate', midY0: -8, midY1: -5.3, fit: true, blocking: true },
    ],
  });
  // Station Agent Booth (east of fare gates, raised tiled/glass kiosk matching photo 08)
  A.rect('mezz_agent_booth', 5.4, -11.5, 9.4, -10.0, -5.2, -3.2, 'concrete_station', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      { edge: 0, lowerTex: 'agent_booth', fit: true, blocking: true },
      { edge: 1, lowerTex: 'concrete_station', blocking: true },
      { edge: 2, lowerTex: 'agent_booth', fit: true, blocking: true },
      { edge: 3, lowerTex: 'concrete_station', blocking: true },
    ],
  });
  A.rect('mezz_fg_east_side', 9.4, -11.5, 14, -10.0, -8, -4.3, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.84,
    walls: [
      { edge: 0, blocking: true },
      { edge: 2, blocking: true },
    ],
  });

  // Paid north mezzanine with repeating vaulted arch ribs!
  A.rect('mezz_p_bay1', -14, -10.0, 14, -6.4, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.94,
  });
  A.rect('mezz_p_rib1', -14, -6.4, 14, -5.6, -8, -4.1, 'platform_floor', 'concrete_station', 'concourse', {
    layer: 'mezz',
    light: 0.86,
    walls: [
      { edge: 0, upperTex: 'station_wall_tile' },
      { edge: 2, upperTex: 'station_wall_tile' },
    ],
  });
  A.rect('mezz_p_bay2', -14, -5.6, 14, -2.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.92,
  });

  // Central Platform Stair Opening (z=-2..6): walkways + grey concrete parapets + 10 descending steps (-8 -> -13.5)
  A.rect('mezz_walk_w', -14, -2.0, -2.5, 6.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });
  A.rect('mezz_parapet_w', -2.5, -2.0, -1.9, 6.0, -6.5, -3.0, 'bart_entrance_wall', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
    walls: [
      { edge: 0, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 1, lowerTex: 'bart_entrance_wall', upperTex: 'bart_entrance_wall', blocking: true },
      { edge: 2, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 3, lowerTex: 'bart_entrance_wall', blocking: true },
    ],
  });
  A.rect('mezz_parapet_e', 1.9, -2.0, 2.5, 6.0, -6.5, -3.0, 'bart_entrance_wall', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
    walls: [
      { edge: 0, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 1, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 2, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 3, lowerTex: 'bart_entrance_wall', upperTex: 'bart_entrance_wall', blocking: true },
    ],
  });
  A.rect('mezz_walk_e', 2.5, -2.0, 14, 6.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });

  // Continuous sloped white coffered soffit (-3.0 at z=-2 -> -8.4 at z=6) giving clear sightlines to platform, sign & train from stair top.
  const platCeilSlope = { axis: 'z' as const, c0: -2.0, y0: -3.0, c1: 6.0, y1: -8.4 };
  for (let i = 0; i < 10; i++) {
    const z0 = -2.0 + i * 0.8;
    const z1 = z0 + 0.8;
    const fl = -8.55 - i * 0.55; // reaches -13.50 at i=9 (z=5.2..6.0), every step <= 0.55m walkable
    A.rect(`plat_stair_${i}`, -1.9, z0, 1.9, z1, fl, -8.4, 'stairs_step', 'platform_ceiling', 'stairs', {
      layer: 'mezz',
      light: 0.96,
      ceilSlope: platCeilSlope,
      walls: [
        { edge: 1, lowerTex: 'bart_entrance_wall', middleTex: 'bart_entrance_wall', upperTex: 'bart_entrance_wall' },
        { edge: 3, lowerTex: 'bart_entrance_wall', middleTex: 'bart_entrance_wall', upperTex: 'bart_entrance_wall' },
      ],
    });
  }
  // Open bottom landing at platform elevation (-13.5, ceil -8.4): all 3 platform-facing edges open so train & platform never pop in!
  A.rect('plat_stair_exit', -1.9, 6.0, 1.9, 8.0, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      { edge: 1, openSky: true, blocking: false },
      { edge: 2, openSky: true, blocking: false },
      { edge: 3, openSky: true, blocking: false },
    ],
  });

  A.rect('mezz_p_north_w', -14, 6.0, -2.5, 18.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });
  A.rect('mezz_p_north_e', 2.5, 6.0, 14, 18.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
    walls: [
      {
        edge: 2,
        middleTex: 'station_wall_tile',
        lowerTex: 'station_wall_tile',
        upperTex: 'station_wall_tile',
        portalTex: 'station_wall_tile',
        midDoubleSided: false,
        blocking: true,
      },
    ],
  });

  // =========================================================================
  // LAYER 3: 'platform' (Y = -13.5, island platform + yellow edges + train)
  // =========================================================================

  // Island platform deck (x=-3.2..3.2, z=-14..34), high -8.4 vaulted ceiling matching stair soffit
  A.rect('plat_south_1', -3.2, -14, 3.2, -5.0, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      // Overhead hanging 16th St Mission sign across platform at z=-5 (unsplit single wide panel!)
      { edge: 2, portalTex: 'bart_sign', midY0: -10.05, midY1: -9.4, fit: true, blocking: false },
    ],
  });
  A.rect('plat_south_2', -3.2, -5.0, 3.2, -2.0, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.95,
  });
  A.rect('plat_mid_w', -3.2, -2, -1.8, 5, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.92,
  });
  // Grey concrete stair cheek parapets flanking the 10-step mezzanine-to-platform staircase
  A.rect('plat_cheek_w', -1.8, -2, -1.45, 5, -12.1, -8.4, 'bart_entrance_wall', 'platform_ceiling', 'stairs', {
    layer: 'platform',
    light: 0.9,
    walls: [
      { edge: 0, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 1, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 2, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 3, lowerTex: 'bart_entrance_wall', blocking: true },
    ],
  });
  // 10 visible stepped treads descending south->north (-9.05 at z=-2 -> -13.10 at z=5) matching plat_stair_0..9 above!
  for (let i = 0; i < 10; i++) {
    const z0 = -2.0 + i * 0.7;
    const z1 = z0 + 0.7;
    const fl = -9.05 - i * 0.45;
    A.rect(`plat_vis_stair_${i}`, -1.45, z0, 1.45, z1, fl, -8.4, 'stairs_step', 'platform_ceiling', 'stairs', {
      layer: 'platform',
      light: 0.95 - i * 0.004,
      walls: [
        { edge: 0, lowerTex: i === 0 ? 'station_wall_tile' : 'stairs_riser', blocking: true },
        { edge: 1, lowerTex: 'bart_entrance_wall', blocking: true },
        { edge: 2, lowerTex: 'stairs_riser', blocking: true },
        { edge: 3, lowerTex: 'bart_entrance_wall', blocking: true },
      ],
    });
  }
  A.rect('plat_cheek_e', 1.45, -2, 1.8, 5, -12.1, -8.4, 'bart_entrance_wall', 'platform_ceiling', 'stairs', {
    layer: 'platform',
    light: 0.9,
    walls: [
      { edge: 0, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 1, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 2, lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 3, lowerTex: 'bart_entrance_wall', blocking: true },
    ],
  });
  A.rect('plat_mid_e', 1.8, -2, 3.2, 5, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.92,
  });
  A.rect('plat_north_1', -3.2, 5, 3.2, 10.5, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      // Hanging BART station sign right in the sightline while descending the platform stairs
      { edge: 2, portalTex: 'bart_sign', midY0: -10.05, midY1: -9.4, fit: true, blocking: false },
    ],
  });
  A.rect('plat_north_1b', -3.2, 10.5, 3.2, 16, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.94,
    walls: [
      { edge: 2, portalTex: 'bart_sign', midY0: -10.05, midY1: -9.4, fit: true, blocking: false },
    ],
  });
  A.rect('plat_north_2', -3.2, 16, 3.2, 34, -13.5, -8.4, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.86,
    walls: [{ edge: 2, middleTex: 'bart_entrance_wall' }],
  });

  // Yellow tactile edges on both sides of the island platform
  A.rect('plat_edge_w', -3.8, -14, -3.2, 34, -13.48, -8.4, 'platform_edge_yellow', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'bart_entrance_wall' },
      { edge: 2, middleTex: 'bart_entrance_wall' },
      { edge: 3, blocking: true },
    ],
  });
  A.rect('plat_edge_e', 3.2, -14, 3.8, 34, -13.48, -8.4, 'platform_edge_yellow', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'bart_entrance_wall' },
      { edge: 1, blocking: true },
      { edge: 2, middleTex: 'bart_entrance_wall' },
    ],
  });

  // West trackway with recessed white tile panels along outer track wall (x=-8.5)
  A.rect('track_w', -8.5, -14, -3.8, 34, -14.6, -8.4, 'asphalt_plain', 'bart_entrance_wall', 'tunnel', {
    layer: 'platform',
    light: 0.78,
    walls: [
      { edge: 0, middleTex: 'bart_entrance_wall' },
      { edge: 2, middleTex: 'bart_entrance_wall' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });

  // East trackway + BART Train Shell sitting on east track (x=4.1..7.3, z=-2..26) with open enterable door!
  A.rect('track_e_s', 3.8, -14, 8.5, -2, -14.6, -8.4, 'asphalt_plain', 'bart_entrance_wall', 'tunnel', {
    layer: 'platform',
    light: 0.84,
    walls: [
      { edge: 0, middleTex: 'bart_entrance_wall' },
      { edge: 1, middleTex: 'station_wall_tile' },
    ],
  });
  A.rect('track_e_gap', 3.8, -2, 4.1, 26, -13.6, -8.4, 'asphalt_plain', 'bart_entrance_wall', 'tunnel', {
    layer: 'platform',
    light: 0.92,
  });
  // Train car front half (z=-2..9.5): white/blue nose facing south at z=-2, Fleet of the Future side at x=4.1
  A.rect('train_shell_s', 4.1, -2, 7.3, 9.5, -10.5, -8.4, 'bart_entrance_wall', 'bart_entrance_wall', 'train', {
    layer: 'platform',
    light: 1.0,
    walls: [
      { edge: 0, lowerTex: 'train_front', fit: true, blocking: true },
      { edge: 1, lowerTex: 'train_side', blocking: true },
      { edge: 3, lowerTex: 'train_side', blocking: true },
    ],
  });
  // Enterable open train doorway alcove (z=9.5..12.0) showing lit train interior off the platform, uniform -10.5 car roofline
  A.rect('train_door_open', 4.1, 9.5, 7.3, 12.0, -13.5, -8.4, 'train_floor', 'bart_entrance_wall', 'train', {
    layer: 'platform',
    light: 0.98,
    walls: [
      { edge: 0, lowerTex: 'train_interior' },
      { edge: 1, portalTex: 'train_interior', midY0: -13.5, midY1: -10.5, blocking: true },
      { edge: 2, lowerTex: 'train_interior' },
      { edge: 3, portalTex: 'train_side', midY0: -10.95, midY1: -10.5, blocking: false },
    ],
  });
  // Train car rear half (z=12.0..26.0)
  A.rect('train_shell_n', 4.1, 12.0, 7.3, 26, -10.5, -8.4, 'bart_entrance_wall', 'bart_entrance_wall', 'train', {
    layer: 'platform',
    light: 0.98,
    walls: [
      { edge: 1, lowerTex: 'train_side', blocking: true },
      { edge: 2, lowerTex: 'train_front', fit: true, blocking: true },
      { edge: 3, lowerTex: 'train_side', blocking: true },
    ],
  });
  A.rect('track_e_back', 7.3, -2, 8.5, 26, -14.6, -8.4, 'asphalt_plain', 'bart_entrance_wall', 'tunnel', {
    layer: 'platform',
    light: 0.72,
    walls: [{ edge: 1, middleTex: 'station_wall_tile' }],
  });
  A.rect('track_e_n', 3.8, 26, 8.5, 34, -14.6, -8.4, 'asphalt_plain', 'bart_entrance_wall', 'tunnel', {
    layer: 'platform',
    light: 0.72,
    walls: [
      { edge: 1, middleTex: 'station_wall_tile' },
      { edge: 2, middleTex: 'bart_entrance_wall' },
    ],
  });

  // =========================================================================
  // LAYER 4: 'train' (Y = -13.5, enterable BART car interior for train ride)
  // =========================================================================
  A.rect('train_car', 4.1, -8, 7.1, 14, -13.5, -10.8, 'train_floor', 'train_ceiling', 'train', {
    layer: 'train',
    light: 1.0,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 1, middleTex: 'train_interior' },
      { edge: 2, portalTex: 'bart_sign', midY0: -11.55, midY1: -11.05, fit: true },
      { edge: 3, middleTex: 'train_interior' },
    ],
  });
  // Small vestibule bulkhead at north end of car so overhead sign renders cleanly on a 2-sided portal!
  A.rect('train_cab_end', 4.1, 14, 7.1, 15.2, -13.5, -10.8, 'train_floor', 'train_ceiling', 'train', {
    layer: 'train',
    light: 0.92,
    walls: [
      { edge: 1, middleTex: 'train_interior' },
      { edge: 2, middleTex: 'station_wall_tile' },
      { edge: 3, middleTex: 'train_interior' },
    ],
  });

  // =========================================================================
  // EXPLICIT LAYER PORTALS (vertical stair transitions)
  // =========================================================================
  A.portal({
    id: 'sw_pit_to_mezz',
    fromLayer: 'street',
    toLayer: 'mezz',
    minX: -15.05,
    maxX: -14.2,
    minZ: -33,
    maxZ: -24,
    maxY: -3.0,
  });
  A.portal({
    id: 'mezz_to_sw_pit',
    fromLayer: 'mezz',
    toLayer: 'street',
    minX: -16.4,
    maxX: -15.5,
    minZ: -33,
    maxZ: -24,
  });
  A.portal({
    id: 'mezz_to_platform',
    fromLayer: 'mezz',
    toLayer: 'platform',
    minX: -1.9,
    maxX: 1.9,
    minZ: 6.0,
    maxZ: 8.2,
  });
  // NE portal pair (mirrors SW): street→mezz at the tunnel mouth; mezz→street only when walking east back into stairs.
  const NE_PORTAL_STREET_MIN_X = 11.5;
  const NE_PORTAL_STREET_MAX_X = 13.25;
  const NE_PORTAL_MEZZ_MIN_X = 13.28;
  const NE_PORTAL_MEZZ_MAX_X = 14.5;
  A.portal({
    id: 'ne_pit_to_mezz',
    fromLayer: 'street',
    toLayer: 'mezz',
    minX: NE_PORTAL_STREET_MIN_X,
    maxX: NE_PORTAL_STREET_MAX_X,
    minZ: NE_Z_WALK_S,
    maxZ: NE_Z_N,
    maxY: -3.0,
  });
  A.portal({
    id: 'mezz_to_ne_pit',
    fromLayer: 'mezz',
    toLayer: 'street',
    minX: NE_PORTAL_MEZZ_MIN_X,
    maxX: NE_PORTAL_MEZZ_MAX_X,
    minZ: NE_Z_WALK_S,
    maxZ: 24.5,
  });

  // =========================================================================
  // THINGS: player_start, waypoints, zombies, collectibles, street furniture
  // =========================================================================
  A.thing({ id: 'player_start', kind: 'player_start', x: -4.2, z: 24.0, yaw: -1.25 });

  const wp = [
    ['spawn', -4.2, 24.0],
    ['plaza_center', 10, 12],
    ['clipper', 8, 11],
    ['zombie_plaza', 13.5, 19],
    ['mural_approach', -10, -6],
    ['mural', -12.4, -6],
    ['kiosk_w', -11.5, -22],
    ['sw_plaza_top', -35, -28.5],
    ['stairs_top', -31, -28.5],
    ['stairs_mid', -14.8, -28.5],
    ['mezz_turn', -10.5, -26.5],
    ['mezz_turn2', -7.0, -21.0],
    ['mezz_lobby', 0, -16],
    ['concourse', 0, -10.75],
    ['plat_stair_top', 0, -2.5],
    ['plat_stair_bot', 0, 7.2],
    ['platform', 0, 10],
    ['train_entry', 2.6, 10.5],
  ] as const;
  for (const [id, x, z] of wp) {
    A.thing({ id, kind: 'waypoint', x, z });
  }

  A.thing({ id: 'z1', kind: 'zombie', x: 13.2, z: 19.05, subtype: 'zombie_a' });
  A.thing({ id: 'z2', kind: 'zombie', x: 16, z: 28, subtype: 'zombie_b' });
  A.thing({ id: 'z3', kind: 'zombie', x: 30, z: 14, subtype: 'zombie_c' });
  A.thing({ id: 'clipper', kind: 'collectible_ticket', x: 8, z: 11 });
  A.thing({ id: 'mural', kind: 'collectible_photo', x: -12.4, z: -6 });
  A.thing({ id: 'board', kind: 'train_board', x: 3.2, z: 10.5 });

  // Real sf_doom-art prop sprites (grounded at sampleFloorY + h/2)
  const sprites: [string, string, number, number, LevelLayer?][] = [
    // NE Plaza palms, bus shelters, blue streetlights, trash cans, pedestrians
    ['palm_ne1', 'palm_tree', 18.5, 16.0],
    ['palm_ne2', 'palm_tree', 35.0, 16.0],
    ['palm_ne3', 'palm_tree', 17.5, 30.0],
    ['palm_ne4', 'palm_tree', 35.5, 30.5],
    ['shelter_ne_m', 'bus_shelter', 9.8, 26.5],
    ['shelter_ne_16', 'bus_shelter', 25.0, 9.8],
    ['light_ne1', 'streetlight_blue', 10.2, 22.0],
    ['light_ne2', 'streetlight_blue', 28.0, 14.5],
    ['light_ne3', 'streetlight_blue', 15.0, 31.0],
    ['light_ne4', 'streetlight_blue', 33.5, 31.5],
    ['trash_ne1', 'trash_can', 11.2, 15.5],
    ['ped_ne1', 'pedestrian_a', 17.0, 13.5],
    ['ped_ne2', 'pedestrian_b', 23.0, 13.0],
    ['ped_ne3', 'pedestrian_c', 11.0, 24.5],

    // SW Plaza palms, bus shelters, blue streetlights, trees, pedestrians
    ['palm_sw1', 'palm_tree', -36.5, -21.5],
    ['palm_sw2', 'palm_tree', -36.5, -36.0],
    ['palm_sw3', 'palm_tree', -14.0, -35.5],
    ['palm_sw4', 'palm_tree', -14.0, -21.5],
    ['tree_sw1', 'street_tree', -38.5, -13.5],
    ['shelter_sw_m', 'bus_shelter', -9.8, -24.5],
    ['shelter_sw_16', 'bus_shelter', -26.5, -9.8],
    ['light_sw1', 'streetlight_blue', -14.0, -15.0],
    ['light_sw2', 'streetlight_blue', -34.5, -22.5],
    ['light_sw3', 'streetlight_blue', -22.0, -35.5],
    ['news_sw1', 'newspaper_box', -10.8, -14.5],
    ['ped_sw1', 'pedestrian_b', -17.0, -19.0],
    ['ped_sw2', 'pedestrian_c', -37.0, -28.0],

    // Street trees & blue streetlights along Mission St sidewalks
    ['light_nw1', 'streetlight_blue', -10.2, 15.0],
    ['tree_nw1', 'street_tree', -10.2, 26.0],
    ['light_nw2', 'streetlight_blue', -10.2, 34.0],
    ['trash_nw1', 'trash_can', -10.4, 17.5],
    ['light_se1', 'streetlight_blue', 10.2, -14.0],
    ['tree_se1', 'street_tree', 10.2, -26.0],
    ['ped_st1', 'pedestrian_a', -10.2, 20.0],

    // Mezzanine commuters & trash can (arrival hall + concourse)
    ['ped_mezz_arr1', 'pedestrian_b', -2.0, -28.8, 'mezz'],
    ['ped_mezz_arr2', 'pedestrian_c', 2.4, -26.2, 'mezz'],
    ['trash_mezz_arr', 'trash_can', -8.5, -31.8, 'mezz'],
    ['ped_mezz1', 'pedestrian_a', -4.5, -14.5, 'mezz'],
    ['ped_mezz2', 'pedestrian_c', 4.5, -7.0, 'mezz'],

    // Platform commuters & trash can
    ['ped_plat1', 'pedestrian_a', -2.2, -3.5, 'platform'],
    ['ped_plat2', 'pedestrian_b', 2.3, 8.5, 'platform'],
    ['trash_plat1', 'trash_can', -2.5, -7.5, 'platform'],

    // Train car passenger
    ['ped_train1', 'pedestrian_b', 6.3, 4.5, 'train'],
  ];
  for (const [id, sub, x, z, layer] of sprites) {
    A.thing({ id, kind: 'sprite', x, z, subtype: sub, layer: layer ?? 'street' });
  }

  return buildLevel(A.build());
}

let cachedMission16: BuiltLevel | null = null;

export function getMission16Level(): BuiltLevel {
  if (!cachedMission16) cachedMission16 = mission16Map();
  return cachedMission16;
}

/** Capture presets — every view has >= 2m clearance and matches LAYOUT_SPEC.md reference photos. */
export const CAPTURE_VIEWS = {
  street: { x: -3.5, z: 36.0, yaw: -Math.PI / 2 - 0.14, layer: 'street' as const, label: 'Mission St looking south toward 16th & Mission' },
  plaza: { x: 10.5, z: 11.5, yaw: 0.62, layer: 'street' as const, label: 'NE Plaza with entrance pit, palms, bus shelter, facades' },
  stairs: { x: -35.0, z: -28.5, yaw: 0.0, layer: 'street' as const, label: 'SW BART entrance pit with risers, mosaic band, papel-picado railing' },
  concourse: { x: 0.0, z: -18.5, yaw: Math.PI / 2, layer: 'mezz' as const, label: 'Mezzanine fare gates, agent booth, vaulted arches' },
  platform: { x: -0.6, z: -11.5, yaw: Math.PI / 2 - 0.07, layer: 'platform' as const, label: 'Island platform with yellow edges, sign, stairs, BART train' },
  train: { x: 5.6, z: -5.0, yaw: Math.PI / 2 - 0.05, mapId: 'bart-car' as const, layer: 'train' as const, label: 'BART car interior looking north' },
};

export const MISSION16_FARE_GATE = { minX: -6, maxX: 6, minZ: -12.5, maxZ: -8.5 };
