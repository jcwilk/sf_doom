import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Vector3, Color4 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { buildMission16World } from '../world/buildFromSectorLevel.ts';
import { pushCircle } from '../world/collision.ts';
import {
  makeSpriteMaterial,
  makeZombieFrames,
  SPRITE_SIZES,
  spriteTexture,
} from '../textures/sprites.ts';
import { attachPalettePostProcess } from '../render/palettePostProcess.ts';
import type { GameState } from '../game/state.ts';
import { todPeriod } from '../game/tod.ts';
import {
  SECTOR_BRIGHTNESS,
  distanceLightBand,
  sectorAt,
  todLighting,
  type SectorId,
} from '../render/sectors.ts';
import { applyDoomBrightness } from '../render/doomMaterial.ts';
import type { LevelMeshMeta } from '../level/buildMeshes.ts';
import { isLevelMeshVisible, isLevelPropVisible } from '../level/visibility.ts';
import { getActiveLevel, isTestboxLevel } from '../../levels/registry.ts';
import { sampleFloorY } from '../level/query.ts';
import { installDrawCallCounter, type DrawCallCounter } from '../render/drawCallCounter.ts';
import type { MeshMergeStats } from '../level/mergeStaticMeshes.ts';

export interface FramePerf {
  fps: number;
  frameMs: number;
  drawCalls: number;
  activeMeshes: number;
  totalVertices: number;
  renderWidth: number;
  renderHeight: number;
}

export interface RenderProbe extends FramePerf {
  canvasWidth: number;
  canvasHeight: number;
  visibleLitMeshes: number;
}

export interface GameScene {
  engine: Engine;
  scene: Scene;
  camera: UniversalCamera;
  world: ReturnType<typeof buildMission16World>;
  zombieMeshes: Mesh[];
  zombieFrames: Texture[];
  clipperMesh: Mesh | null;
  meshMergeStats: MeshMergeStats;
  drawCounter: DrawCallCounter;
  syncFromState: (state: GameState) => void;
  renderFrame: (state: GameState) => FramePerf;
  readRenderProbe: (state: GameState) => RenderProbe;
  readFramePerf: () => FramePerf;
  countVisibleLitMeshes: (state: GameState) => number;
  pushPlayer: (px: number, pz: number, nx: number, nz: number) => { x: number; z: number };
  applyPlayPal: (rgb: Uint8Array) => void;
}

const EYE = 1.65;

function meshDistanceXZ(m: Mesh, px: number, pz: number): number {
  const meta = m.metadata as Partial<LevelMeshMeta> | undefined;
  if (
    meta &&
    typeof meta.minX === 'number' &&
    typeof meta.maxX === 'number' &&
    typeof meta.minZ === 'number' &&
    typeof meta.maxZ === 'number'
  ) {
    const cx = Math.max(meta.minX, Math.min(meta.maxX, px));
    const cz = Math.max(meta.minZ, Math.min(meta.maxZ, pz));
    return Math.hypot(cx - px, cz - pz);
  }
  if (meta && typeof meta.centerX === 'number' && typeof meta.centerZ === 'number') {
    return Math.hypot(meta.centerX - px, meta.centerZ - pz);
  }
  const p = m.absolutePosition;
  return Math.hypot(p.x - px, p.z - pz);
}

function applySectorLightDist(
  dist: number,
  mat: StandardMaterial,
  sector: SectorId,
  todGlobal: number,
  sectorLight = 1,
) {
  const band = distanceLightBand(dist);
  const underground =
    sector === 'concourse' || sector === 'platform' || sector === 'tunnel' || sector === 'train';
  const envMul = underground ? 0.98 : todGlobal;
  const level = SECTOR_BRIGHTNESS[sector] * sectorLight * band * envMul;
  applyDoomBrightness(mat, level);
}

function applySectorLight(
  px: number,
  pz: number,
  mat: StandardMaterial,
  sector: SectorId,
  meshX: number,
  meshZ: number,
  todGlobal: number,
  sectorLight = 1,
) {
  applySectorLightDist(Math.hypot(meshX - px, meshZ - pz), mat, sector, todGlobal, sectorLight);
}

function isMeshVisible(
  meta: Partial<LevelMeshMeta> | undefined,
  state: GameState,
  inCar: boolean,
): boolean {
  return isLevelMeshVisible(meta, state, inCar);
}

function isPropVisible(
  propLayer: import('../level/layers.ts').LevelLayer,
  propZ: number,
  state: GameState,
  inCar: boolean,
): boolean {
  return isLevelPropVisible(propLayer, propZ, state, inCar);
}

