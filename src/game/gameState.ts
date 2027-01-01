import {
  MOVE_SPEED,
  TURN_SPEED,
  INTERACT_DIST,
  ZOMBIE_RADIUS,
  PLAYER_RADIUS,
  MOUSE_SENS,
} from '../engine/constants.ts';
import { slideMove, type GameMap, type ThingDef } from '../engine/map.ts';
import { dist2, normalizeAngle, hasLineOfSight } from '../engine/math.ts';
import { FOV } from '../engine/constants.ts';
import { ALL_MAPS } from '../maps/maps.ts';
import * as rng from './rng.ts';
import { emit, type GameEventName } from './events.ts';
import type { GameRuntime } from './runtime.ts';

export type Phase = 'explore' | 'train' | 'missionComplete';

export interface Zombie {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wanderT: number;
  bumpCooldown: number;
}

export interface CollectState {
  tickets: number;
  signs: string[];
  photos: string[];
}

export interface GameState {
  mapId: keyof typeof ALL_MAPS;
  px: number;
  py: number;
  angle: number;
  stunUntil: number;
  message: string;
  messageUntil: number;
  missionDest: string;
  missionDone: boolean;
  collect: CollectState;
  zombies: Zombie[];
  things: ThingDef[];
  trainProgress: number;
  trainArrived: boolean;
  phoneRaised: boolean;
  transitMapOpen: boolean;
  timeOfDay: number;
  phase: Phase;
}

export function createInitialState(seed: number, fastTime: boolean): GameState {
  rng.setSeed(seed);
  const map = ALL_MAPS['16th-plaza']();
  return {
    mapId: '16th-plaza',
    px: map.playerStart.x,
    py: map.playerStart.y,
    angle: map.playerStart.angle,
    stunUntil: 0,
    message: 'Mission: Take BART to 24th St and photograph the mural.',
    messageUntil: 6,
    missionDest: '24th-plaza',
    missionDone: false,
    collect: { tickets: 0, signs: [], photos: [] },
    zombies: map.things
      .filter((t) => t.kind === 'zombie')
      .map((z) => ({
        id: z.id,
        x: z.x,
        y: z.y,
        vx: 0,
        vy: 0,
        wanderT: rng.random() * 4,
        bumpCooldown: 0,
      })),
    things: map.things.filter((t) => t.kind !== 'zombie'),
    trainProgress: 0,
    trainArrived: false,
    phoneRaised: false,
    transitMapOpen: false,
    timeOfDay: fastTime ? 0.35 : 0.25,
    phase: 'explore',
  };
}

export function currentMap(state: GameState): GameMap {
  return ALL_MAPS[state.mapId]();
}

export function showMessage(state: GameState, msg: string, secs = 3) {
  state.message = msg;
  state.messageUntil = secs;
}

function trackTimeOfDay(rt: GameRuntime, dt: number) {
  const st = rt.state;
  const rate = rt.input.fastTime ? 0.08 : 0.002;
  st.timeOfDay += dt * rate * rt.timeScale;
  while (st.timeOfDay > 1) st.timeOfDay -= 1;
  const bucket = Math.floor(st.timeOfDay * 24);
  if (bucket !== rt.lastTodBucket) {
    rt.lastTodBucket = bucket;
    emit('tod.changed');
  }
}

export function updateGame(rt: GameRuntime, dt: number) {
  const state = rt.state;
  const input = rt.input;
  const scaledDt = dt * rt.timeScale;

  if (input.mapToggle) {
    state.transitMapOpen = !state.transitMapOpen;
    emit(state.transitMapOpen ? 'map.opened' : 'map.closed');
    input.mapToggle = false;
  }
  if (state.transitMapOpen) {
    trackTimeOfDay(rt, dt);
    return;
  }

  trackTimeOfDay(rt, dt);
  if (state.messageUntil > 0) state.messageUntil -= scaledDt;

  const nowS = gameClockSeconds(rt);
  const stunned = nowS < state.stunUntil;
  if (!stunned) {
    const rot = input.turn * TURN_SPEED * scaledDt;
    state.angle = normalizeAngle(state.angle + rot);

    const fx = Math.cos(state.angle);
    const fy = Math.sin(state.angle);
    const rx = -fy;
    const ry = fx;
    const spd = MOVE_SPEED * scaledDt;
    const nx = state.px + fx * input.moveF * spd + rx * input.moveS * spd;
    const ny = state.py + fy * input.moveF * spd + ry * input.moveS * spd;
    const map = currentMap(state);
    const slid = slideMove(state.px, state.py, nx, ny, PLAYER_RADIUS, map.walls);
    state.px = slid.x;
    state.py = slid.y;
  }

  if (state.mapId === '16th-plaza') {
    updateZombies(rt, scaledDt, nowS);
  }

  if (state.mapId === 'bart-car' && state.phase === 'train') {
    state.trainProgress += scaledDt;
    if (state.trainProgress >= rt.trainRideSeconds && !state.trainArrived) {
      state.trainArrived = true;
      emit('train.arrived:24th');
    }
  }

  if (input.interact) {
    tryInteract(state);
    input.interact = false;
  }
  if (input.photo) {
    tryPhoto(state);
    input.photo = false;
  }

  rt.zombieBumpCooldown = Math.max(0, rt.zombieBumpCooldown - scaledDt);
}

