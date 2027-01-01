import { VIEW_W, VIEW_H } from '../engine/constants.ts';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const HAND_PHONE_W = 96;
export const HAND_PHONE_H = 128;
export const HAND_PHONE_X = Math.floor(VIEW_W * 0.66);
export const HAND_PHONE_Y = VIEW_H - HAND_PHONE_H - 6;

export const MESSAGE_BAR_X = 8;
export const MESSAGE_BAR_Y = VIEW_H - 36;
export const MESSAGE_BAR_H = 28;
/** Stops before the hand/phone column (gap ≥ 10px). */
export const MESSAGE_BAR_W = HAND_PHONE_X - MESSAGE_BAR_X - 10;

const RAISED_PHONE_W = 200;
const RAISED_PHONE_H = 280;

export function handPhoneRect(): Rect {
  return { x: HAND_PHONE_X, y: HAND_PHONE_Y, w: HAND_PHONE_W, h: HAND_PHONE_H };
}

export function raisedPhoneRect(): Rect {
  return {
    x: (VIEW_W - RAISED_PHONE_W) / 2,
    y: (VIEW_H - RAISED_PHONE_H) / 2 - 20,
    w: RAISED_PHONE_W,
    h: RAISED_PHONE_H,
  };
}

export function messageBarRect(): Rect {
  return {
    x: MESSAGE_BAR_X,
    y: MESSAGE_BAR_Y,
    w: Math.max(0, MESSAGE_BAR_W),
    h: MESSAGE_BAR_H,
  };
}

export function activePhoneRect(phoneRaised: boolean): Rect {
  return phoneRaised ? raisedPhoneRect() : handPhoneRect();
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}