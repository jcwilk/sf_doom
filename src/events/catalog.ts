export type AreaName =
  | 'street_mission'
  | 'plaza_16th'
  | 'stairs_16th'
  | 'concourse_16th'
  | 'platform_16th'
  | 'train_car'
  | 'nav_volume';

export type SimEventBase = {
  tick: number;
  ts: number;
};

export type SimEvent =
  | (SimEventBase & { type: 'player_moved'; x: number; z: number; yaw: number })
  | (SimEventBase & { type: 'entered_area'; area: AreaName })
  | (SimEventBase & { type: 'left_area'; area: AreaName })
  | (SimEventBase & { type: 'collision'; x: number; z: number })
  | (SimEventBase & { type: 'stairs_step'; step: number; z: number })
  | (SimEventBase & { type: 'collectible_picked'; id: string; kind: string })
  | (SimEventBase & { type: 'zombie_bump'; zombieId: string })
  | (SimEventBase & { type: 'photo_taken'; subject: string })
  | (SimEventBase & { type: 'photo_blocked'; reason: string })
  | (SimEventBase & { type: 'boarded_train' })
  | (SimEventBase & { type: 'doors_closed' })
  | (SimEventBase & { type: 'ride_started' })
  | (SimEventBase & { type: 'ride_arrived'; destination: string })
  | (SimEventBase & { type: 'map_opened' })
  | (SimEventBase & { type: 'map_closed' })
  | (SimEventBase & { type: 'time_of_day_changed'; period: string })
  | (SimEventBase & { type: 'fare_gate_passed' })
  | (SimEventBase & {
      type: 'portal_crossed';
      portalId: string;
      fromLayer: string;
      toLayer: string;
      x: number;
      z: number;
    })
  | (SimEventBase & { type: 'mission_updated'; done: boolean; phase: string })
  | (SimEventBase & { type: 'mission_started' })
  | (SimEventBase & { type: 'hud_message'; text: string })
  | (SimEventBase & { type: 'near_wall'; distance: number; x: number; z: number; yaw: number; layer: string })
  | (SimEventBase & {
      type: 'low_ceiling';
      clearance: number;
      ceilY: number;
      eyeY: number;
      x: number;
      z: number;
      layer: string;
    })
  | (SimEventBase & {
      type: 'stair_clearance';
      path: 'entrance_stairs' | 'platform_stairs';
      minClearance: number;
      samples: number;
      x: number;
      z: number;
      layer: string;
    })
  | (SimEventBase & {
      type: 'culled_in_view';
      target: 'ne_pit' | 'sw_pit' | 'platform_opening';
      mesh: string;
      reason: string;
      x: number;
      z: number;
      yaw: number;
      layer: string;
    })
  | (SimEventBase & {
      type: 'visibility_ok';
      target: 'ne_pit' | 'sw_pit' | 'platform_opening';
      checked: number;
      x: number;
      z: number;
      layer: string;
    })
  | (SimEventBase & {
      type: 'move_axis_ok';
      axis: 'forward' | 'back' | 'strafe_right' | 'strafe_left';
      dx: number;
      dz: number;
      yaw: number;
    })
  | (SimEventBase & {
      type: 'move_axis_fail';
      axis: 'forward' | 'back' | 'strafe_right' | 'strafe_left';
      dx: number;
      dz: number;
      yaw: number;
      reason: string;
    })
  | (SimEventBase & {
      type: 'turn_axis_ok';
      direction: 'right' | 'left';
      deltaYaw: number;
    })
  | (SimEventBase & {
      type: 'turn_axis_fail';
      direction: 'right' | 'left';
      deltaYaw: number;
      reason: string;
    })
  | (SimEventBase & {
      type: 'run_speed_ok';
      ticks: number;
      walkDist: number;
      runDist: number;
      ratio: number;
    })
  | (SimEventBase & {
      type: 'run_speed_fail';
      ticks: number;
      walkDist: number;
      runDist: number;
      ratio: number;
      reason: string;
    })
  | (SimEventBase & { type: 'warning'; code: string; message: string })
  | (SimEventBase & { type: 'error'; code: string; message: string });

export type SimEventType = SimEvent['type'];

/** JSON Schema (draft 2020-12) for agent tooling. */
export const EVENT_JSON_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'SfDoomSimEvent',
  oneOf: [
    {
      type: 'object',
      required: ['type', 'tick', 'ts'],
      properties: {
        type: { const: 'player_moved' },
        tick: { type: 'integer' },
        ts: { type: 'number' },
        x: { type: 'number' },
        z: { type: 'number' },
        yaw: { type: 'number' },
      },
    },
    {
      type: 'object',
      required: ['type', 'tick', 'ts', 'area'],
      properties: {
        type: { enum: ['entered_area', 'left_area'] },
        tick: { type: 'integer' },
        ts: { type: 'number' },
        area: {
          enum: [
            'street_mission',
            'plaza_16th',
            'stairs_16th',
            'concourse_16th',
            'platform_16th',
            'train_car',
            'nav_volume',
          ],
        },
      },
    },
    {
      type: 'object',
      required: ['type', 'tick', 'ts'],
      properties: {
        type: {
          enum: [
            'collision',
            'stairs_step',
            'collectible_picked',
            'zombie_bump',
            'photo_taken',
            'photo_blocked',
            'boarded_train',
            'doors_closed',
            'ride_started',
            'ride_arrived',
            'map_opened',
            'map_closed',
            'time_of_day_changed',
            'mission_updated',
            'mission_started',
            'hud_message',
            'near_wall',
            'low_ceiling',
            'stair_clearance',
            'culled_in_view',
            'visibility_ok',
            'move_axis_ok',
            'move_axis_fail',
            'turn_axis_ok',
            'turn_axis_fail',
            'run_speed_ok',
            'run_speed_fail',
            'warning',
            'error',
          ],
        },
        tick: { type: 'integer' },
        ts: { type: 'number' },
      },
    },
  ],
} as const;