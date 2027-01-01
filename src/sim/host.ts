import { pushCircle } from '../world/collision.ts';
import { createInitialState, type GameState } from '../game/state.ts';
import type { GameRuntime, GameInput } from '../game/runtime.ts';
import { updateGame, teleport as simTeleport, resetGame, normalizeAngle } from '../game/update.ts';
import { getSeed, setSeed } from '../game/rng.ts';
import { emit, clearEvents, eventsSnapshot } from '../events/bus.ts';
import type { AreaName, SimEvent } from '../events/catalog.ts';
import { setEventContext } from '../events/context.ts';
import { SimClock } from './clock.ts';
import { SIM_DT } from './constants.ts';
import { insideNavVolume, primaryAreaAt } from './areas.ts';
import { getWaypoint, shortestPath, WAYPOINTS } from './waypoints.ts';

export interface SimHostOptions {
  seed?: number;
  fastTime?: boolean;
}

export class SimHost {
  readonly clock = new SimClock();
  rt: GameRuntime;
  private currentArea: AreaName | null = null;
  private lastStairStep = -1;
  private lastMoveEmitTick = -999;
  private walkPlan: { path: string[]; index: number } | null = null;

  constructor(opts: SimHostOptions = {}) {
    const seed = opts.seed ?? 42;
    const fastTime = opts.fastTime ?? true;
    setSeed(seed);
    const state = createInitialState(seed, fastTime);
    this.rt = {
      state,
      input: {
        moveF: 0,
        moveS: 0,
        turn: 0,
        interact: false,
        photo: false,
        mapToggle: false,
        fastTime,
      },
      timeScale: 1,
      trainRideSeconds: 7,
      lastTodBucket: Math.floor(state.timeOfDay * 24),
      zombieBumpCooldown: 0,
      harnessClock: 0,
    };
    setEventContext(this.clock.tick, this.clock.time);
    emit({ type: 'mission_started', tick: this.clock.tick, ts: this.clock.time });
    emit({ type: 'hud_message', tick: this.clock.tick, ts: this.clock.time, text: state.message });
    this.syncArea(this.rt.state);
  }

  private ev<OmitTick extends Omit<SimEvent, 'tick' | 'ts'>>(partial: OmitTick): SimEvent {
    return { tick: this.clock.tick, ts: this.clock.time, ...partial } as SimEvent;
  }

  private pushPlayer(px: number, pz: number, nx: number, nz: number) {
    return pushCircle(px, pz, nx, nz, 0.35);
  }

  reset(seed = 42, fastTime = this.rt.input.fastTime) {
    clearEvents();
    this.clock.setTick(0);
    resetGame(this.rt, seed, fastTime);
    this.rt.harnessClock = 0;
    this.currentArea = null;
    this.lastStairStep = -1;
    this.walkPlan = null;
    setEventContext(this.clock.tick, this.clock.time);
    emit(this.ev({ type: 'mission_started' }));
    this.syncArea(this.rt.state);
  }

  setSeed(seed: number) {
    setSeed(seed);
    this.reset(seed);
  }

  teleportAreaOrPos(
    target: AreaName | { x: number; z: number; yaw?: number },
    yaw = 0,
  ) {
    if (typeof target === 'string') {
      const spots: Record<AreaName, { x: number; z: number; yaw: number }> = {
        street_mission: { x: -10, z: 18, yaw: -Math.PI / 2 },
        plaza_16th: { x: -10, z: 14, yaw: -Math.PI / 2 },
        stairs_16th: { x: -7.5, z: -8, yaw: -Math.PI / 2 },
        concourse_16th: { x: 0, z: -12, yaw: -Math.PI / 2 },
        platform_16th: { x: 0, z: -17, yaw: Math.PI / 2 },
        train_car: { x: 0, z: 0, yaw: Math.PI },
        nav_volume: { x: 0, z: 0, yaw: 0 },
      };
      const s = spots[target];
      this.teleportXYZ(s.x, s.z, s.yaw, target === 'train_car' ? 'bart-car' : '16th-plaza');
      return;
    }
    this.teleportXYZ(target.x, target.z, target.yaw ?? yaw);
  }

  teleportXYZ(x: number, z: number, yaw = 0, mapId: GameState['mapId'] = '16th-plaza') {
    simTeleport(this.rt.state, mapId, x, z, yaw);
    if (mapId === 'bart-car') {
      this.rt.state.trainRiding = true;
      this.rt.state.trainDoorsClosed = true;
      this.rt.state.trainProgress = 0.35;
    }
    this.rt.harnessClock = this.clock.time * 1000;
    this.syncArea(this.rt.state);
  }

  setInput(partial: Partial<GameInput>) {
    Object.assign(this.rt.input, partial);
  }

  action(name: 'interact' | 'photo' | 'toggleMap') {
    if (name === 'interact') this.rt.input.interact = true;
    if (name === 'photo') this.rt.input.photo = true;
    if (name === 'toggleMap') this.rt.input.mapToggle = true;
  }

  setTimeOfDay(t: number) {
    this.rt.state.timeOfDay = ((t % 1) + 1) % 1;
    this.rt.lastTodBucket = Math.floor(this.rt.state.timeOfDay * 24);
  }

  setTimeScale(scale: number) {
    this.rt.timeScale = Math.max(0, scale);
  }

  setTrainRideSeconds(sec: number) {
    this.rt.trainRideSeconds = Math.max(0.5, sec);
  }

  walkTo(waypointId: string) {
    const start = closestWaypoint(this.rt.state.px, this.rt.state.pz);
    this.walkPlan = { path: shortestPath(start, waypointId), index: 0 };
  }

