import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Vector3, Color3, Color4 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { buildMission16World } from '../world/buildMission16.ts';
import { PLATFORM_Z_MIN } from '../world/level16.ts';
import { pushCircle } from '../world/collision.ts';
import { spriteTexture } from '../textures/sprites.ts';
import { makeZombieFrames } from '../textures/sprites.ts';
import { attachPalettePostProcess } from '../render/palettePostProcess.ts';
import type { GameState } from '../game/state.ts';
import {
  SECTOR_BRIGHTNESS,
  distanceLightBand,
  sectorAt,
  todLighting,
  type SectorId,
} from '../render/sectors.ts';
import { applyDoomBrightness } from '../render/doomMaterial.ts';

export interface GameScene {
  engine: Engine;
  scene: Scene;
  camera: UniversalCamera;
  world: ReturnType<typeof buildMission16World>;
  zombieMeshes: Mesh[];
  zombieFrames: Texture[];
  clipperMesh: Mesh | null;
  syncFromState: (state: GameState) => void;
  pushPlayer: (px: number, pz: number, nx: number, nz: number) => { x: number; z: number };
  applyPlayPal: (rgb: Uint8Array) => void;
}

const EYE = 1.65;

function meshWorldXZ(m: Mesh): { x: number; z: number } {
  const p = m.absolutePosition;
  return { x: p.x, z: p.z };
}

function applySectorLight(
  px: number,
  pz: number,
  mat: StandardMaterial,
  sector: SectorId,
  meshX: number,
  meshZ: number,
  todGlobal: number,
) {
  const dist = Math.hypot(meshX - px, meshZ - pz);
  const band = distanceLightBand(dist);
  const level = SECTOR_BRIGHTNESS[sector] * band * todGlobal;
  applyDoomBrightness(mat, level);
}

