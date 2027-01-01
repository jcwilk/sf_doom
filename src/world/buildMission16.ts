import { Color3 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { makePixelTexture, type TexKind } from '../textures/procedural.ts';
import { addCollider } from './collision.ts';

function box(
  scene: Scene,
  name: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  texKind: TexKind,
  collider = true,
) {
  const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
  m.position.set(x, y + h / 2, z);
  const mat = new StandardMaterial(`${name}Mat`, scene);
  mat.diffuseTexture = makePixelTexture(scene, `${name}Tex`, texKind);
  mat.specularColor = new Color3(0.05, 0.05, 0.05);
  m.material = mat;
  if (collider) {
    addCollider({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  }
  return m;
}

function groundSlab(
  scene: Scene,
  name: string,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  texKind: TexKind,
) {
  const m = MeshBuilder.CreateGround(name, { width: w, height: d }, scene);
  m.position.set(x, y, z);
  const mat = new StandardMaterial(`${name}Mat`, scene);
  mat.diffuseTexture = makePixelTexture(scene, `${name}Tex`, texKind, 96, 96);
  mat.specularColor = Color3.Black();
  m.material = mat;
  return m;
}

export interface WorldRefs {
  trainRoot: TransformNode;
  tunnelLights: Mesh[];
  doorPanels: Mesh[];
}

export function buildMission16World(scene: Scene): WorldRefs {
  groundSlab(scene, 'missionRd', 52, 10, 0, 0.02, 0, 'asphalt');
  groundSlab(scene, 'missSW', 52, 4, 0, 0.03, 7, 'sidewalk');
  groundSlab(scene, 'missNW', 52, 4, 0, 0.03, -7, 'sidewalk');
  groundSlab(scene, '16thRd', 10, 40, 0, 0.02, -2, 'asphalt');
  groundSlab(scene, '16sw', 4, 40, 7, 0.03, -2, 'sidewalk');
  groundSlab(scene, '16nw', 4, 40, -7, 0.03, -2, 'sidewalk');
  groundSlab(scene, 'plaza', 22, 18, 0, 0.04, 4, 'concrete');

  for (let i = -4; i <= 4; i++) {
    box(scene, `xw${i}`, 1.2, 0.05, 8, i * 2.2, 0.06, 0, 'sidewalk', false);
  }

  box(scene, 'bldN1', 14, 10, 12, -18, 0, -14, 'stucco');
  box(scene, 'bldN1win', 12, 6, 0.4, -18, 4, -7.9, 'window', false);
  box(scene, 'bldN2', 11, 8, 11, -5, 0, -14.5, 'brick');
  box(scene, 'bldN3', 13, 12, 13, 10, 0, -15, 'stucco');
  box(scene, 'N3store', 12, 3.5, 2.5, 10, 0, -8.8, 'awning_red', false);
  box(scene, 'bldN4', 10, 9, 10, 22, 0, -14, 'brick');

  box(scene, 'bldS1', 12, 11, 12, -16, 0, 14, 'brick');
  box(scene, 'bldS2', 14, 8, 10, -2, 0, 15, 'stucco');
  const mural = box(scene, 'muralWall', 7, 4.5, 0.5, -15, 2.25, 6, 'mural', false);
  mural.position.set(-15.2, 2.25, 6);
  box(scene, 'bldS3', 11, 10, 11, 16, 0, 14, 'stucco');
  box(scene, 'fireEsc', 1.2, 9, 0.3, 18, 4.5, 12, 'metal', false);

  box(scene, 'kioskW', 5, 3.2, 5, -7.5, 0, -3, 'metal');
  box(scene, 'kioskE', 5, 3.2, 5, 7.5, 0, -3, 'metal');
  for (let s = 0; s < 10; s++) {
    const y = -0.3 - s * 0.95;
    const z = -5 - s;
    box(scene, `stepW${s}`, 3.5, 0.2, 1, -7.5, y, z, 'concrete', false);
    box(scene, `stepE${s}`, 3.5, 0.2, 1, 7.5, y, z, 'concrete', false);
  }

  groundSlab(scene, 'concourse', 24, 20, 0, -4.8, -12, 'tile');
  box(scene, 'concW', 1, 4, 20, -12.5, -6.8, -12, 'concrete');
  box(scene, 'concE', 1, 4, 20, 12.5, -6.8, -12, 'concrete');
  box(scene, 'concN', 24, 4, 1, 0, -6.8, -22.5, 'concrete');
  box(scene, 'fareGate', 6, 2.5, 0.6, 0, -3.5, -8, 'metal', false);

  groundSlab(scene, 'platform', 40, 8, 0, -9.4, -18, 'concrete');
  box(scene, 'platEdge', 40, 1.2, 0.5, 0, -9, -22, 'metal', false);

  const trainRoot = new TransformNode('trainRoot', scene);
  trainRoot.position.set(0, -9.4, -18);
  const car = MeshBuilder.CreateBox('trainCar', { width: 3.2, height: 2.8, depth: 14 }, scene);
  car.parent = trainRoot;
  car.position.y = 1.4;
  const carMat = new StandardMaterial('carMat', scene);
  carMat.diffuseTexture = makePixelTexture(scene, 'carTex', 'metal', 48, 32);
  car.material = carMat;
  const floorIn = MeshBuilder.CreateGround('carFloor', { width: 2.6, height: 11 }, scene);
  floorIn.parent = trainRoot;
  floorIn.position.y = 0.05;
  const ceilIn = MeshBuilder.CreateGround('carCeil', { width: 2.6, height: 11 }, scene);
  ceilIn.parent = trainRoot;
  ceilIn.position.y = 2.35;
  ceilIn.rotation.x = Math.PI;
  const wallMat = new StandardMaterial('carWallMat', scene);
  wallMat.diffuseTexture = makePixelTexture(scene, 'carWallTex', 'metal', 32, 32);
  const tileMat = new StandardMaterial('carTileMat', scene);
  tileMat.diffuseTexture = makePixelTexture(scene, 'carTileTex', 'tile', 32, 32);
  tileMat.emissiveColor = new Color3(0.25, 0.24, 0.22);
  wallMat.emissiveColor = new Color3(0.18, 0.18, 0.2);
  floorIn.material = tileMat;
  ceilIn.material = wallMat;
  for (const side of [-1.3, 1.3] as const) {
    const wall = MeshBuilder.CreatePlane(`carSide${side}`, { width: 11, height: 2.3 }, scene);
    wall.parent = trainRoot;
    wall.position.set(side, 1.2, 0);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.material = wallMat;
    wall.isVisible = false;
  }
  [floorIn, ceilIn].forEach((m) => {
    m.isVisible = false;
  });

  const doorPanels: Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const door = MeshBuilder.CreateBox(
      `door${side}`,
      { width: 0.12, height: 2.1, depth: 1.2 },
      scene,
    );
    door.parent = trainRoot;
    door.position.set(side * 1.55, 1.1, 0);
    const dMat = new StandardMaterial(`doorM${side}`, scene);
    dMat.diffuseColor = new Color3(0.75, 0.78, 0.82);
    door.material = dMat;
    doorPanels.push(door);
  }

  for (const lx of [-16, -6, 6, 16]) {
    box(scene, `pole${lx}`, 0.25, 6, 0.25, lx, 0, 6.5, 'metal', false);
    box(scene, `lamp${lx}`, 1.2, 0.2, 0.4, lx, 5.8, 6.5, 'metal', false);
  }

  addCollider({ minX: -26, maxX: 26, minZ: 22, maxZ: 24 });
  addCollider({ minX: -26, maxX: 26, minZ: -24, maxZ: -22 });
  addCollider({ minX: -26, maxX: -24, minZ: -22, maxZ: 22 });
  addCollider({ minX: 24, maxX: 26, minZ: -22, maxZ: 22 });

  const tunnelLights: Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const bulb = MeshBuilder.CreateBox(`tlight${i}`, { width: 0.4, height: 0.2, depth: 2 }, scene);
    bulb.position.set(0, -8.5, -26 - i * 4);
    const tm = new StandardMaterial(`tlm${i}`, scene);
    tm.emissiveColor = new Color3(0.9, 0.85, 0.6);
    tm.diffuseColor = new Color3(0.2, 0.2, 0.2);
    bulb.material = tm;
    tunnelLights.push(bulb);
  }

  return { trainRoot, tunnelLights, doorPanels };
}