  isWalkingActive() {
    return this.walkPlan !== null;
  }

  tick(n = 1) {
    for (let i = 0; i < n; i++) this.tickOnce();
  }

  tickOnce() {
    setEventContext(this.clock.tick, this.clock.time);
    this.applyWalkPlan();
    const before = snapshotPlayer(this.rt.state);
    this.rt.harnessClock = this.clock.time * 1000;
    updateGame(this.rt, SIM_DT, this.pushPlayer.bind(this));
    const after = snapshotPlayer(this.rt.state);
    this.detectCollision(before, after);
    this.detectStairs(after);
    this.syncArea(this.rt.state);
    this.detectMovement(after);
    this.clock.advance();
  }

  private applyWalkPlan() {
    if (!this.walkPlan) return;
    const plan = this.walkPlan;
    const targetId = plan.path[plan.index];
    const wp = getWaypoint(targetId);
    const st = this.rt.state;
    const d = Math.hypot(wp.x - st.px, wp.z - st.pz);
    if (d < 0.55) {
      plan.index++;
      if (plan.index >= plan.path.length) {
        this.walkPlan = null;
        this.rt.input.moveF = 0;
        this.rt.input.turn = 0;
        return;
      }
    }
    const next = getWaypoint(plan.path[plan.index]);
    const desired = Math.atan2(next.z - st.pz, next.x - st.px);
    const diff = normalizeAngle(desired - st.angle);
    this.rt.input.turn = Math.max(-1, Math.min(1, diff * 3));
    this.rt.input.moveF = Math.abs(diff) < 0.45 ? 1 : 0;
  }

  private syncArea(state: GameState) {
    const area = primaryAreaAt(state.px, state.pz, state.mapId);
    if (this.currentArea && this.currentArea !== area) {
      emit(this.ev({ type: 'left_area', area: this.currentArea }));
      emit(this.ev({ type: 'entered_area', area }));
    } else if (!this.currentArea) {
      emit(this.ev({ type: 'entered_area', area }));
    }
    this.currentArea = area;
    if (!insideNavVolume(state.px, state.pz) && state.mapId === '16th-plaza') {
      emit(
        this.ev({
          type: 'error',
          code: 'out_of_bounds',
          message: `player left nav volume at ${state.px.toFixed(2)},${state.pz.toFixed(2)}`,
        }),
      );
    }
  }

  private detectCollision(before: PlayerSnap, after: PlayerSnap) {
    const intent = Math.hypot(
      this.rt.input.moveF * Math.cos(this.rt.state.angle),
      this.rt.input.moveF * Math.sin(this.rt.state.angle),
    );
    const moved = Math.hypot(after.px - before.px, after.pz - before.pz);
    if (this.rt.input.moveF > 0.1 && intent > 0 && moved < SIM_DT * 0.35) {
      emit(this.ev({ type: 'collision', x: after.px, z: after.pz }));
    }
  }

  private detectStairs(after: PlayerSnap) {
    if (after.mapId !== '16th-plaza') return;
    const step =
      after.pz < -4 && after.pz > -14 && Math.abs(after.px) < 9
        ? Math.floor((-after.pz - 4) / 1)
        : after.pz <= -14
          ? 10
          : 0;
    if (step !== this.lastStairStep && step > 0) {
      emit(this.ev({ type: 'stairs_step', step, z: after.pz }));
    }
    this.lastStairStep = step;
  }

  private detectMovement(after: PlayerSnap) {
    if (this.clock.tick - this.lastMoveEmitTick < 15) return;
    this.lastMoveEmitTick = this.clock.tick;
    emit(
      this.ev({
        type: 'player_moved',
        x: after.px,
        z: after.pz,
        yaw: after.angle,
      }),
    );
  }

  getState() {
    const s = this.rt.state;
    return {
      tick: this.clock.tick,
      time: this.clock.time,
      seed: getSeed(),
      mapId: s.mapId,
      area: this.currentArea,
      px: s.px,
      pz: s.pz,
      py: s.py,
      yaw: s.angle,
      inventory: { tickets: s.collect.tickets, photos: [...s.collect.photos] },
      mission: { done: s.missionDone, phase: s.phase },
      train: {
        riding: s.trainRiding,
        doorsClosed: s.trainDoorsClosed,
        progress: s.trainProgress,
        arrived: s.trainArrived,
      },
      timeOfDay: s.timeOfDay,
      transitMapOpen: s.transitMapOpen,
      zombies: s.zombies.map((z) => ({ id: z.id, x: z.x, z: z.z })),
      collectibles: s.collectibles.map((c) => ({ id: c.id, taken: c.taken })),
    };
  }

  runUntil(predicate: (events: readonly SimEvent[]) => boolean, maxTicks: number) {
    for (let i = 0; i < maxTicks; i++) {
      this.tickOnce();
      if (predicate(eventsSnapshot())) return true;
    }
    return false;
  }
}

type PlayerSnap = { px: number; pz: number; angle: number; mapId: GameState['mapId'] };

function snapshotPlayer(s: GameState): PlayerSnap {
  return { px: s.px, pz: s.pz, angle: s.angle, mapId: s.mapId };
}

function closestWaypoint(px: number, pz: number) {
  let best = WAYPOINTS[0].id;
  let d = Infinity;
  for (const w of WAYPOINTS) {
    const h = Math.hypot(w.x - px, w.z - pz);
    if (h < d) {
      d = h;
      best = w.id;
    }
  }
  return best;
}