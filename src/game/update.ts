import {
  INTERACT_DIST,
  MOVE_SPEED,
  PLAYER_RADIUS,
  RUN_SPEED_MULT,
  TURN_SPEED,
  ZOMBIE_RADIUS,
} from '../config.ts';
import type { MapZone } from '../config.ts';
import { emit } from './events.ts';
import { eventContext } from '../events/context.ts';
import * as rng from './rng.ts';
import type { GameRuntime } from './runtime.ts';
import { createInitialState, resetZombies, type GameState } from './state.ts';
import { MISSION16_FARE_GATE } from '../world/level16.ts';
import { getActiveLevel } from '../../levels/registry.ts';
import {
  findPortalTransition,
  samplePlazaDeckY,
  sampleTreadFloorY,
} from '../level/query.ts';
import type { LevelLayer } from '../level/layers.ts';
import { periodIndex, todPeriod } from './tod.ts';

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

export function teleport(
  state: GameState,
  mapId: MapZone,
  x: number,
  z: number,
  angle = 0,
  layer?: LevelLayer,
) {
  state.mapId = mapId;
  state.layer = layer ?? (mapId === 'bart-car' ? 'train' : 'street');
  state.px = x;
  state.pz = z;
  state.angle = angle;
  state.py = footElevation(state) + 1.65;
  state.trainBoarding = false;
  state.trainBoardAnim = 0;
  state.trainBoardFade = 0;
  state.trainBoardDoorOpen = 0;
  if (mapId === '16th-plaza') resetZombies(state);
}

/** World floor height (meters) at player xz in the active layer. */
export function footElevation(state: Pick<GameState, 'mapId' | 'layer' | 'px' | 'pz'>): number {
  if (state.mapId === 'bart-car' || state.layer === 'train') return -13.5;
  return sampleGroundY(state as GameState);
}

export function resetGame(rt: GameRuntime, seed: number, fastTime: boolean) {
  rt.state = createInitialState(seed, fastTime);
  rt.input.fastTime = fastTime;
  rt.zombieBumpCooldown = 0;
  rt.lastTodPeriod = periodIndex(todPeriod(rt.state.timeOfDay));
}

