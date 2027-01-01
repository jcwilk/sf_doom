/** Internal game viewport (classic Doom-ish aspect). */
export const VIEW_W = 640;
export const VIEW_H = 400;
export const STATUS_H = 48;
export const FRAME_H = VIEW_H + STATUS_H;

export const MOVE_SPEED = 4.2;
/** Walk speed multiplier while Shift is held (run). */
export const RUN_SPEED_MULT = 1.8;
export const TURN_SPEED = 2.4;
export const MOUSE_SENS = 0.0028;
export const PLAYER_HEIGHT = 1.65;
export const PLAYER_RADIUS = 0.35;
export const INTERACT_DIST = 2.2;
export const ZOMBIE_RADIUS = 0.55;

export type MapZone = '16th-plaza' | 'bart-car';

export const ZONE_HEIGHT: Record<MapZone, number> = {
  '16th-plaza': 0,
  'bart-car': -12,
};