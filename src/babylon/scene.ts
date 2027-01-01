import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Vector3, Color3, Color4 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { buildMission16World } from '../world/buildMission16.ts';
import { clearColliders, pushCircle } from '../world/collision.ts';
import { makeClipperTexture, makeZombieFrames } from '../textures/procedural.ts';
import type { GameState } from '../game/state.ts';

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
}

export function createGameScene(canvas: HTMLCanvasElement): GameScene {
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: false,
    antialias: false,
  });
  engine.setHardwareScalingLevel(1);

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.55, 0.65, 0.85, 1);
  scene.collisionsEnabled = true;
  scene.gravity = new Vector3(0, -0.4, 0);

  clearColliders();
  const world = buildMission16World(scene);

  const camera = new UniversalCamera('playerCam', new Vector3(-10, 1.65, 14), scene);
  camera.minZ = 0.05;
  camera.fov = 1.05;
  camera.checkCollisions = false;
  camera.applyGravity = false;
  camera.ellipsoid = new Vector3(0.35, 0.9, 0.35);
  camera.speed = 0;

  const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0.2), scene);
  hemi.intensity = 0.55;
  hemi.groundColor = new Color3(0.25, 0.22, 0.2);

  const sun = new DirectionalLight('sun', new Vector3(-0.4, -1, -0.25), scene);
  sun.intensity = 0.9;
  const carLight = new PointLight('carLight', new Vector3(0, -7.9, -18), scene);
  carLight.intensity = 0;
  carLight.range = 14;

  const zombieFrames = makeZombieFrames(scene);
  const zombieMeshes: Mesh[] = [];

  const clipperTex = makeClipperTexture(scene);
  const clipperMesh = MeshBuilder.CreatePlane('clipper', { width: 0.35, height: 0.25 }, scene);
  clipperMesh.billboardMode = Mesh.BILLBOARDMODE_ALL;
  const clipMat = new StandardMaterial('clipMat', scene);
  clipMat.diffuseTexture = clipperTex;
  clipMat.emissiveTexture = clipperTex;
  clipMat.useAlphaFromDiffuseTexture = true;
  clipMat.backFaceCulling = false;
  clipperMesh.material = clipMat;

  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.018;
  scene.fogColor = new Color3(0.72, 0.78, 0.9);

  function pushPlayer(px: number, pz: number, nx: number, nz: number) {
    return pushCircle(px, pz, nx, nz, 0.35);
  }

  function syncFromState(state: GameState) {
    if (state.mapId === 'bart-car') {
      camera.position.set(0, -8.2, -18);
      camera.setTarget(new Vector3(0, -8.2, -14));
      scene.fogDensity = 0.022;
    } else {
      camera.position.set(state.px, state.py, state.pz);
      const tx = state.px + Math.cos(state.angle);
      const tz = state.pz + Math.sin(state.angle);
      camera.setTarget(new Vector3(tx, state.py, tz));
    }

    applyTimeOfDay(scene, hemi, sun, state.timeOfDay, state.mapId);

    while (zombieMeshes.length < state.zombies.length) {
      const zm = MeshBuilder.CreatePlane(`z${zombieMeshes.length}`, { width: 0.9, height: 1.35 }, scene);
      zm.billboardMode = Mesh.BILLBOARDMODE_ALL;
      zm.material = new StandardMaterial(`zm${zombieMeshes.length}`, scene);
      zombieMeshes.push(zm);
    }
    state.zombies.forEach((z, i) => {
      const zm = zombieMeshes[i];
      zm.position.set(z.x, 0.85, z.z);
      zm.isVisible = state.mapId === '16th-plaza';
      const mat = zm.material as StandardMaterial;
      mat.diffuseTexture = zombieFrames[z.frame];
      mat.emissiveTexture = zombieFrames[z.frame];
      mat.useAlphaFromDiffuseTexture = true;
      mat.backFaceCulling = false;
    });

    const clipper = state.collectibles.find((c) => c.id === 'clipper');
    clipperMesh.isVisible = !!(clipper && !clipper.taken && state.mapId === '16th-plaza');
    if (clipper && !clipper.taken) {
      clipperMesh.position.set(clipper.x, 1.1, clipper.z);
    }

    const inCar = state.mapId === 'bart-car';
    const ride = state.trainRiding && inCar;
    carLight.intensity = inCar ? 1.1 : 0;
    world.trainRoot.getChildMeshes().forEach((m) => {
      const inner = m.name.startsWith('car') && m.name !== 'trainCar';
      if (m.name === 'trainCar') m.isVisible = !inCar;
      else if (inner) m.isVisible = inCar;
    });
    world.doorPanels.forEach((d, i) => {
      d.scaling.x = state.trainDoorsClosed ? 0.15 : 1;
      d.position.x = (i === 0 ? -1.55 : 1.55) * (state.trainDoorsClosed ? 0.3 : 1);
    });
    if (ride && state.trainDoorsClosed) {
      const sway = Math.sin(state.trainProgress * 40) * 0.04;
      world.trainRoot.rotation.z = sway;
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
  };
}

function applyTimeOfDay(
  scene: Scene,
  hemi: HemisphericLight,
  sun: DirectionalLight,
  t: number,
  mapId: string,
) {
  const night = t > 0.72 || t < 0.22;
  const dusk = (t > 0.55 && t <= 0.72) || (t >= 0.22 && t < 0.32);
  let sky = new Color3(0.55, 0.68, 0.92);
  let fog = new Color3(0.72, 0.78, 0.92);
  let sunI = 0.95;
  let amb = 0.55;
  if (dusk) {
    sky = new Color3(0.55, 0.38, 0.32);
    fog = new Color3(0.65, 0.45, 0.38);
    sunI = 0.55;
    amb = 0.4;
  }
  if (night) {
    sky = new Color3(0.08, 0.1, 0.22);
    fog = new Color3(0.12, 0.14, 0.28);
    sunI = 0.12;
    amb = 0.28;
    scene.fogDensity = 0.028;
  } else if (mapId !== 'bart-car') {
    scene.fogDensity = 0.018;
  }
  scene.clearColor = new Color4(sky.r, sky.g, sky.b, 1);
  scene.fogColor = fog;
  sun.intensity = sunI;
  hemi.intensity = amb;
}