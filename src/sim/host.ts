import { pushCircle } from '../world/collision.ts';
import { ensureMission16Colliders } from '../world/level16.ts';
import { getActiveLevel } from '../../levels/registry.ts';
import { isOnPlazaDeck } from '../game/plazaDeck.ts';
import { sampleCeilY, sampleTreadFloorY } from '../level/query.ts';
import { nearestBlockingWallDistance } from '../level/raycast.ts';
import { isLevelMeshVisible, sectorVisibilityBounds } from '../level/visibility.ts';
import type { LevelLayer } from '../level/layers.ts';
import { createInitialState, type GameState } from '../game/state.ts';
import type { GameRuntime, GameInput } from '../game/runtime.ts';
import { updateGame, teleport as simTeleport, resetGame, normalizeAngle } from '../game/update.ts';
import { getSeed, setSeed } from '../game/rng.ts';
import { emit, clearEvents, eventsSnapshot } from '../events/bus.ts';
import type { AreaName, SimEvent } from '../events/catalog.ts';
import { setEventContext } from '../events/context.ts';
import { SimClock } from './clock.ts';
import { RUN_SPEED_MULT } from '../config.ts';
import { SIM_DT } from './constants.ts';
import { insideNavVolume, primaryAreaAt } from './areas.ts';
import { getWaypoint, shortestPath, WAYPOINTS } from './waypoints.ts';
import { periodIndex, todPeriod } from '../game/tod.ts';

export interface SimHostOptions {
  seed?: number;
  fastTime?: boolean;
}

export class SimHost {
  readonly clock = new SimClock();
  rt: GameRuntime;
  private currentArea: AreaName | null = null;
  private walkPlan: { path: string[]; index: number } | null = null;
  private stuckTicks = 0;
  private progressX = 0;
  private progressZ = 0;

