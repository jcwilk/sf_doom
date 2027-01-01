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
    walls: [{ edge: 2, openSky: true }],
  });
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
    walls: [{ edge: 3, openSky: true }],
  });
  A.rect('sixteenth_e', ROAD, -ROAD, 56, ROAD, 0, 18, 'asphalt', 'asphalt', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 1, openSky: true }],
  });

  // --- NW Corner sidewalks + building street walls ---
  A.rect('nw_sw_mission', -ROAD - SW, ROAD, -ROAD, 56, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [
      { edge: 1, lowerTex: 'curb' },
      { edge: 2, openSky: true },
    ],
  });
  A.rect('nw_sw_16th', -56, ROAD, -ROAD - SW, ROAD + SW, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [
      { edge: 0, lowerTex: 'curb' },
      { edge: 3, openSky: true },
    ],
  });
  A.building('nw_3000_16th', -28, 12, -12, 30, 12, 'facade_mission_c');
  A.building('nw_mission_2', -28, 30, -12, 43, 9.5, 'facade_mission_a');
  A.building('nw_mission_3', -28, 43, -12, 56, 8, 'facade_mission_d');
  A.building('nw_16th_2', -42, 12, -28, 24, 10.5, 'facade_mission_b');
  A.building('nw_16th_3', -56, 12, -42, 24, 8, 'facade_mission_d');

  // --- NE Plaza + NE BART Entrance Pit (x=20..33, z=18..27) + Street Walls ---
  A.rect('ne_plaza_s', ROAD, ROAD, 40, 18, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_plaza_w', ROAD, 18, 20, 27, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
    sky: true,
    layer: 'street',
  });
  A.rect('ne_plaza_e', 33, 18, 40, 27, 0.15, 18, 'plaza_paver', 'plaza_paver', 'plaza', {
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
    walls: [{ edge: 2, openSky: true }],
  });
  A.rect('ne_sw_16th_e', 40, ROAD, 56, ROAD + SW, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 1, openSky: true }],
  });

  // NE Entrance Pit: descends WEST from x=33 -> x=22 (6 open steps) into covered tunnel mouth x=20..22.
  const neSteps = 6;
  const neStepW = (33 - 22) / neSteps;
  for (let i = 0; i < neSteps; i++) {
    const x1 = 33 - i * neStepW;
    const x0 = 33 - (i + 1) * neStepW;
    const fl = -0.2 - i * 0.52;
    const isLast = i === neSteps - 1;
    A.rect(`ne_pit_${i}`, x0, 18, x1, 27, fl, 0.15, 'stairs_step', 'bart_entrance_wall', 'stairs', {
      sky: true,
      layer: 'street',
      floorRot: Math.PI / 2,
      light: isLast ? 1.05 : 0.98 - i * 0.01,
      walls: [
        { edge: 0, lowerTex: 'bart_entrance_wall', portalTex: 'railing_papel_picado', midY0: 0.15, midY1: 1.35, blocking: true },
        { edge: 2, lowerTex: 'bart_entrance_wall', portalTex: 'railing_papel_picado', midY0: 0.15, midY1: 1.35, blocking: true },
        ...(isLast
          ? [{ edge: 3, upperTex: 'bart_entrance_mosaic' as const, fit: true, portalTex: 'railing_papel_picado' as const, portalFit: false, midY0: 0.15, midY1: 1.35, blocking: true }]
          : []),
      ],
    });
  }
  A.rect('ne_pit_mouth', 20, 18, 22, 27, -3.4, -1.0, 'stairs_step', 'platform_ceiling', 'stairs', {
    sky: false,
    layer: 'street',
    floorRot: Math.PI / 2,
    light: 0.85,
    deckY: 0.15,
    deckTex: 'plaza_paver',
    walls: [
      { edge: 0, middleTex: 'bart_entrance_wall', lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 2, middleTex: 'bart_entrance_wall', lowerTex: 'bart_entrance_wall', blocking: true },
      { edge: 3, middleTex: 'station_wall_tile', lowerTex: 'station_wall_tile', blocking: true },
    ],
  });

  // NE Building Street Walls
  A.building('ne_walgreens', 12, 38, 40, 56, 8, 'facade_mission_a');
  A.building('ne_east_block', 40, 12, 56, 38, 10, 'facade_mission_b');

  // --- SE Corner sidewalks + building street walls ---
  A.rect('se_sw_mission', ROAD, -56, ROAD + SW, -ROAD, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 0, openSky: true }],
  });
  A.rect('se_sw_16th', ROAD + SW, -ROAD - SW, 56, -ROAD, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 1, openSky: true }],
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
    walls: [{ edge: 0, openSky: true }],
  });
  A.rect('sw_sw_16th_w', -56, -ROAD - SW, -42, -ROAD, 0.15, 18, 'sidewalk', 'sidewalk', 'street', {
    sky: true,
    layer: 'street',
    walls: [{ edge: 3, openSky: true }],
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
    A.rect(`sw_pit_${i}`, x0, -33, x1, -24, fl, 0.15, 'stairs_step', 'bart_entrance_wall', 'stairs', {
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
  // East edge at x=-15 is OPEN (openSky + non-blocking) so it visually joins mezz_sw_entry seamlessly with zero wall or ceiling jump!
  const swCoveredSteps = 6;
  const swCovW = 1.0; // 6 * 1.0 = 6m (-21..-15)
  const swCeilSlope = { axis: 'x' as const, c0: -21, y0: -1.45, c1: -15, y1: -3.2 };
  for (let i = 0; i < swCoveredSteps; i++) {
    const x0 = -21 + i * swCovW;
    const x1 = x0 + swCovW;
    const fl = -4.6 - i * 0.56;
    const isLast = i === swCoveredSteps - 1;
    A.rect(`sw_tunnel_${i}`, x0, -33, x1, -24, fl, -3.2, 'stairs_step', 'platform_ceiling', 'stairs', {
      sky: false,
      layer: 'street',
      floorRot: Math.PI / 2,
      light: 0.96,
      ceilSlope: swCeilSlope,
      deckY: 0.15,
      deckTex: 'plaza_paver',
      walls: [
        { edge: 0, middleTex: 'station_wall_tile', lowerTex: 'station_wall_tile', blocking: true },
        { edge: 2, middleTex: 'station_wall_tile', lowerTex: 'station_wall_tile', blocking: true },
        ...(isLast ? [{ edge: 1, openSky: true, blocking: false }] : []),
      ],
    });
  }

  // SW Building Street Walls (Wells Fargo west, Mission south blocks)
  A.building('sw_wells_fargo', -56, -42, -42, -12, 7, 'facade_mission_a');
  A.building('sw_south_1', -42, -56, -26, -42, 8, 'facade_mission_d');
  A.building('sw_south_2', -26, -56, -12, -42, 11, 'facade_mission_b');

  // =========================================================================
  // LAYER 2: 'mezz' (Y = -8.0, arched vaulted mezzanine + fare gates + stairs)
  // =========================================================================

  // Arrival hall directly joining sw_tunnel_5 at x=-15 (open west edge + matching -3.2 ceiling -> zero wall, zero pop!)
  // Bright tiled passage extending to x=-2 and opening directly north into the vaulted concourse.
  A.rect('mezz_sw_entry', -15, -33, -2, -24, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      { edge: 1, middleTex: 'station_wall_tile' },
      { edge: 3, openSky: true, blocking: false },
    ],
  });
  A.rect('mezz_sw_hall', -14, -24, -2, -20, -8, -3.2, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.98,
    walls: [
      { edge: 1, middleTex: 'station_wall_tile' },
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
      { edge: 0, lowerTex: 'station_wall_tile', blocking: true },
      { edge: 1, lowerTex: 'station_wall_tile', blocking: true },
      { edge: 2, lowerTex: 'station_wall_tile', blocking: true },
      { edge: 3, lowerTex: 'station_wall_tile', blocking: true },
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

  // Central Platform Stair Opening (z=-2..8): walkways + concrete parapets + 10 descending steps (-8 -> -13.5)
  A.rect('mezz_walk_w', -14, -2.0, -2.5, 8.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });
  A.rect('mezz_parapet_w', -2.5, -2.0, -1.9, 8.0, -6.5, -3.0, 'concrete_station', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.86,
    walls: [
      { edge: 0, lowerTex: 'concrete_station', blocking: true },
      { edge: 1, lowerTex: 'concrete_station', upperTex: 'station_wall_tile', blocking: true },
      { edge: 2, lowerTex: 'concrete_station', blocking: true },
      { edge: 3, lowerTex: 'concrete_station', blocking: true },
    ],
  });
  A.rect('mezz_parapet_e', 1.9, -2.0, 2.5, 8.0, -6.5, -3.0, 'concrete_station', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.86,
    walls: [
      { edge: 0, lowerTex: 'concrete_station', blocking: true },
      { edge: 1, lowerTex: 'concrete_station', blocking: true },
      { edge: 2, lowerTex: 'concrete_station', blocking: true },
      { edge: 3, lowerTex: 'concrete_station', upperTex: 'station_wall_tile', blocking: true },
    ],
  });
  A.rect('mezz_walk_e', 2.5, -2.0, 14, 8.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });

  // Continuous sloped white coffered soffit (-3.0 at z=-2 -> -10.0 at z=6) with >=3.5m headroom above every tread.
  const platCeilSlope = { axis: 'z' as const, c0: -2.0, y0: -3.0, c1: 6.0, y1: -10.0 };
  for (let i = 0; i < 10; i++) {
    const z0 = -2.0 + i * 0.8;
    const z1 = z0 + 0.8;
    const fl = -8.55 - i * 0.55; // reaches -13.50 at i=9 (z=5.2..6.0), every step <= 0.55m walkable
    A.rect(`plat_stair_${i}`, -1.9, z0, 1.9, z1, fl, -10.0, 'stairs_step', 'platform_ceiling', 'stairs', {
      layer: 'mezz',
      light: 0.94,
      ceilSlope: platCeilSlope,
      walls: [
        { edge: 1, lowerTex: 'concrete_station', middleTex: 'concrete_station', upperTex: 'station_wall_tile' },
        { edge: 3, lowerTex: 'concrete_station', middleTex: 'concrete_station', upperTex: 'station_wall_tile' },
      ],
    });
  }
  // Open bottom landing at platform elevation (-13.5, ceil -10.0) so north view opens straight onto platform with zero wall!
  A.rect('plat_stair_exit', -1.9, 6.0, 1.9, 8.0, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'mezz',
    light: 0.96,
    walls: [
      { edge: 1, lowerTex: 'concrete_station', middleTex: 'concrete_station' },
      { edge: 2, openSky: true, blocking: false },
      { edge: 3, lowerTex: 'concrete_station', middleTex: 'concrete_station' },
    ],
  });

  A.rect('mezz_p_north_w', -14, 8.0, -1.9, 18.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });
  A.rect('mezz_p_north_e', 1.9, 8.0, 14, 18.0, -8, -3.0, 'platform_floor', 'platform_ceiling', 'concourse', {
    layer: 'mezz',
    light: 0.9,
  });

  // =========================================================================
  // LAYER 3: 'platform' (Y = -13.5, island platform + yellow edges + train)
  // =========================================================================

  // Island platform deck (x=-3.2..3.2, z=-14..34), cleanly partitioned around central stairs & signs
  A.rect('plat_south_1', -3.2, -14, 3.2, -5.0, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'station_wall_tile' },
      // Overhead hanging 16th St Mission sign across platform at z=-5 (unsplit single wide panel!)
      { edge: 2, portalTex: 'bart_sign', midY0: -10.95, midY1: -10.35, fit: true, blocking: false },
    ],
  });
  A.rect('plat_south_2', -3.2, -5.0, 3.2, -2.0, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.95,
  });
  A.rect('plat_mid_w', -3.2, -2, -1.8, 5, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.92,
  });
  // Concrete stair cheek parapets flanking the ascending central stairwell (matching photo 11!)
  A.rect('plat_cheek_w', -1.8, -2, -1.45, 5, -12.3, -10.0, 'concrete_station', 'platform_ceiling', 'stairs', {
    layer: 'platform',
    light: 0.88,
    walls: [
      { edge: 0, lowerTex: 'concrete_station', blocking: true },
      { edge: 1, lowerTex: 'concrete_station', blocking: true },
      { edge: 2, lowerTex: 'concrete_station', blocking: true },
      { edge: 3, lowerTex: 'concrete_station', blocking: true },
    ],
  });
  // Visual platform stair core ASCENDING south->north from platform (-13.15) up to mezzanine (-10.35)!
  for (let i = 0; i < 7; i++) {
    const z0 = -2 + i * 1.0;
    const z1 = z0 + 1.0;
    const fl = -13.15 + i * 0.45;
    A.rect(`plat_vis_stair_${i}`, -1.45, z0, 1.45, z1, fl, -10.0, 'stairs_step', 'platform_ceiling', 'stairs', {
      layer: 'platform',
      light: 0.9,
      walls: [
        { edge: 1, lowerTex: 'concrete_station', blocking: true },
        { edge: 3, lowerTex: 'concrete_station', blocking: true },
      ],
    });
  }
  A.rect('plat_cheek_e', 1.45, -2, 1.8, 5, -12.3, -10.0, 'concrete_station', 'platform_ceiling', 'stairs', {
    layer: 'platform',
    light: 0.88,
    walls: [
      { edge: 0, lowerTex: 'concrete_station', blocking: true },
      { edge: 1, lowerTex: 'concrete_station', blocking: true },
      { edge: 2, lowerTex: 'concrete_station', blocking: true },
      { edge: 3, lowerTex: 'concrete_station', blocking: true },
    ],
  });
  A.rect('plat_mid_e', 1.8, -2, 3.2, 5, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.92,
  });
  A.rect('plat_north_1', -3.2, 5, 3.2, 16, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.94,
    walls: [
      { edge: 2, portalTex: 'bart_sign', midY0: -10.95, midY1: -10.35, fit: true, blocking: false },
    ],
  });
  A.rect('plat_north_2', -3.2, 16, 3.2, 34, -13.5, -10.0, 'platform_floor', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.86,
    walls: [{ edge: 2, middleTex: 'concrete_station' }],
  });

  // Yellow tactile edges on both sides of the island platform
  A.rect('plat_edge_w', -3.8, -14, -3.2, 34, -13.48, -10.0, 'platform_edge_yellow', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'concrete_station' },
      { edge: 2, middleTex: 'concrete_station' },
      { edge: 3, blocking: true },
    ],
  });
  A.rect('plat_edge_e', 3.2, -14, 3.8, 34, -13.48, -10.0, 'platform_edge_yellow', 'platform_ceiling', 'platform', {
    layer: 'platform',
    light: 0.96,
    walls: [
      { edge: 0, middleTex: 'concrete_station' },
      { edge: 1, blocking: true },
      { edge: 2, middleTex: 'concrete_station' },
    ],
  });

  // West trackway with recessed white tile panels and concrete columns along outer track wall (x=-8.5)
  A.rect('track_w', -8.5, -14, -3.8, 34, -14.6, -9.8, 'asphalt_plain', 'concrete_station', 'tunnel', {
    layer: 'platform',
    light: 0.78,
    walls: [
      { edge: 0, middleTex: 'concrete_station' },
      { edge: 2, middleTex: 'concrete_station' },
      { edge: 3, middleTex: 'station_wall_tile' },
    ],
  });

  // East trackway + BART Train Shell sitting on east track (x=4.1..7.3, z=-2..26) with open enterable door!
  A.rect('track_e_s', 3.8, -14, 8.5, -2, -14.6, -9.8, 'asphalt_plain', 'concrete_station', 'tunnel', {
    layer: 'platform',
    light: 0.84,
    walls: [
      { edge: 0, middleTex: 'concrete_station' },
      { edge: 1, middleTex: 'station_wall_tile' },
    ],
  });
  A.rect('track_e_gap', 3.8, -2, 4.1, 26, -13.6, -9.8, 'asphalt_plain', 'concrete_station', 'tunnel', {
    layer: 'platform',
    light: 0.9,
  });
  // Train car front half (z=-2..9.5): white/blue nose facing south at z=-2, Fleet of the Future side at x=4.1
  A.rect('train_shell_s', 4.1, -2, 7.3, 9.5, -10.5, -9.8, 'concrete_station', 'concrete_station', 'train', {
    layer: 'platform',
    light: 1.0,
    walls: [
      { edge: 0, lowerTex: 'train_front', fit: true, blocking: true },
      { edge: 1, lowerTex: 'train_side', blocking: true },
      { edge: 3, lowerTex: 'train_side', blocking: true },
    ],
  });
  // Enterable open train doorway alcove (z=9.5..12.0) showing real train interior off the platform!
  A.rect('train_door_open', 4.1, 9.5, 7.3, 12.0, -13.5, -10.8, 'train_floor', 'train_ceiling', 'train', {
    layer: 'platform',
    light: 0.98,
    walls: [
      { edge: 0, lowerTex: 'train_interior', upperTex: 'train_side' },
      { edge: 1, middleTex: 'train_interior', lowerTex: 'train_interior' },
      { edge: 2, lowerTex: 'train_interior', upperTex: 'train_side' },
    ],
  });
  // Train car rear half (z=12.0..26.0)
  A.rect('train_shell_n', 4.1, 12.0, 7.3, 26, -10.5, -9.8, 'concrete_station', 'concrete_station', 'train', {
    layer: 'platform',
    light: 0.98,
    walls: [
      { edge: 1, lowerTex: 'train_side', blocking: true },
      { edge: 2, lowerTex: 'train_front', fit: true, blocking: true },
      { edge: 3, lowerTex: 'train_side', blocking: true },
    ],
  });
  A.rect('track_e_back', 7.3, -2, 8.5, 26, -14.6, -9.8, 'asphalt_plain', 'concrete_station', 'tunnel', {
    layer: 'platform',
    light: 0.72,
    walls: [{ edge: 1, middleTex: 'station_wall_tile' }],
  });
  A.rect('track_e_n', 3.8, 26, 8.5, 34, -14.6, -9.8, 'asphalt_plain', 'concrete_station', 'tunnel', {
    layer: 'platform',
    light: 0.72,
    walls: [
      { edge: 1, middleTex: 'station_wall_tile' },
      { edge: 2, middleTex: 'concrete_station' },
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
    ['ped_ne3', 'pedestrian_c', 12.5, 24.5],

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

    // Mezzanine commuters & trash can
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

export function getMission16Level(): BuiltLevel {
  return mission16Map();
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