export function createGameScene(canvas: HTMLCanvasElement): GameScene {
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: false,
    antialias: false,
  });
  engine.setHardwareScalingLevel(1);

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.42, 0.52, 0.72, 1);
  scene.collisionsEnabled = true;
  scene.gravity = new Vector3(0, -0.4, 0);
  scene.fogMode = Scene.FOGMODE_NONE;

  const world = buildMission16World(scene);

  const camera = new UniversalCamera('playerCam', new Vector3(-11, EYE, 22), scene);
  camera.minZ = 0.05;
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

  const clipperTex = spriteTexture(scene, 'clipper_card', 'clipperTex');
  const clipperMesh = MeshBuilder.CreatePlane('clipper', { width: 0.45, height: 0.32 }, scene);
  clipperMesh.billboardMode = Mesh.BILLBOARDMODE_Y;
  const clipMat = new StandardMaterial('clipMat', scene);
  clipMat.disableLighting = true;
  clipMat.emissiveTexture = clipperTex;
  clipMat.diffuseColor = Color3.Black();
  clipMat.specularColor = Color3.Black();
  clipMat.useAlphaFromDiffuseTexture = true;
  clipMat.backFaceCulling = false;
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

  function syncFromState(state: GameState) {
    const tod = todLighting(state.timeOfDay);
    scene.clearColor = new Color4(tod.sky[0], tod.sky[1], tod.sky[2], 1);
    const skyMat = world.skyDome.material as StandardMaterial;
    skyMat.emissiveColor.set(
      tod.sky[0] * 0.92 + tod.fog[0] * 0.08,
      tod.sky[1] * 0.92 + tod.fog[1] * 0.08,
      tod.sky[2] * 0.92 + tod.fog[2] * 0.08,
    );
    world.skyDome.isVisible = state.mapId === '16th-plaza' && state.py > -1.5;

    const px = state.px;
    const pz = state.pz;
    const py = state.py;

    aimHorizontal(px, py, pz, state.angle);

    const playerSector = state.mapId === 'bart-car' ? 'train' : sectorAt(px, pz);

    for (const mesh of world.litMeshes) {
      if (!mesh.material) continue;
      const sector = (mesh.metadata?.sector as SectorId) ?? playerSector;
      const { x, z } = meshWorldXZ(mesh);
      applySectorLight(px, pz, mesh.material as StandardMaterial, sector, x, z, tod.global);
    }

    world.tunnelLights.forEach((bulb) => {
      const mat = bulb.material as StandardMaterial;
      const { x, z } = meshWorldXZ(bulb);
      applySectorLight(px, pz, mat, 'tunnel', x, z, tod.global * 1.15);
    });

    while (zombieMeshes.length < state.zombies.length) {
      const zm = MeshBuilder.CreatePlane(`z${zombieMeshes.length}`, { width: 0.9, height: 1.35 }, scene);
      zm.billboardMode = Mesh.BILLBOARDMODE_Y;
      zm.material = new StandardMaterial(`zm${zombieMeshes.length}`, scene);
      const zmat = zm.material as StandardMaterial;
      zmat.disableLighting = true;
      zmat.specularColor = Color3.Black();
      zmat.diffuseColor = Color3.Black();
      zmat.useAlphaFromDiffuseTexture = true;
      zmat.backFaceCulling = false;
      zombieMeshes.push(zm);
    }
    state.zombies.forEach((z, i) => {
      const zm = zombieMeshes[i];
      zm.position.set(z.x, 0.85, z.z);
      zm.isVisible = state.mapId === '16th-plaza';
      const mat = zm.material as StandardMaterial;
      mat.emissiveTexture = zombieFrames[z.frame];
      applySectorLight(px, pz, mat, 'plaza', z.x, z.z, tod.global);
    });

    world.propBillboards.forEach((p) => {
      p.mesh.isVisible = state.mapId === '16th-plaza';
      const m = p.mesh.material as StandardMaterial;
      m.metadata = { ...(m.metadata ?? {}), baseTint: [1, 1, 1] };
      applySectorLight(px, pz, m, p.sector, p.x, p.z, tod.global);
    });

    const clipper = state.collectibles.find((c) => c.id === 'clipper');
    clipperMesh.isVisible = !!(clipper && !clipper.taken && state.mapId === '16th-plaza');
    if (clipper && !clipper.taken) {
      clipperMesh.position.set(clipper.x, 1.1, clipper.z);
      applySectorLight(px, pz, clipMat, 'plaza', clipper.x, clipper.z, tod.global);
    }

    const inCar = state.mapId === 'bart-car';
    const onPlatform = state.mapId === '16th-plaza' && pz > PLATFORM_Z_MIN - 2 && pz < 8;
    const ride = state.trainRiding && inCar;
    world.trainRoot.setEnabled(true);
    world.trainRoot.getChildMeshes().forEach((m) => {
      const ext = m.name === 'trainSide' || m.name === 'trainFront';
      const interior =
        m.name.startsWith('car') || m.name === 'carFloor' || m.name === 'carCeil' || m.name.startsWith('carWall');
      const door = m.name.startsWith('door');
      if (inCar) m.isVisible = interior || door;
      else m.isVisible = ext || door;
    });
    if (!inCar) {
      world.trainRoot.position.set(0, -13.5, onPlatform ? -7.2 : -9);
    }
    world.doorPanels.forEach((d, i) => {
      d.scaling.x = state.trainDoorsClosed ? 0.15 : 1;
      d.position.x = (i === 0 ? -1.55 : 1.55) * (state.trainDoorsClosed ? 0.3 : 1);
    });
    if (ride && state.trainDoorsClosed) {
      world.trainRoot.rotation.z = Math.sin(state.trainProgress * 40) * 0.04;
      world.tunnelLights.forEach((t, i) => {
        t.position.z = -26 - i * 4 - state.trainProgress * 30;
      });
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
    syncFromState,
    pushPlayer,
    applyPlayPal,
  };
}