let harnessClock = 0;
export function setHarnessClock(seconds: number) {
  harnessClock = seconds;
}
export function gameClockSeconds(_rt: GameRuntime): number {
  return harnessClock > 0 ? harnessClock : performance.now() / 1000;
}

function updateZombies(rt: GameRuntime, dt: number, nowS: number) {
  const state = rt.state;
  const map = currentMap(state);
  for (const z of state.zombies) {
    z.bumpCooldown = Math.max(0, z.bumpCooldown - dt);
    z.wanderT -= dt;
    if (z.wanderT <= 0) {
      const a = rng.random() * Math.PI * 2;
      z.vx = Math.cos(a) * 0.6;
      z.vy = Math.sin(a) * 0.6;
      z.wanderT = 1.5 + rng.random() * 2;
    }
    const driftX = (state.px - z.x) * 0.15 * dt;
    const driftY = (state.py - z.y) * 0.15 * dt;
    const nx = z.x + (z.vx + driftX) * dt;
    const ny = z.y + (z.vy + driftY) * dt;
    const pushed = slideMove(z.x, z.y, nx, ny, ZOMBIE_RADIUS, map.walls);
    z.x = pushed.x;
    z.y = pushed.y;
    const d = dist2(state.px, state.py, z.x, z.y);
    if (
      d < (PLAYER_RADIUS + ZOMBIE_RADIUS) ** 2 &&
      z.bumpCooldown <= 0 &&
      rt.zombieBumpCooldown <= 0
    ) {
      state.stunUntil = nowS + 1.2;
      z.bumpCooldown = 2.5;
      rt.zombieBumpCooldown = 2.5;
      const push = 1.1;
      state.px -= Math.cos(state.angle) * push;
      state.py -= Math.sin(state.angle) * push;
      emit('hazard.hit:zombie');
      if (state.collect.tickets > 0) {
        state.collect.tickets--;
        showMessage(state, 'Zombie bump! Dropped a ticket.', 2.5);
      } else {
        showMessage(state, 'Zombie bump! Stunned.', 2);
      }
    }
  }
}

