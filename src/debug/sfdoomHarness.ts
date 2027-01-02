import { FRAME_H, STATUS_H, VIEW_H, VIEW_W } from '../config.ts';
import type { MapZone } from '../config.ts';
import type { AreaName, SimEvent, SimEventType } from '../events/catalog.ts';
import {
  clearEvents,
  eventsSnapshot,
  getEvents,
  getSimEvents,
  addEventSink,
  type GameEventName,
} from '../game/events.ts';
import type { GameRuntime } from '../game/runtime.ts';
import {
  activePhoneRect,
  layoutMessageLines,
  hudMessageFont,
  messageBarRect,
  rectsIntersect,
  MESSAGE_BAR_W,
} from '../hud/drawHud.ts';
import { Vector3 } from '@babylonjs/core/Maths/math';
import type { GameScene } from '../babylon/scene.ts';
import { SimHost } from '../sim/host.ts';
import { getActiveLevel } from '../../levels/registry.ts';
import { pickSightline } from '../level/sightlinePick.ts';
import { getScenario } from '../../scenarios/registry.ts';
import type { ScenarioDef } from '../../scenarios/types.ts';
import { executeScenarioStep } from '../sim/scenarioStep.ts';
import { SIM_DT } from '../sim/constants.ts';

export interface SfDoomPublicState {
  tick: number;
  mapId: string;
  area: AreaName | null;
  px: number;
  py: number;
  pz: number;
  angle: number;
  missionDone: boolean;
  trainArrived: boolean;
  trainProgress: number;
  transitMapOpen: boolean;
  timeOfDay: number;
  collect: { tickets: number; photos: string[] };
  phase: string;
}

export interface LayoutMetrics {
  viewportW: number;
  viewportH: number;
  frameW: number;
  frameH: number;
  hudW: number;
  hudH: number;
  scale: number;
  fillRatio: number;
  overflowsViewport: boolean;
  gameHidden: boolean;
  startHidden: boolean;
  statusBarSample: [number, number, number, number];
}

export interface SfDoomApi {
  ready: boolean;
  seed: number;
  events: readonly SimEvent[];
  setSeed: (n: number) => void;
  getEvents: () => GameEventName[];
  getStructuredEvents: () => SimEvent[];
  clearEvents: () => void;
  getState: () => SfDoomPublicState;
  reset: (seed?: number) => void;
  load: (scenarioName: string | ScenarioDef) => ScenarioRunSummary;
  dismissStart: () => void;
  setAutoLoop: (enabled: boolean) => void;
  teleport: (
    target: AreaName | MapZone | { x: number; z: number; yaw?: number; layer?: import('../level/layers.ts').LevelLayer },
    x?: number,
    y?: number,
    angle?: number,
  ) => void;
  walkTo: (waypointId: string) => void;
  isWalkingActive: () => boolean;
  setTimeScale: (scale: number) => void;
  setTimeOfDay: (t: number) => void;
  setTrainRideSeconds: (sec: number) => void;
  tick: (nOrDt: number) => void;
  tickWalk: (maxTicks: number) => boolean;
  runUntil: (predicate: (events: readonly SimEvent[]) => boolean, maxTicks: number) => boolean;
  advanceHarnessClock: (sec: number) => void;
  action: (name: 'interact' | 'photo' | 'toggleMap') => void;
  setInput: (partial: Partial<GameRuntime['input']>) => void;
  setAngle: (rad: number) => void;
  setYaw: (rad: number) => void;
  setMessage: (text: string, seconds?: number) => void;
  expectEvent: (type: SimEventType) => boolean;
  waitForEvent: (event: GameEventName, timeoutMs?: number) => Promise<boolean>;
  getLayoutMetrics: () => LayoutMetrics;
  getOverlayLayout: () => {
    message: ReturnType<typeof messageBarRect>;
    phone: ReturnType<typeof activePhoneRect>;
    intersects: boolean;
  };
  getMessageLayout: () => { fits: boolean; lines: string[]; message: string };
  sampleHudPixel: (x: number, y: number) => [number, number, number, number];
  getRenderProbe: () => import('../babylon/scene.ts').RenderProbe;
  sampleRenderFrames: (n: number) => import('../babylon/scene.ts').RenderProbe[];
  geometryProbeAt: (
    pose: { x: number; z: number; yaw: number; layer?: import('../level/layers.ts').LevelLayer },
    samples: Array<{ nx: number; ny: number }>,
  ) => {
    visibleLitMeshes: number;
    portalMeshVisible: boolean;
    solidWallMeshesVisible: number;
    minRgbSum: number;
    renderWidth: number;
    renderHeight: number;
  };
  setViewAngles: (yaw: number, pitch: number) => void;
  geometryPickSightline: (opts: {
    yaw?: number;
    pitch?: number;
    pitchSweep?: number[];
    maxDistance?: number;
  }) => { hit: ReturnType<typeof pickSightline>; pitch: number };
  host: SimHost;
}