export function createGameScene(canvas: HTMLCanvasElement): GameScene {
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: false,
    antialias: false,
    adaptToDeviceRatio: false,
  });
  engine.setHardwareScalingLevel(1);
  const gl =
    canvas.getContext('webgl2', { preserveDrawingBuffer: true }) ??
    canvas.getContext('webgl', { preserveDrawingBuffer: true });
  let stubFrameDraws = 0;
  const drawCounter: DrawCallCounter = gl
    ? installDrawCallCounter(gl as WebGLRenderingContext)
    : {
        get frameDrawCalls() {
          return stubFrameDraws;
        },
        get totalDrawCalls() {
          return stubFrameDraws;
        },
        resetFrame() {
          stubFrameDraws = 0;
        },
      };

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.56, 0.6, 1.0, 1);
  scene.collisionsEnabled = true;
  scene.gravity = new Vector3(0, -0.4, 0);
  scene.fogMode = Scene.FOGMODE_NONE;

  const world = buildMission16World(scene);

  const camera = new UniversalCamera('playerCam', new Vector3(-11, EYE, 22), scene);
  camera.minZ = 0.05;
  camera.maxZ = 900;
  camera.fov = 1.05;
  camera.checkCollisions = false;
  camera.applyGravity = false;
  camera.inputs.clear();

  let paletteAttached = false;
  const applyPlayPal = (rgb: Uint8Array) => {
    if (paletteAttached) return;
    attachPalettePostProcess(camera, scene, rgb);
    paletteAttached = true;
  };

  const zombieFrames = makeZombieFrames(scene);
  const zombieMeshes: Mesh[] = [];

  const [cw, ch] = SPRITE_SIZES.clipper_card;
  const clipperTex = spriteTexture(scene, 'clipper_card', 'clipperTex');
  const clipperMesh = MeshBuilder.CreatePlane('clipper', { width: cw, height: ch }, scene);
  clipperMesh.billboardMode = Mesh.BILLBOARDMODE_Y;
  const clipMat = makeSpriteMaterial(scene, 'clipMat', clipperTex);
  clipperMesh.material = clipMat;

  function pushPlayer(px: number, pz: number, nx: number, nz: number) {
    return pushCircle(px, pz, nx, nz, 0.35);
  }

  function aimHorizontal(cx: number, cy: number, cz: number, angle: number) {
    camera.position.set(cx, cy, cz);
    const tx = cx + Math.cos(angle);
    const tz = cz + Math.sin(angle);
    camera.setTarget(new Vector3(tx, cy, tz));
    camera.rotation.x = 0;
    camera.rotation.z = 0;
  }

  let lastSkyPeriod = '';
  let lastViewerSig = '';
  let lastTodGlobal = -1;

  function countVisibleLitMeshes(state: GameState) {
    const inCar = state.mapId === 'bart-car' || state.layer === 'train';
    let n = 0;
    for (const mesh of world.litMeshes) {
      const meta = mesh.metadata as Partial<LevelMeshMeta> | undefined;
      if (isMeshVisible(meta, state, inCar) && mesh.isEnabled()) n++;
    }
    return n;
  }

  function readFramePerf(): FramePerf {
    const activeList = scene.getActiveMeshes();
    let totalVertices = 0;
    for (let i = 0; i < activeList.length; i++) {
      totalVertices += activeList.data[i]!.getTotalVertices();
    }
    const fps = engine.getFps();
    const frameMs = engine.getDeltaTime() || (fps > 0 ? 1000 / fps : 0);
    return {
      fps,
      frameMs,
      drawCalls: drawCounter.frameDrawCalls,
      activeMeshes: activeList.length,
      totalVertices,
      renderWidth: engine.getRenderWidth(),
      renderHeight: engine.getRenderHeight(),
    };
  }

  function readRenderProbe(state: GameState): RenderProbe {
    return {
      ...readFramePerf(),
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      visibleLitMeshes: countVisibleLitMeshes(state),
    };
  }

  function renderFrame(state: GameState): FramePerf {
    drawCounter.resetFrame();
    syncFromState(state);
    scene.render();
    return readFramePerf();
  }

  function syncFromState(state: GameState) {
    const tod = todLighting(state.timeOfDay);
    const period = todPeriod(state.timeOfDay);
    const inCar = state.mapId === 'bart-car' || state.layer === 'train';
    const onStreet = !inCar && state.layer === 'street';
    const testbox = isTestboxLevel();

    if (onStreet) {
      scene.clearColor = new Color4(tod.sky[0], tod.sky[1], tod.sky[2], 1);
      if (lastSkyPeriod !== period) {
        const skyMat = world.skyDome.material as StandardMaterial;
        skyMat.diffuseTexture = world.skyTextures[period];
        lastSkyPeriod = period;
      }
      world.skyDome.isVisible = true;
    } else {
      scene.clearColor = new Color4(0.04, 0.04, 0.06, 1);
      world.skyDome.isVisible = false;
    }

    const px = state.px;
    const pz = state.pz;
    const py = state.py;
    aimHorizontal(px, py, pz, state.angle);

    const playerSector = inCar ? 'train' : sectorAt(px, pz);
    const viewerSig = `${state.layer}:${inCar ? 1 : 0}:${Math.floor(px * 2)}:${Math.floor(pz * 2)}`;
    const lightingStale = Math.abs(tod.global - lastTodGlobal) > 0.002;
    const visibilityStale = viewerSig !== lastViewerSig;

    for (const mesh of world.litMeshes) {
      const meta = mesh.metadata as Partial<LevelMeshMeta> | undefined;
      if (visibilityStale) {
        mesh.isVisible = isMeshVisible(meta, state, inCar);
      }
      if (!mesh.isVisible || !mesh.material) continue;
      if (!lightingStale && !visibilityStale) continue;
      const sector = meta?.sector ?? playerSector;
      const dist = meshDistanceXZ(mesh, px, pz);
      const mat = mesh.material as StandardMaterial;
      const band = distanceLightBand(dist);
      const underground =
        sector === 'concourse' || sector === 'platform' || sector === 'tunnel' || sector === 'train';
      const envMul = underground ? 0.98 : tod.global;
      const level = SECTOR_BRIGHTNESS[sector] * (meta?.sectorLight ?? 1) * band * envMul;
      const brightKey = Math.round(level * 128);
      const metaAny = mat.metadata as { brightKey?: number } | undefined;
      if (metaAny?.brightKey === brightKey) continue;
      mat.metadata = { ...(mat.metadata ?? {}), brightKey };
      applySectorLightDist(dist, mat, sector, tod.global, meta?.sectorLight ?? 1);
    }
    if (visibilityStale) lastViewerSig = viewerSig;
    if (lightingStale) lastTodGlobal = tod.global;

    const [zw, zh] = SPRITE_SIZES.zombie_a;
    while (zombieMeshes.length < state.zombies.length) {
      const zm = MeshBuilder.CreatePlane(`z${zombieMeshes.length}`, { width: zw, height: zh }, scene);
      zm.billboardMode = Mesh.BILLBOARDMODE_Y;
      zm.material = makeSpriteMaterial(scene, `zm${zombieMeshes.length}`, zombieFrames[0]!);
      zombieMeshes.push(zm);
    }
    const level = getActiveLevel();
    state.zombies.forEach((z, i) => {
      const zm = zombieMeshes[i]!;
      const fy = sampleFloorY(level, z.x, z.z, 'street', 0.15);
      zm.position.set(z.x, fy + zh * 0.5, z.z);
      zm.isVisible = onStreet && !testbox;
      if (!zm.isVisible) return;
      const mat = zm.material as StandardMaterial;
      mat.diffuseTexture = zombieFrames[z.frame]!;
      applySectorLight(px, pz, mat, 'plaza', z.x, z.z, tod.global);
    });

    world.propBillboards.forEach((p) => {
      const visible = !testbox && isPropVisible(p.layer, p.z, state, inCar);
      p.mesh.isVisible = visible;
      if (!visible) return;
      const m = p.mesh.material as StandardMaterial;
      m.metadata = { ...(m.metadata ?? {}), baseTint: [1, 1, 1] };
      applySectorLight(px, pz, m, p.sector, p.x, p.z, tod.global);
    });

    const clipper = state.collectibles.find((c) => c.id === 'clipper');
    clipperMesh.isVisible = !!(clipper && !clipper.taken && onStreet && !testbox);
    if (clipper && !clipper.taken && clipperMesh.isVisible) {
      const fy = sampleFloorY(level, clipper.x, clipper.z, 'street');
      clipperMesh.position.set(clipper.x, fy + 0.9, clipper.z);
      applySectorLight(px, pz, clipMat, 'plaza', clipper.x, clipper.z, tod.global);
    }

    if (inCar && state.trainRiding && state.trainDoorsClosed) {
      camera.rotation.z = Math.sin(state.trainProgress * 40) * 0.03;
    } else {
      camera.rotation.z = 0;
    }
  }

  return {
    engine,
    scene,
    camera,
    world,
    zombieMeshes,
    zombieFrames,
    clipperMesh,
    meshMergeStats: world.meshMergeStats,
    drawCounter,
    syncFromState,
    renderFrame,
    readRenderProbe,
    readFramePerf,
    countVisibleLitMeshes,
    pushPlayer,
    applyPlayPal,
  };
}