function nearestThing(state: GameState, kinds: ThingDef['kind'][], maxDist: number): ThingDef | null {
  let best: ThingDef | null = null;
  let bestD = maxDist * maxDist;
  for (const t of state.things) {
    if (!kinds.includes(t.kind)) continue;
    const d = dist2(state.px, state.py, t.x, t.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function tryInteract(state: GameState) {
  if (state.mapId === '16th-plaza') {
    const board = nearestThing(state, ['board'], INTERACT_DIST);
    if (board) {
      loadMap(state, 'bart-car', 'train');
      state.trainProgress = 0;
      state.trainArrived = false;
      emit('train.boarded');
      showMessage(state, 'On BART toward 24th St… walk the car or wait for arrival.', 4);
      return;
    }
    pickupCollectibles(state);
  }
  if (state.mapId === 'bart-car' && state.trainArrived) {
    const doorDist = dist2(state.px, state.py, 13.5, 0.5);
    if (doorDist < INTERACT_DIST * INTERACT_DIST || state.px > 11) {
      loadMap(state, '24th-plaza', 'explore');
      showMessage(state, 'Welcome to 24th St Mission. Find the mural!', 3);
    }
  }
  if (state.mapId === '24th-plaza') {
    pickupCollectibles(state);
  }
}

function pickupCollectibles(state: GameState) {
  const near = nearestThing(state, ['ticket', 'sign'], INTERACT_DIST);
  if (!near) return;
  if (near.kind === 'ticket' && near.id) {
    state.collect.tickets++;
    state.things = state.things.filter((t) => t.id !== near.id);
    emit('collectible.picked:ticket');
    showMessage(state, 'Picked up Clipper ticket.', 2);
  }
  if (near.kind === 'sign' && near.label) {
    if (!state.collect.signs.includes(near.label)) {
      state.collect.signs.push(near.label);
      emit('collectible.noted:sign');
      showMessage(state, `Noted: ${near.label}`, 2);
    }
  }
}

function tryPhoto(state: GameState) {
  state.phoneRaised = true;
  const map = currentMap(state);
  const target = pickPhotoTarget(state, map.walls);
  if (!target) {
    const mural = state.things.find((t) => t.id === 'mural');
    if (mural) {
      const d = Math.hypot(mural.x - state.px, mural.y - state.py);
      if (d < 5.5 && !canPhotograph(state, mural, map.walls)) {
        emit('photo.blocked');
        showMessage(state, 'Can’t photograph through walls — get a clear view.', 2.5);
      }
    }
  } else if (target.label && !state.collect.photos.includes(target.label)) {
    state.collect.photos.push(target.label);
    const ev = photoEventName(target.id);
    emit(ev);
    showMessage(state, `Photo saved: ${target.label}`, 3);
    if (state.mapId === '24th-plaza' && target.id === 'mural' && !state.missionDone) {
      state.missionDone = true;
      state.phase = 'missionComplete';
      emit('mission.completed');
      showMessage(state, 'Mission complete! Explore or ride back.', 4);
    }
  }
  window.setTimeout(() => {
    state.phoneRaised = false;
  }, 600);
}

function pickPhotoTarget(state: GameState, walls: import('../engine/map.ts').WallDef[]) {
  const maxDist = 4.25;
  let best: ThingDef | null = null;
  let bestD = maxDist * maxDist;
  for (const t of state.things) {
    if (t.kind !== 'photo') continue;
    if (!canPhotograph(state, t, walls)) continue;
    const d = dist2(state.px, state.py, t.x, t.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

export function canPhotograph(
  state: GameState,
  thing: ThingDef,
  walls: import('../engine/map.ts').WallDef[],
): boolean {
  const dx = thing.x - state.px;
  const dy = thing.y - state.py;
  const dist = Math.hypot(dx, dy);
  if (dist > 4.25) return false;
  const angleTo = Math.atan2(dy, dx);
  const rel = normalizeAngle(angleTo - state.angle);
  if (Math.abs(rel) > FOV / 2 + 0.12) return false;
  return hasLineOfSight(state.px, state.py, thing.x, thing.y, walls);
}


function photoEventName(id: string): GameEventName {
  if (id === 'mural') return 'photo.taken:mural';
  return 'photo.taken:plaza';
}

export function loadMap(state: GameState, id: keyof typeof ALL_MAPS, phase: Phase) {
  const map = ALL_MAPS[id]();
  state.mapId = id;
  state.phase = phase;
  state.px = map.playerStart.x;
  state.py = map.playerStart.y;
  state.angle = map.playerStart.angle;
  state.things = map.things.filter((t) => t.kind !== 'zombie');
  if (id === '16th-plaza' && state.zombies.length === 0) {
    state.zombies = map16Zombies();
  }
}

export function teleport(
  state: GameState,
  mapId: keyof typeof ALL_MAPS,
  x: number,
  y: number,
  angle: number,
) {
  const phase: Phase = mapId === 'bart-car' ? 'train' : 'explore';
  loadMap(state, mapId, phase);
  state.px = x;
  state.py = y;
  state.angle = angle;
}

export function reset16thZombies(state: GameState) {
  if (state.mapId !== '16th-plaza') return;
  state.zombies = map16Zombies();
}

function map16Zombies(): Zombie[] {
  return ALL_MAPS['16th-plaza']()
    .things.filter((t) => t.kind === 'zombie')
    .map((z) => ({
      id: z.id,
      x: z.x,
      y: z.y,
      vx: 0,
      vy: 0,
      wanderT: 2,
      bumpCooldown: 0,
    }));
}

export function resetGame(rt: GameRuntime, seed: number, fastTime: boolean) {
  rng.setSeed(seed);
  rt.state = createInitialState(seed, fastTime);
  rt.lastTodBucket = Math.floor(rt.state.timeOfDay * 24);
  rt.zombieBumpCooldown = 0;
  rt.trainRideSeconds = 7;
  rt.timeScale = 1;
  emit('mission.started');
}

export function skyForTime(t: number): {
  top: [number, number, number];
  horizon: [number, number, number];
  fog: [number, number, number];
} {
  const phase = t * Math.PI * 2;
  const day = (Math.sin(phase) + 1) / 2;
  const topNight: [number, number, number] = [15, 20, 50];
  const topDay: [number, number, number] = [70, 130, 210];
  const horNight: [number, number, number] = [40, 35, 60];
  const horDay: [number, number, number] = [200, 160, 120];
  return {
    top: lerp3(topNight, topDay, day),
    horizon: lerp3(horNight, horDay, day),
    fog: [90, 85, 100],
  };
}

function lerp3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export { MOUSE_SENS };