function trackTimeOfDay(rt: GameRuntime, dt: number) {
  const st = rt.state;
  const rate = rt.input.fastTime ? 0.08 : 0.002;
  st.timeOfDay += dt * rate * rt.timeScale;
  while (st.timeOfDay > 1) st.timeOfDay -= 1;
  const period = periodIndex(todPeriod(st.timeOfDay));
  if (period !== rt.lastTodPeriod) {
    rt.lastTodPeriod = period;
    const { tick, ts } = eventContext();
    emit({
      type: 'time_of_day_changed',
      tick,
      ts,
      period: todPeriod(st.timeOfDay),
    });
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
    const { tick, ts } = eventContext();
    emit({ type: state.transitMapOpen ? 'map_opened' : 'map_closed', tick, ts });
    input.mapToggle = false;
  }

  trackTimeOfDay(rt, dt);

  if (state.transitMapOpen) return;

  if (state.messageUntil > 0) state.messageUntil -= scaledDt;

  const now = clock(rt);
  const stunned = now < state.stunUntil;

  checkFareGate(rt);

  if (state.trainBoarding) {
    tickTrainBoarding(rt, scaledDt);
  } else if (!stunned && state.mapId === '16th-plaza') {
    // Positive turn = look right (matches mouse: angle -= movementX).
    state.angle = normalizeAngle(state.angle - input.turn * TURN_SPEED * scaledDt);
    const fx = Math.cos(state.angle);
    const fz = Math.sin(state.angle);
    // Camera-right in world XZ (Babylon LH Y-up aim at px+cos, pz+sin).
    const rx = fz;
    const rz = -fx;
    const runMult = input.run ? RUN_SPEED_MULT : 1;
    const spd = MOVE_SPEED * scaledDt * runMult;
    const nx = state.px + fx * input.moveF * spd + rx * input.moveS * spd;
    const nz = state.pz + fz * input.moveF * spd + rz * input.moveS * spd;
    const stepDist = Math.hypot(nx - state.px, nz - state.pz);
    const maxSubstep = MOVE_SPEED * scaledDt * 0.55;
    const substeps = Math.max(1, Math.ceil(stepDist / maxSubstep));
    let px = state.px;
    let pz = state.pz;
    for (let i = 1; i <= substeps; i++) {
      const t = i / substeps;
      const tx = state.px + (nx - state.px) * t;
      const tz = state.pz + (nz - state.pz) * t;
      const slid = pushXZ(px, pz, tx, tz);
      px = slid.x;
      pz = slid.z;
    }
    state.px = px;
    state.pz = pz;
    const level = getActiveLevel();
    const footY = state.py - 1.65;
    const onPlazaDeck = isOnPlazaDeck(level, state.px, state.pz, state.layer, footY);
    const portal = findPortalTransition(
      level,
      state.layer,
      state.px,
      state.pz,
      onPlazaDeck,
    );
    if (portal) {
      const fromLayer = state.layer;
      state.layer = portal.toLayer;
      const { tick, ts } = eventContext();
      emit({
        type: 'portal_crossed',
        tick,
        ts,
        portalId: portal.id,
        fromLayer,
        toLayer: portal.toLayer,
        x: Number(state.px.toFixed(2)),
        z: Number(state.pz.toFixed(2)),
      });
    }
    state.py = footElevation(state) + 1.65;
    if (state.layer === 'street') {
      updateZombies(rt, scaledDt, now, pushXZ);
    }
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

function checkFareGate(rt: GameRuntime) {
  const st = rt.state;
  if (st.mapId !== '16th-plaza' || st.fareGatePassed) return;
  const g = MISSION16_FARE_GATE;
  if (
    st.px >= g.minX &&
    st.px <= g.maxX &&
    st.pz >= g.minZ &&
    st.pz <= g.maxZ &&
    st.collect.tickets > 0
  ) {
    st.fareGatePassed = true;
    const { tick, ts } = eventContext();
    emit({ type: 'fare_gate_passed', tick, ts });
    st.message = 'Fare gate — tap accepted.';
    st.messageUntil = 3;
  }
}

function isOnPlazaDeck(
  level: ReturnType<typeof getActiveLevel>,
  px: number,
  pz: number,
  layer: LevelLayer,
  footY: number,
): boolean {
  const deckLayer: LevelLayer = layer === 'mezz' ? 'street' : layer;
  const deck = samplePlazaDeckY(level, px, pz, deckLayer);
  if (deck === null) return false;
  const tread = sampleTreadFloorY(level, px, pz, deckLayer);
  if (footY >= deck - 0.25) return true;
  return tread < deck - 0.4 && footY >= -0.05;
}

function sampleGroundY(state: GameState): number {
  const level = getActiveLevel();
  const layer = state.layer;
  const tread = sampleTreadFloorY(level, state.px, state.pz, layer);
  const deck = samplePlazaDeckY(level, state.px, state.pz, layer);
  const foot = state.py - 1.65;
  if (deck !== null) {
    if (foot >= deck - 0.25) return deck;
    if (tread < deck - 0.4 && foot >= -0.05) return deck;
  }
  return tread;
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
      const { tick, ts } = eventContext();
      emit({ type: 'zombie_bump', tick, ts, zombieId: z.id });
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
        const { tick, ts } = eventContext();
        emit({
          type: 'collectible_picked',
          tick,
          ts,
          id: c.id,
          kind: c.kind,
        });
        emit({ type: 'hud_message', tick, ts, text: state.message });
        return;
      }
    }
    if (
      (state.layer === 'platform' && state.pz > -14 && state.pz < 36 && Math.abs(state.px) < 4.5) ||
      (state.pz < -6 && state.pz > -14 && Math.abs(state.px) < 3)
    ) {
      boardTrain(rt);
      return;
    }
  }
}

const BOARD_DOOR_OPEN_SEC = 0.24;
const BOARD_WALK_SEC = 0.56;
const BOARD_TOTAL_SEC = 0.80;
const BOARD_DOOR_X = 4.9;
const BOARD_DOOR_Z = 10.75;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function boardTrain(rt: GameRuntime) {
  const state = rt.state;
  if (state.trainBoarding || state.trainRiding) return;
  state.trainBoarding = true;
  state.trainBoardAnim = 0;
  state.trainBoardFade = 0;
  state.trainBoardDoorOpen = 0.12;
  state.trainBoardStartX = state.px;
  state.trainBoardStartZ = state.pz;
  state.trainBoardStartYaw = state.angle;
  state.message = 'BART doors opening — stepping aboard...';
  state.messageUntil = 3;
}

function completeBoardTrain(rt: GameRuntime) {
  const state = rt.state;
  teleport(state, 'bart-car', 5.6, -4.0, Math.PI / 2, 'train');
  state.trainBoarding = true;
  state.trainBoardFade = 1;
  state.trainBoardDoorOpen = 1;
  state.trainRiding = true;
  state.trainDoorsClosed = false;
  state.trainProgress = 0;
  state.trainArrived = false;
  state.phase = 'train';
  state.message = 'On BART toward 24th St. Doors closing — enjoy the ride.';
  state.messageUntil = 6;
  const { tick, ts } = eventContext();
  emit({ type: 'boarded_train', tick, ts });
  emit({ type: 'hud_message', tick, ts, text: state.message });
  state.trainDoorAnim = 0;
}