  constructor(opts: SimHostOptions = {}) {
    ensureMission16Colliders();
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
        run: false,
        interact: false,
        photo: false,
        mapToggle: false,
        fastTime,
      },
      timeScale: 1,
      trainRideSeconds: 7,
      lastTodPeriod: periodIndex(todPeriod(state.timeOfDay)),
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
    const st = this.rt.state;
    const onDeck =
      st.mapId === '16th-plaza' &&
      isOnPlazaDeck(getActiveLevel(), nx, nz, st.layer, st.py - 1.65);
    return pushCircle(px, pz, nx, nz, 0.35, st.layer, { skipSubterranean: onDeck });
  }

  reset(seed = 42, fastTime = this.rt.input.fastTime) {
    clearEvents();
    this.clock.setTick(0);
    resetGame(this.rt, seed, fastTime);
    this.rt.harnessClock = 0;
    this.currentArea = null;
    this.walkPlan = null;
    this.pitStepEmitted = false;
    this.lastFloorY = 0;
    this.entranceStairMin = Infinity;
    this.entranceStairSamples = 0;
    this.entranceStairEmitted = false;
    this.platformStairMin = Infinity;
    this.platformStairSamples = 0;
    this.platformStairEmitted = false;
    this.visibilityOkTargets.clear();
    setEventContext(this.clock.tick, this.clock.time);
    emit(this.ev({ type: 'mission_started' }));
    this.syncArea(this.rt.state);
  }

  setSeed(seed: number) {
    setSeed(seed);
    this.reset(seed);
  }

  teleportAreaOrPos(
    target: AreaName | { x: number; z: number; yaw?: number; layer?: LevelLayer },
    yaw = 0,
  ) {
    if (typeof target === 'string') {
      const spots: Record<AreaName, { x: number; z: number; yaw: number; layer: LevelLayer }> = {
        street_mission: { x: -11, z: 22, yaw: -Math.PI / 2, layer: 'street' },
        plaza_16th: { x: 18, z: 20, yaw: Math.PI * 0.75, layer: 'street' },
        stairs_16th: { x: -33.5, z: -29, yaw: 0, layer: 'street' },
        concourse_16th: { x: 0, z: -16, yaw: Math.PI / 2, layer: 'mezz' },
        platform_16th: { x: 0, z: -8, yaw: Math.PI / 2, layer: 'platform' },
        train_car: { x: 5.6, z: -4, yaw: Math.PI / 2 - 0.08, layer: 'train' },
        nav_volume: { x: 0, z: 0, yaw: 0, layer: 'street' },
      };
      const s = spots[target];
      this.teleportXYZ(s.x, s.z, s.yaw, target === 'train_car' ? 'bart-car' : '16th-plaza', s.layer);
      return;
    }
    this.teleportXYZ(target.x, target.z, target.yaw ?? yaw, '16th-plaza', target.layer);
  }

  teleportXYZ(
    x: number,
    z: number,
    yaw = 0,
    mapId: GameState['mapId'] = '16th-plaza',
    layer?: LevelLayer,
  ) {
    simTeleport(this.rt.state, mapId, x, z, yaw, layer);
    if (mapId === 'bart-car') {
      const wasRiding = this.rt.state.trainRiding;
      this.rt.state.trainRiding = true;
      this.rt.state.trainDoorsClosed = true;
      this.rt.state.trainProgress = 0.35;
      if (!wasRiding) {
        emit(this.ev({ type: 'boarded_train' }));
        emit(this.ev({ type: 'doors_closed' }));
        emit(this.ev({ type: 'ride_started' }));
      }
    }
    this.rt.harnessClock = this.clock.time * 1000;
    this.syncArea(this.rt.state);
  }

  setInput(partial: Partial<GameInput>) {
    Object.assign(this.rt.input, partial);
  }

  /** Assert last movement/turn input block moved along expected camera axis (for movement_axes scenario). */
  assertInputAxes(input: Pick<GameInput, 'moveF' | 'moveS' | 'turn'>, start: { px: number; pz: number; angle: number }) {
    const st = this.rt.state;
  const dx = st.px - start.px;
  const dz = st.pz - start.pz;
  const da = normalizeAngle(st.angle - start.angle);
  const yaw = start.angle;
  const minMove = 0.35;

    const along = (wx: number, wz: number) => dx * wx + dz * wz;

    if (input.turn > 0.5) {
      if (da < -0.12) {
        emit(
          this.ev({
            type: 'turn_axis_ok',
            direction: 'right',
            deltaYaw: Number(da.toFixed(4)),
          }),
        );
      } else {
        emit(
          this.ev({
            type: 'turn_axis_fail',
            direction: 'right',
            deltaYaw: Number(da.toFixed(4)),
            reason: 'expected negative deltaYaw (turn right)',
          }),
        );
      }
      return;
    }
    if (input.turn < -0.5) {
      if (da > 0.12) {
        emit(
          this.ev({
            type: 'turn_axis_ok',
            direction: 'left',
            deltaYaw: Number(da.toFixed(4)),
          }),
        );
      } else {
        emit(
          this.ev({
            type: 'turn_axis_fail',
            direction: 'left',
            deltaYaw: Number(da.toFixed(4)),
            reason: 'expected positive deltaYaw (turn left)',
          }),
        );
      }
      return;
    }

    const fx = Math.cos(yaw);
    const fz = Math.sin(yaw);
    const rx = fz;
    const rz = -fx;

    type MoveAxis = 'forward' | 'back' | 'strafe_right' | 'strafe_left';
    let axis: MoveAxis | null = null;
    let expected = 0;
    if (input.moveF > 0.5) {
      axis = 'forward';
      expected = along(fx, fz);
    } else if (input.moveF < -0.5) {
      axis = 'back';
      expected = along(-fx, -fz);
    } else if (input.moveS > 0.5) {
      axis = 'strafe_right';
      expected = along(rx, rz);
    } else if (input.moveS < -0.5) {
      axis = 'strafe_left';
      expected = along(-rx, -rz);
    }
    if (!axis) return;

    if (expected >= minMove) {
      emit(
        this.ev({
          type: 'move_axis_ok',
          axis,
          dx: Number(dx.toFixed(3)),
          dz: Number(dz.toFixed(3)),
          yaw: Number(yaw.toFixed(4)),
        }),
      );
    } else {
      emit(
        this.ev({
          type: 'move_axis_fail',
          axis,
          dx: Number(dx.toFixed(3)),
          dz: Number(dz.toFixed(3)),
          yaw: Number(yaw.toFixed(4)),
          reason: `expected movement >= ${minMove}m along ${axis}`,
        }),
      );
    }
  }

  /** Compare walk vs run forward distance over the same tick count (run_speed scenario). */
  assertRunSpeed(ticks: number) {
    const start = { px: this.rt.state.px, pz: this.rt.state.pz, angle: this.rt.state.angle };

    this.setInput({ moveF: 1, moveS: 0, turn: 0, run: false });
    for (let i = 0; i < ticks; i++) this.tickOnce();
    const walkDist = Math.hypot(this.rt.state.px - start.px, this.rt.state.pz - start.pz);

    simTeleport(this.rt.state, '16th-plaza', start.px, start.pz, start.angle, 'street');

    this.setInput({ moveF: 1, moveS: 0, turn: 0, run: true });
    for (let i = 0; i < ticks; i++) this.tickOnce();
    const runDist = Math.hypot(this.rt.state.px - start.px, this.rt.state.pz - start.pz);

    this.setInput({ moveF: 0, moveS: 0, turn: 0, run: false });

    const ratio = walkDist > 1e-6 ? runDist / walkDist : 0;
    const lo = RUN_SPEED_MULT * 0.92;
    const hi = RUN_SPEED_MULT * 1.08;
    if (walkDist >= 0.5 && ratio >= lo && ratio <= hi) {
      emit(
        this.ev({
          type: 'run_speed_ok',
          ticks,
          walkDist: Number(walkDist.toFixed(4)),
          runDist: Number(runDist.toFixed(4)),
          ratio: Number(ratio.toFixed(4)),
        }),
      );
    } else {
      emit(
        this.ev({
          type: 'run_speed_fail',
          ticks,
          walkDist: Number(walkDist.toFixed(4)),
          runDist: Number(runDist.toFixed(4)),
          ratio: Number(ratio.toFixed(4)),
          reason:
            walkDist < 0.5
              ? 'walk distance too short'
              : `ratio ${ratio.toFixed(3)} not in [${lo.toFixed(2)}, ${hi.toFixed(2)}]`,
        }),
      );
    }
  }

  action(name: 'interact' | 'photo' | 'toggleMap') {
    if (name === 'interact') this.rt.input.interact = true;
    if (name === 'photo') this.rt.input.photo = true;
    if (name === 'toggleMap') this.rt.input.mapToggle = true;
  }

  setTimeOfDay(t: number) {
    this.rt.state.timeOfDay = ((t % 1) + 1) % 1;
    this.rt.lastTodPeriod = periodIndex(todPeriod(this.rt.state.timeOfDay));
  }

  setTimeScale(scale: number) {
    this.rt.timeScale = Math.max(0, scale);
  }

  setTrainRideSeconds(sec: number) {
    this.rt.trainRideSeconds = Math.max(0.5, sec);
  }

  walkTo(waypointId: string) {
    const start = closestWaypoint(this.rt.state.px, this.rt.state.pz, this.rt.state.layer);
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
    this.detectNearWall();
    this.detectCeilingClearance(before);
    this.detectVisibility();
    this.detectStairs(after);
    this.syncArea(this.rt.state);
    this.detectFareBypass(after);
    this.detectMovement(after);
    this.detectStuck(after);
    this.clock.advance();
  }

  private detectFareBypass(after: PlayerSnap) {
    const st = this.rt.state;
    if (st.mapId !== '16th-plaza' || st.layer !== 'mezz' || st.fareGatePassed) return;
  // NE landing / connector must not walk south into unpaid-paid boundary without the fare gate lobby.
    if (
      after.px >= 6.8 &&
      after.px <= 14.5 &&
      after.pz < 18 &&
      after.pz > -22
    ) {
      emit(
        this.ev({
          type: 'error',
          code: 'fare_bypass_paid_hall',
          message: `unpaid NE path entered paid concourse at ${after.px.toFixed(2)},${after.pz.toFixed(2)}`,
        }),
      );
    }
  }

  private detectStuck(after: PlayerSnap) {
    if (this.walkPlan) {
      this.stuckTicks = 0;
      this.progressX = after.px;
      this.progressZ = after.pz;
      return;
    }
    const intent = this.rt.input.moveF > 0.05;
    if (!intent) {
      this.stuckTicks = 0;
      this.progressX = after.px;
      this.progressZ = after.pz;
      return;
    }
    const moved = Math.hypot(after.px - this.progressX, after.pz - this.progressZ);
    if (moved < 0.04) this.stuckTicks++;
    else {
      this.stuckTicks = 0;
      this.progressX = after.px;
      this.progressZ = after.pz;
    }
    if (this.stuckTicks >= 240) {
      emit(
        this.ev({
          type: 'error',
          code: 'stuck',
          message: `no progress at ${after.px.toFixed(2)},${after.pz.toFixed(2)} for ${this.stuckTicks} ticks`,
        }),
      );
      this.walkPlan = null;
      this.rt.input.moveF = 0;
      this.stuckTicks = 0;
    }
  }

  private applyWalkPlan() {
    if (!this.walkPlan) return;
    const plan = this.walkPlan;
    const targetId = plan.path[plan.index];
    const wp = getWaypoint(targetId);
    const st = this.rt.state;
    const d = Math.hypot(wp.x - st.px, wp.z - st.pz);
    if (d < 1.35) {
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
    // Positive turn input = rotate right; angle -= turn * speed.
    this.rt.input.turn = Math.max(-1, Math.min(1, -diff * 3));
    this.rt.input.moveF = Math.abs(diff) < 0.75 ? 1 : 0.2;
  }

  private syncArea(state: GameState) {
    const area = primaryAreaAt(state.px, state.pz, state.mapId, state.layer);
    if (this.currentArea && this.currentArea !== area) {
      emit(this.ev({ type: 'left_area', area: this.currentArea }));
      emit(this.ev({ type: 'entered_area', area }));
      if (
        !this.pitStepEmitted &&
        (area === 'concourse_16th' || area === 'stairs_16th' || area === 'platform_16th')
      ) {
        this.pitStepEmitted = true;
        emit(this.ev({ type: 'stairs_step', step: 1, z: state.pz }));
      }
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

  private detectNearWall() {
    const st = this.rt.state;
    if (st.mapId !== '16th-plaza' || st.trainBoarding) return;
    const d = nearestBlockingWallDistance(getActiveLevel(), st.px, st.pz, st.angle, 0.5, st.layer);
    if (d !== null && d < 0.5) {
      emit(
        this.ev({
          type: 'near_wall',
          distance: Number(d.toFixed(3)),
          x: Number(st.px.toFixed(2)),
          z: Number(st.pz.toFixed(2)),
          yaw: Number(st.angle.toFixed(3)),
          layer: st.layer,
        }),
      );
    }
  }

  private entranceStairMin = Infinity;
  private entranceStairSamples = 0;
  private entranceStairEmitted = false;
  private platformStairMin = Infinity;
  private platformStairSamples = 0;
  private platformStairEmitted = false;

  private detectCeilingClearance(before: PlayerSnap) {
    const st = this.rt.state;
    if (st.mapId !== '16th-plaza') return;
    const level = getActiveLevel();
    const ceilHere = sampleCeilY(level, st.px, st.pz, st.layer);
    const ceilAhead = sampleCeilY(
      level,
      st.px + Math.cos(st.angle) * 0.35,
      st.pz + Math.sin(st.angle) * 0.35,
      st.layer,
    );
    const ceilY = Math.min(ceilHere, ceilAhead);
    const clearance = ceilY - st.py;

    if (Number.isFinite(clearance) && clearance < 0.6) {
      emit(
        this.ev({
          type: 'low_ceiling',
          clearance: Number(clearance.toFixed(3)),
          ceilY: Number(ceilY.toFixed(3)),
          eyeY: Number(st.py.toFixed(3)),
          x: Number(st.px.toFixed(2)),
          z: Number(st.pz.toFixed(2)),
          layer: st.layer,
        }),
      );
    }

    const onEntranceStairs =
      st.layer === 'street' && st.px >= -33 && st.px <= -15 && st.pz >= -33 && st.pz <= -24;
    if (onEntranceStairs && Number.isFinite(clearance)) {
      this.entranceStairMin = Math.min(this.entranceStairMin, clearance);
      this.entranceStairSamples++;
    }
    if (
      !this.entranceStairEmitted &&
      before.layer === 'street' &&
      st.layer === 'mezz' &&
      this.entranceStairSamples > 0
    ) {
      if (Number.isFinite(clearance)) {
        this.entranceStairMin = Math.min(this.entranceStairMin, clearance);
        this.entranceStairSamples++;
      }
      this.entranceStairEmitted = true;
      emit(
        this.ev({
          type: 'stair_clearance',
          path: 'entrance_stairs',
          minClearance: Number(this.entranceStairMin.toFixed(3)),
          samples: this.entranceStairSamples,
          x: Number(st.px.toFixed(2)),
          z: Number(st.pz.toFixed(2)),
          layer: st.layer,
        }),
      );
    }

    const onPlatformStairs =
      st.layer === 'mezz' && st.pz >= -2.0 && st.pz <= 8.0 && Math.abs(st.px) <= 2.2;
    if (onPlatformStairs && Number.isFinite(clearance)) {
      this.platformStairMin = Math.min(this.platformStairMin, clearance);
      this.platformStairSamples++;
    }
    if (
      !this.platformStairEmitted &&
      before.layer === 'mezz' &&
      st.layer === 'platform' &&
      this.platformStairSamples > 0
    ) {
      if (Number.isFinite(clearance)) {
        this.platformStairMin = Math.min(this.platformStairMin, clearance);
        this.platformStairSamples++;
      }
      this.platformStairEmitted = true;
      emit(
        this.ev({
          type: 'stair_clearance',
          path: 'platform_stairs',
          minClearance: Number(this.platformStairMin.toFixed(3)),
          samples: this.platformStairSamples,
          x: Number(st.px.toFixed(2)),
          z: Number(st.pz.toFixed(2)),
          layer: st.layer,
        }),
      );
    }
  }

  private visibilityOkTargets = new Set<'ne_pit' | 'sw_pit' | 'platform_opening'>();

  private detectVisibility() {
    const st = this.rt.state;
    if (st.mapId !== '16th-plaza') return;
    const level = getActiveLevel();
    const map = level.map;

    const boxInView = (
      minX: number,
      maxX: number,
      minZ: number,
      maxZ: number,
      maxDist: number,
    ): boolean => {
      const cx = Math.max(minX, Math.min(maxX, st.px));
      const cz = Math.max(minZ, Math.min(maxZ, st.pz));
      const dist = Math.hypot(cx - st.px, cz - st.pz);
      if (dist > maxDist) return false;
      const samples: Array<[number, number]> = [
        [(minX + maxX) * 0.5, (minZ + maxZ) * 0.5],
        [minX, minZ],
        [maxX, minZ],
        [minX, maxZ],
        [maxX, maxZ],
        [(minX + maxX) * 0.5, minZ],
        [(minX + maxX) * 0.5, maxZ],
        [minX, (minZ + maxZ) * 0.5],
        [maxX, (minZ + maxZ) * 0.5],
      ];
      for (const [tx, tz] of samples) {
        const d = Math.hypot(tx - st.px, tz - st.pz);
        if (d < 0.25 || d > maxDist + 6) continue;
        const ang = Math.atan2(tz - st.pz, tx - st.px);
        if (Math.abs(normalizeAngle(ang - st.angle)) <= 0.65) return true;
      }
      return false;
    };

    const verifyTarget = (
      target: 'ne_pit' | 'sw_pit' | 'platform_opening',
      sectorIds: string[],
      requireDeckIds: string[],
    ) => {
      let failed = false;
      let checked = 0;
      for (const id of sectorIds) {
        const sec = map.sectors.find((s) => s.id === id);
        if (!sec) continue;
        checked++;
        const bounds = sectorVisibilityBounds(map, sec);
        if (!isLevelMeshVisible(bounds, st)) {
          failed = true;
          emit(
            this.ev({
              type: 'culled_in_view',
              target,
              mesh: id,
              reason: 'layer_culled',
              x: Number(st.px.toFixed(2)),
              z: Number(st.pz.toFixed(2)),
              yaw: Number(st.angle.toFixed(3)),
              layer: st.layer,
            }),
          );
        }
      }
      for (const id of requireDeckIds) {
        const sec = map.sectors.find((s) => s.id === id);
        if (!sec) continue;
        checked++;
        if (sec.deckY === undefined || !sec.deckTex) {
          failed = true;
          emit(
            this.ev({
              type: 'culled_in_view',
              target,
              mesh: `${id}_deck`,
              reason: 'missing_plaza_roof_deck',
              x: Number(st.px.toFixed(2)),
              z: Number(st.pz.toFixed(2)),
              yaw: Number(st.angle.toFixed(3)),
              layer: st.layer,
            }),
          );
        }
      }
      if (!failed && checked > 0 && !this.visibilityOkTargets.has(target)) {
        this.visibilityOkTargets.add(target);
        emit(
          this.ev({
            type: 'visibility_ok',
            target,
            checked,
            x: Number(st.px.toFixed(2)),
            z: Number(st.pz.toFixed(2)),
            layer: st.layer,
          }),
        );
      }
    };

    if (st.layer === 'street') {
      if (boxInView(21, 34, 18, 27, 26)) {
        verifyTarget(
          'ne_pit',
          [
            'ne_pit_st1_0',
            'ne_pit_st1_3',
            'ne_pit_st1_5',
            'ne_tunnel_0',
            'ne_tunnel_5',
            'ne_tunnel_9',
            'ne_plaza_cov_s',
          ],
          ['ne_tunnel_0', 'ne_tunnel_4', 'ne_tunnel_9'],
        );
      }
      if (boxInView(-33, -15, -33, -24, 28)) {
        const swRequired = ['sw_pit_0', 'sw_pit_4', 'sw_pit_7', 'sw_tunnel_0', 'sw_tunnel_5'];
        if (st.px >= -46 && st.px <= -8 && st.pz >= -44 && st.pz <= -8) {
          swRequired.push('mezz_sw_portal_c', 'mezz_sw_entry', 'mezz_sw_east', 'mezz_sw_mural', 'mezz_sw_hall');
        }
        verifyTarget(
          'sw_pit',
          swRequired,
          ['sw_tunnel_0', 'sw_tunnel_2', 'sw_tunnel_5'],
        );
      }
    } else if (st.layer === 'mezz') {
      if (st.pz >= -21 && st.pz <= 6.0 && boxInView(-1.9, 1.9, -2.0, 8.0, 28)) {
        verifyTarget(
          'platform_opening',
          [
            'plat_north_1',
            'plat_north_1b',
            'plat_edge_w',
            'plat_edge_e',
            'track_w',
            'train_shell_s',
            'train_door_open',
            'train_shell_n',
          ],
          [],
        );
        // Sightline guard from platform stair top/descent: platform ceiling must stay high enough so platform, sign & train are visible ahead.
        if (st.pz >= -3.5 && st.pz <= 5.5 && Math.abs(st.px) <= 1.9) {
          const exitCeil = sampleCeilY(level, 0, 6.5, 'platform');
          if (exitCeil < -8.8) {
            emit(
              this.ev({
                type: 'culled_in_view',
                target: 'platform_opening',
                mesh: 'plat_stair_exit_ceil',
                reason: 'low_platform_ceil_blocks_sightline',
                x: Number(st.px.toFixed(2)),
                z: Number(st.pz.toFixed(2)),
                yaw: Number(st.angle.toFixed(3)),
                layer: st.layer,
              }),
            );
          }
        }
      }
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

  private lastFloorY = 0;
  private pitStepEmitted = false;

  private detectStairs(after: PlayerSnap) {
    if (after.mapId !== '16th-plaza') return;
    const fy = sampleTreadFloorY(getActiveLevel(), after.px, after.pz, this.rt.state.layer);
    if (!this.pitStepEmitted && fy < -1.5 && this.lastFloorY > -1.5) {
      this.pitStepEmitted = true;
      emit(this.ev({ type: 'stairs_step', step: 1, z: after.pz }));
    } else if (this.lastFloorY - fy > 0.15) {
      const step = Math.max(1, Math.round(-fy * 2));
      emit(this.ev({ type: 'stairs_step', step, z: after.pz }));
    }
    this.lastFloorY = fy;
  }

  private lastEmitPx = NaN;
  private lastEmitPz = NaN;

  private detectMovement(after: PlayerSnap) {
    const moved = Math.hypot(after.px - this.lastEmitPx, after.pz - this.lastEmitPz);
    if (Number.isFinite(this.lastEmitPx) && moved < 0.02 && after.angle === this.lastEmitAngle) return;
    this.lastEmitPx = after.px;
    this.lastEmitPz = after.pz;
    this.lastEmitAngle = after.angle;
    emit(
      this.ev({
        type: 'player_moved',
        x: after.px,
        z: after.pz,
        yaw: after.angle,
      }),
    );
  }

  private lastEmitAngle = 0;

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
      layer: s.layer,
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

type PlayerSnap = {
  px: number;
  pz: number;
  angle: number;
  mapId: GameState['mapId'];
  layer: GameState['layer'];
};

function snapshotPlayer(s: GameState): PlayerSnap {
  return { px: s.px, pz: s.pz, angle: s.angle, mapId: s.mapId, layer: s.layer };
}

function waypointLayer(w: { area: string }): import('../level/layers.ts').LevelLayer {
  if (w.area === 'concourse_16th') return 'mezz';
  if (w.area === 'platform_16th' || w.area === 'train_car') return 'platform';
  return 'street';
}

function closestWaypoint(px: number, pz: number, layer: import('../level/layers.ts').LevelLayer) {
  const sameLayer = WAYPOINTS.filter((w) => waypointLayer(w) === layer);
  const pool = sameLayer.length ? sameLayer : WAYPOINTS;
  let best = pool[0]!.id;
  let d = Infinity;
  for (const w of pool) {
    const h = Math.hypot(w.x - px, w.z - pz);
    if (h < d) {
      d = h;
      best = w.id;
    }
  }
  return best;
}