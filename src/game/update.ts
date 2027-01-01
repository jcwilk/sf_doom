import {
  INTERACT_DIST,
  MOVE_SPEED,
  PLAYER_RADIUS,
  TURN_SPEED,
  ZOMBIE_RADIUS,
} from '../config.ts';
import type { MapZone } from '../config.ts';
import { emit } from './events.ts';
import * as rng from './rng.ts';
import type { GameRuntime } from './runtime.ts';
import { createInitialState, resetZombies, zoneFootY, type GameState } from './state.ts';

export function normalizeAngle(a: number) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function setHarnessClock(rt: GameRuntime, t: number) {
  rt.harnessClock = t;
}

function clock(rt: GameRuntime) {
  return rt.harnessClock / 1000;
}

export function teleport(state: GameState, mapId: MapZone, x: number, z: number, angle = 0) {
  state.mapId = mapId;
  state.px = x;
  state.pz = z;
  state.angle = angle;
  state.py = zoneFootY(mapId) + 1.65;
  if (mapId === '16th-plaza') resetZombies(state);
}

export function resetGame(rt: GameRuntime, seed: number, fastTime: boolean) {
  rt.state = createInitialState(seed, fastTime);
  rt.input.fastTime = fastTime;
  rt.zombieBumpCooldown = 0;
  rt.lastTodBucket = Math.floor(rt.state.timeOfDay * 24);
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

export function updateGame(
  rt: GameRuntime,
  dt: number,
  pushXZ: (px: number, pz: number, nx: number, nz: number) => { x: number; z: number },
) {
  const state = rt.state;
  const input = rt.input;
  const scaledDt = dt * rt.timeScale;

  if (input.mapToggle) {
    state.transitMapOpen = !state.transitMapOpen;
    emit(state.transitMapOpen ? 'map.opened' : 'map.closed');
    input.mapToggle = false;
  }

  trackTimeOfDay(rt, dt);

  if (state.transitMapOpen) return;

  if (state.messageUntil > 0) state.messageUntil -= scaledDt;

  const now = clock(rt);
  const stunned = now < state.stunUntil;

  if (!stunned && state.mapId === '16th-plaza') {
    state.angle = normalizeAngle(state.angle + input.turn * TURN_SPEED * scaledDt);
    const fx = Math.cos(state.angle);
    const fz = Math.sin(state.angle);
    const rx = -fz;
    const rz = fx;
    const spd = MOVE_SPEED * scaledDt;
    const nx = state.px + fx * input.moveF * spd + rx * input.moveS * spd;
    const nz = state.pz + fz * input.moveF * spd + rz * input.moveS * spd;
    const slid = pushXZ(state.px, state.pz, nx, nz);
    state.px = slid.x;
    state.pz = slid.z;
    state.py = sampleGroundY(state) + 1.65;
    updateZombies(rt, scaledDt, now, pushXZ);
  }

  if (state.trainRiding) {
    tickTrainDoors(state, scaledDt);
  }
  if (state.mapId === 'bart-car' && state.trainRiding) {
    updateTrainRide(rt, scaledDt);
  }

  if (input.interact) {
    input.interact = false;
    tryInteract(rt);
  }
  if (input.photo) {
    input.photo = false;
    tryPhoto(rt);
  }

  state.phoneRaised = input.photo || state.transitMapOpen;
}

function sampleGroundY(state: GameState): number {
  if (state.pz < -4 && state.px > -12 && state.px < 12) {
      if (state.pz < -4 && state.pz > -14) {
      const t = (-state.pz - 4) / 10;
      return -t * 9.5;
    }
    if (state.pz <= -14) return -9.35;
  }
  return 0;
}

function updateZombies(
  rt: GameRuntime,
  dt: number,
  now: number,
  pushXZ: (px: number, pz: number, nx: number, nz: number) => { x: number; z: number },
) {
  const state = rt.state;
  for (const z of state.zombies) {
    z.wanderT -= dt;
    if (z.wanderT <= 0) {
      const a = rng.random() * Math.PI * 2;
      z.vx = Math.cos(a) * 0.9;
      z.vz = Math.sin(a) * 0.9;
      z.wanderT = 1.2 + rng.random() * 2.5;
    }
    const nx = z.x + z.vx * dt;
    const nz = z.z + z.vz * dt;
    const pushed = pushXZ(z.x, z.z, nx, nz);
    z.x = pushed.x;
    z.z = pushed.z;
    z.frameT += dt;
    if (z.frameT > 0.22) {
      z.frameT = 0;
      z.frame = (z.frame + 1) % 3;
    }
    z.bumpCooldown = Math.max(0, z.bumpCooldown - dt);
    const d = Math.hypot(state.px - z.x, state.pz - z.z);
    if (d < PLAYER_RADIUS + ZOMBIE_RADIUS && z.bumpCooldown <= 0) {
      z.bumpCooldown = 1.8;
      state.stunUntil = now + 0.35;
      emit('hazard.hit:zombie');
    }
  }
}

function tryInteract(rt: GameRuntime) {
  const state = rt.state;
  if (state.mapId === '16th-plaza') {
    for (const c of state.collectibles) {
      if (c.taken || c.kind !== 'ticket') continue;
      if (Math.hypot(state.px - c.x, state.pz - c.z) < INTERACT_DIST) {
        c.taken = true;
        state.collect.tickets += 1;
        state.message = 'Clipper card acquired.';
        state.messageUntil = 3;
        emit('collectible.picked:ticket');
        return;
      }
    }
    if (state.pz < -16 && Math.abs(state.px) < 3) {
      boardTrain(rt);
      return;
    }
  }
}

function boardTrain(rt: GameRuntime) {
  const state = rt.state;
  teleport(state, 'bart-car', 0, 0, Math.PI);
  state.trainRiding = true;
  state.trainDoorsClosed = false;
  state.trainProgress = 0;
  state.trainArrived = false;
  state.phase = 'train';
  state.message = 'On BART toward 24th St. Doors closing — enjoy the ride.';
  state.messageUntil = 6;
  emit('train.boarded');
  state.trainDoorAnim = 0;
}

function tickTrainDoors(state: GameState, dt: number) {
  if (!state.trainRiding || state.trainDoorsClosed) return;
  state.trainDoorAnim += dt;
  if (state.trainDoorAnim >= 1.2) state.trainDoorsClosed = true;
}

function updateTrainRide(rt: GameRuntime, dt: number) {
  const state = rt.state;
  if (!state.trainDoorsClosed) return;
  state.trainProgress += dt / rt.trainRideSeconds;
  if (state.trainProgress >= 1 && !state.trainArrived) {
    state.trainArrived = true;
    emit('train.arrived:24th');
    state.message = 'Arrival at 24th St — stubbed for this slice.';
    state.messageUntil = 5;
  }
}

function tryPhoto(rt: GameRuntime) {
  const state = rt.state;
  if (state.mapId !== '16th-plaza') {
    emit('photo.blocked');
    state.message = 'Nothing to photograph here.';
    state.messageUntil = 2;
    return;
  }
  const mural = state.collectibles.find((c) => c.id === 'mural');
  if (!mural) return;
  const dx = mural.x - state.px;
  const dz = mural.z - state.pz;
  const d = Math.hypot(dx, dz);
  const fx = Math.cos(state.angle);
  const fz = Math.sin(state.angle);
  const dot = d > 0.01 ? (fx * dx + fz * dz) / d : 0;
  if (d > INTERACT_DIST * 1.5 || dot < 0.35) {
    emit('photo.blocked');
    state.message = 'Mural not in frame. Step closer on Bartlett Alley.';
    state.messageUntil = 3;
    return;
  }
  if (!mural.taken) {
    mural.taken = true;
    state.collect.photos.push('mural');
    emit('photo.taken:mural');
    if (!state.missionDone) {
      state.missionDone = true;
      state.phase = 'missionComplete';
      emit('mission.completed');
    }
    state.message = 'Mural captured!';
    state.messageUntil = 4;
  }
}