function tickTrainBoarding(rt: GameRuntime, dt: number) {
  const state = rt.state;
  if (!state.trainBoarding) return;
  state.trainBoardAnim += dt;
  const t = state.trainBoardAnim;

  if (state.mapId === '16th-plaza') {
    // Beat 1 (0..0.24s): doors slide open while camera faces the open doorway.
    // Beat 2 (0.24..0.56s): walk smoothly through the open door into the lit train alcove + quick fade.
    state.trainBoardDoorOpen = 0.12 + 0.88 * smoothstep(0, BOARD_DOOR_OPEN_SEC + 0.12, t);
    const targetYaw = Math.atan2(BOARD_DOOR_Z - state.trainBoardStartZ, BOARD_DOOR_X - state.trainBoardStartX);
    const yawDelta = normalizeAngle(targetYaw - state.trainBoardStartYaw);
    const turnK = smoothstep(0, BOARD_DOOR_OPEN_SEC + 0.08, t);
    state.angle = normalizeAngle(state.trainBoardStartYaw + yawDelta * turnK);

    const walkK = smoothstep(BOARD_DOOR_OPEN_SEC * 0.65, BOARD_WALK_SEC, t);
    state.px = state.trainBoardStartX + (BOARD_DOOR_X - state.trainBoardStartX) * walkK;
    state.pz = state.trainBoardStartZ + (BOARD_DOOR_Z - state.trainBoardStartZ) * walkK;
    state.py = -13.5 + 1.65;

    state.trainBoardFade = smoothstep(BOARD_WALK_SEC - 0.14, BOARD_WALK_SEC, t);

    if (t >= BOARD_WALK_SEC) {
      completeBoardTrain(rt);
      state.trainBoardAnim = t;
    }
    return;
  }

  // Beat 3 (0.56..0.80s): quick fade-in inside the BART car interior.
  state.trainBoardFade = 1 - smoothstep(BOARD_WALK_SEC, BOARD_TOTAL_SEC, t);
  if (t >= BOARD_TOTAL_SEC) {
    state.trainBoarding = false;
    state.trainBoardFade = 0;
    state.trainBoardDoorOpen = 1;
  }
}

function tickTrainDoors(state: GameState, dt: number) {
  if (!state.trainRiding || state.trainDoorsClosed) return;
  state.trainDoorAnim += dt;
  if (state.trainDoorAnim >= 0.9 && !state.trainDoorsClosed) {
    state.trainDoorsClosed = true;
    const { tick, ts } = eventContext();
    emit({ type: 'doors_closed', tick, ts });
    emit({ type: 'ride_started', tick, ts });
  }
}

function updateTrainRide(rt: GameRuntime, dt: number) {
  const state = rt.state;
  if (!state.trainDoorsClosed) return;
  state.trainProgress += dt / rt.trainRideSeconds;
  if (state.trainProgress >= 1 && !state.trainArrived) {
    state.trainArrived = true;
    const { tick, ts } = eventContext();
    emit({ type: 'ride_arrived', tick, ts, destination: '24th_st' });
    state.message = 'Arrival at 24th St — stubbed for this slice.';
    state.messageUntil = 5;
    emit({ type: 'hud_message', tick, ts, text: state.message });
  }
}

function tryPhoto(rt: GameRuntime) {
  const state = rt.state;
  if (state.mapId !== '16th-plaza') {
    const { tick, ts } = eventContext();
    emit({ type: 'photo_blocked', tick, ts, reason: 'wrong_zone' });
    state.message = 'Nothing to photograph here.';
    state.messageUntil = 2;
    return;
  }
  const mural = state.collectibles.find((c) => c.id === 'mural');
  if (!mural) return;
  const dx = mural.x - state.px;
  const dz = mural.z - state.pz;
  const d = Math.hypot(dx, dz);
  if (d > 0.05) {
    state.angle = Math.atan2(dz, dx);
  }
  const fx = Math.cos(state.angle);
  const fz = Math.sin(state.angle);
  const dot = d > 0.01 ? (fx * dx + fz * dz) / d : 1;
  const maxPhotoDist = mural.id === 'mural' ? INTERACT_DIST * 2.8 : INTERACT_DIST * 1.5;
  if (d > maxPhotoDist || dot < 0.35) {
    const { tick, ts } = eventContext();
    emit({ type: 'photo_blocked', tick, ts, reason: 'not_in_frame' });
    state.message = 'Mural not in frame. Step closer on Bartlett Alley.';
    state.messageUntil = 3;
    return;
  }
  if (!mural.taken) {
    mural.taken = true;
    state.collect.photos.push('mural');
    const { tick, ts } = eventContext();
    emit({ type: 'photo_taken', tick, ts, subject: 'mural' });
    if (!state.missionDone) {
      state.missionDone = true;
      state.phase = 'missionComplete';
      emit({
        type: 'mission_updated',
        tick,
        ts,
        done: true,
        phase: state.phase,
      });
    }
    state.message = 'Mural captured!';
    emit({ type: 'hud_message', tick, ts, text: state.message });
    state.messageUntil = 4;
  }
}