export interface ScenarioRunSummary {
  id: string;
  pass: boolean;
  missingEvents: SimEventType[];
  forbiddenSeen: SimEventType[];
  errors: string[];
}

export function installSfDoomHarness(
  host: SimHost,
  gs: GameScene,
  renderAndPaint: () => void,
  dom: {
    hudCanvas: HTMLCanvasElement;
    frame: HTMLElement;
    dismissStart: () => void;
    setAutoLoop?: (enabled: boolean) => void;
  },
): SfDoomApi {
  const syncRender = () => {
    renderAndPaint();
  };

  const eventBuf: SimEvent[] = [];
  addEventSink((line) => {
    try {
      eventBuf.push(JSON.parse(line) as SimEvent);
    } catch {
      /* ignore */
    }
  });
  (window as unknown as { __sfdoomEvents?: SimEvent[] }).__sfdoomEvents = eventBuf;

  return {
    ready: true,
    host,
    get events() {
      return getSimEvents();
    },
    get seed() {
      return host.getState().seed;
    },
    setSeed(n: number) {
      host.setSeed(n);
      syncRender();
    },
    getEvents,
    getStructuredEvents: () => [...getSimEvents()],
    clearEvents,
    getState() {
      const s = host.getState();
      return {
        tick: s.tick,
        mapId: s.mapId,
        area: s.area,
        px: s.px,
        py: s.py,
        pz: s.pz,
        angle: s.yaw,
        missionDone: s.mission.done,
        trainArrived: s.train.arrived,
        trainProgress: s.train.progress,
        transitMapOpen: s.transitMapOpen,
        timeOfDay: s.timeOfDay,
        collect: s.inventory,
        phase: s.mission.phase,
      };
    },
    reset(seed = 42) {
      host.reset(seed, host.rt.input.fastTime);
      syncRender();
    },
    load(scenarioNameOrDef) {
      const def =
        typeof scenarioNameOrDef === 'string'
          ? getScenario(scenarioNameOrDef)
          : scenarioNameOrDef;
      clearEvents();
      host.setSeed(def.seed ?? 42);
      const maxTicks = def.maxTicks ?? 5000;
      const ticksRun = { n: 0 };
      const errors: string[] = [];
      for (const step of def.steps) {
        if (ticksRun.n >= maxTicks) break;
        const err = executeScenarioStep(host, step, maxTicks, ticksRun, syncRender);
        if (err) errors.push(err);
      }
      syncRender();
      const types = eventsSnapshot().map((e) => e.type);
      const missing = def.expectEvents?.filter((t) => !types.includes(t)) ?? [];
      const forbiddenSeen = def.forbidEvents?.filter((t) => types.includes(t)) ?? [];
      return {
        id: def.id,
        pass: missing.length === 0 && forbiddenSeen.length === 0 && errors.length === 0,
        missingEvents: missing,
        forbiddenSeen,
        errors,
      };
    },
    dismissStart() {
      dom.dismissStart();
    },
    setAutoLoop(enabled: boolean) {
      dom.setAutoLoop?.(enabled);
    },
    teleport(target, x?, y?, angle = 0) {
      if (typeof target === 'object' && target !== null && 'x' in target) {
        host.teleportAreaOrPos(target);
      } else if (typeof target === 'string') {
        const areas: AreaName[] = [
          'street_mission',
          'plaza_16th',
          'stairs_16th',
          'concourse_16th',
          'platform_16th',
          'train_car',
          'nav_volume',
        ];
        if (areas.includes(target as AreaName)) {
          host.teleportAreaOrPos(target as AreaName);
        } else if (x !== undefined && y !== undefined) {
          host.teleportXYZ(x, y, angle, target as MapZone);
        }
      }
      syncRender();
    },
    walkTo(waypointId: string) {
      host.walkTo(waypointId);
    },
    isWalkingActive() {
      return host.isWalkingActive();
    },
    setTimeScale(scale: number) {
      host.setTimeScale(scale);
    },
    setTimeOfDay(t: number) {
      host.setTimeOfDay(t);
      syncRender();
    },
    setTrainRideSeconds(sec: number) {
      host.setTrainRideSeconds(sec);
    },
    tick(nOrDt: number) {
      if (nOrDt > 0 && nOrDt < 1) {
        const n = Math.max(1, Math.round(nOrDt / SIM_DT));
        host.tick(n);
      } else {
        host.tick(Math.max(1, Math.round(nOrDt)));
      }
      syncRender();
    },
    tickWalk(maxTicks: number) {
      for (let i = 0; i < maxTicks; i++) {
        if (!host.isWalkingActive()) {
          syncRender();
          return false;
        }
        host.tickOnce();
      }
      syncRender();
      return host.isWalkingActive();
    },
    runUntil(predicate, maxTicks) {
      const ok = host.runUntil(predicate, maxTicks);
      syncRender();
      return ok;
    },
    advanceHarnessClock(sec: number) {
      host.rt.harnessClock += sec * 1000;
    },
    action(name) {
      host.action(name);
      host.tick(3);
      syncRender();
    },
    setInput(partial) {
      host.setInput(partial);
    },
    setAngle(rad: number) {
      host.rt.state.angle = rad;
      syncRender();
    },
    setYaw(rad: number) {
      host.rt.state.angle = rad;
      syncRender();
    },
    setMessage(text: string, seconds = 4) {
      host.rt.state.message = text;
      host.rt.state.messageUntil = seconds;
      syncRender();
    },
    expectEvent(type: SimEventType) {
      return getSimEvents().some((e) => e.type === type);
    },
    waitForEvent(event, timeoutMs = 5000) {
      if (getEvents().includes(event)) return Promise.resolve(true);
      return new Promise((resolve) => {
        const start = performance.now();
        const id = window.setInterval(() => {
          if (getEvents().includes(event)) {
            window.clearInterval(id);
            resolve(true);
          } else if (performance.now() - start > timeoutMs) {
            window.clearInterval(id);
            resolve(false);
          }
        }, 16);
      });
    },
    getLayoutMetrics() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const frameRect = dom.frame.getBoundingClientRect();
      const hudRect = dom.hudCanvas.getBoundingClientRect();
      const gameEl = document.getElementById('game');
      const gameStyle = gameEl ? getComputedStyle(gameEl) : null;
      const hintEl = document.getElementById('click-lock-hint');
      const fw = frameRect?.width ?? 0;
      const fh = frameRect?.height ?? 0;
      const limiting = Math.min(vw, vh);
      const fillRatio = Math.max(fw, fh) / limiting;
      const overflows =
        !!frameRect &&
        (frameRect.right > vw + 1 ||
          frameRect.bottom > vh + 1 ||
          frameRect.left < -1 ||
          frameRect.top < -1);
      const sample = sampleCanvas(dom.hudCanvas, 24, VIEW_H + 11);
      const scale = fw > 0 ? fw / VIEW_W : 1;
      return {
        viewportW: vw,
        viewportH: vh,
        frameW: fw,
        frameH: fh,
        hudW: hudRect?.width ?? 0,
        hudH: hudRect?.height ?? 0,
        scale,
        fillRatio,
        overflowsViewport: overflows,
        gameHidden: gameStyle ? gameStyle.opacity === '0' : false,
        startHidden: hintEl?.classList.contains('hidden') ?? false,
        statusBarSample: sample,
      };
    },
    sampleHudPixel(x, y) {
      return sampleCanvas(dom.hudCanvas, x, y);
    },
    getOverlayLayout() {
      const message = messageBarRect();
      const phone = activePhoneRect(host.rt.state.phoneRaised);
      return { message, phone, intersects: rectsIntersect(message, phone) };
    },
    getMessageLayout() {
      const message = host.rt.state.message;
      const ctx = dom.hudCanvas.getContext('2d');
      if (!ctx) return { fits: true, lines: [], message };
      ctx.font = hudMessageFont();
      const laid = layoutMessageLines((t) => ctx.measureText(t).width, message, MESSAGE_BAR_W);
      return { fits: laid.fits, lines: laid.lines, message };
    },
    getRenderProbe() {
      return gs.readRenderProbe(host.rt.state);
    },
    sampleRenderFrames(n: number) {
      const out: import('../babylon/scene.ts').RenderProbe[] = [];
      for (let i = 0; i < n; i++) {
        syncRender();
        out.push(gs.readRenderProbe(host.rt.state));
      }
      return out;
    },
    setViewAngles(yaw: number, pitch: number) {
      host.rt.state.angle = yaw;
      const st = host.rt.state;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const dx = Math.cos(yaw) * cp;
      const dy = -sp;
      const dz = Math.sin(yaw) * cp;
      gs.camera.position.set(st.px, st.py, st.pz);
      gs.camera.setTarget(new Vector3(st.px + dx, st.py + dy, st.pz + dz));
      syncRender();
    },
    geometryPickSightline(opts) {
      const st = host.rt.state;
      const yaw = opts.yaw ?? st.angle;
      const pitches = opts.pitchSweep?.length
        ? opts.pitchSweep
        : [opts.pitch ?? 0];
      const maxDist = opts.maxDistance ?? 40;
      for (const pitch of pitches) {
        const hit = pickSightline(
          getActiveLevel(),
          st.px,
          st.py,
          st.pz,
          yaw,
          pitch,
          st.layer,
          maxDist,
        );
        if (hit?.sectorId.startsWith('ne_tunnel_') && hit.surface === 'floor') {
          return { hit, pitch };
        }
      }
      return { hit: null, pitch: opts.pitch ?? 0 };
    },
    geometryProbeAt(pose, samples) {
      host.teleportAreaOrPos({
        x: pose.x,
        z: pose.z,
        yaw: pose.yaw,
        layer: pose.layer ?? 'street',
      });
      syncRender();
      const glCanvas = document.getElementById('game') as HTMLCanvasElement | null;
      const state = host.rt.state;
      const visibleLitMeshes = gs.countVisibleLitMeshes(state);
      const portalMeshVisible = gs.scene.meshes.some(
        (m) => m.name.includes('wm_') && m.isEnabled() && m.isVisible,
      );
      let solidWallMeshesVisible = 0;
      for (const m of gs.scene.meshes) {
        if (m.name.startsWith('ws_') && m.isEnabled() && m.isVisible) solidWallMeshesVisible++;
      }
      let minRgbSum = Infinity;
      if (glCanvas) {
        const tmp = document.createElement('canvas');
        const w = glCanvas.width;
        const h = glCanvas.height;
        tmp.width = w;
        tmp.height = h;
        const ctx = tmp.getContext('2d')!;
        ctx.drawImage(glCanvas, 0, 0);
        const data = ctx.getImageData(0, 0, w, h).data;
        for (const s of samples) {
          const px = Math.min(w - 1, Math.max(0, Math.round(s.nx * (w - 1))));
          const py = Math.min(h - 1, Math.max(0, Math.round(s.ny * (h - 1))));
          const idx = (py * w + px) * 4;
          minRgbSum = Math.min(minRgbSum, data[idx]! + data[idx + 1]! + data[idx + 2]!);
        }
      }
      const probe = gs.readRenderProbe(state);
      return {
        visibleLitMeshes,
        portalMeshVisible,
        solidWallMeshesVisible,
        minRgbSum,
        renderWidth: probe.renderWidth,
        renderHeight: probe.renderHeight,
      };
    },
  };
}

function sampleCanvas(
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
): [number, number, number, number] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [0, 0, 0, 0];
  const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
  return [d[0], d[1], d[2], d[3]];
}

export function startMissionEvents() {
  clearEvents();
}

export { VIEW_H, STATUS_H, FRAME_H };