import { Color3 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { makePixelTexture, makePropTextures, type TexKind } from '../textures/procedural.ts';
import { registerMission16Colliders } from './level16.ts';
import { makeDoomMaterial } from '../render/doomMaterial.ts';
import type { SectorId } from '../render/sectors.ts';

export interface PropBillboard {
  id: string;
  mesh: Mesh;
  x: number;
  z: number;
  sector: SectorId;
}

function tag(mesh: Mesh, sector: SectorId) {
  mesh.metadata = { ...(mesh.metadata ?? {}), sector };
  return mesh;
}

function box(
  scene: Scene,
  litMeshes: Mesh[],
  name: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  texKind: TexKind,
  sector: SectorId,
  _collider = true,
) {
  const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
  m.position.set(x, y + h / 2, z);
  const tex = makePixelTexture(scene, `${name}Tex`, texKind);
  m.material = makeDoomMaterial(scene, `${name}Mat`, tex, sector);
  tag(m, sector);
  litMeshes.push(m);
  return m;
}

function flatSlab(
  scene: Scene,
  litMeshes: Mesh[],
  name: string,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  texKind: TexKind,
  sector: SectorId,
  rotX = 0,
) {
  const m = MeshBuilder.CreateGround(name, { width: w, height: d }, scene);
  m.position.set(x, y, z);
  if (rotX) m.rotation.x = rotX;
  const tex = makePixelTexture(scene, `${name}Tex`, texKind, 96, 96);
  m.material = makeDoomMaterial(scene, `${name}Mat`, tex, sector);
  tag(m, sector);
  litMeshes.push(m);
  return m;
}

export interface WorldRefs {
  trainRoot: TransformNode;
  tunnelLights: Mesh[];
  doorPanels: Mesh[];
  litMeshes: Mesh[];
  propBillboards: PropBillboard[];
}

export function buildMission16World(scene: Scene): WorldRefs {
  registerMission16Colliders();
  const litMeshes: Mesh[] = [];
  const propBillboards: PropBillboard[] = [];

  flatSlab(scene, litMeshes, 'missionRd', 52, 10, 0, 0.02, 0, 'asphalt', 'street');
  flatSlab(scene, litMeshes, 'missSW', 52, 4, 0, 0.03, 7, 'sidewalk', 'street');
  flatSlab(scene, litMeshes, 'missNW', 52, 4, 0, 0.03, -7, 'sidewalk', 'street');
  flatSlab(scene, litMeshes, '16thRd', 10, 40, 0, 0.02, -2, 'asphalt', 'street');
  flatSlab(scene, litMeshes, '16sw', 4, 40, 7, 0.03, -2, 'sidewalk', 'street');
  flatSlab(scene, litMeshes, '16nw', 4, 40, -7, 0.03, -2, 'sidewalk', 'street');
  flatSlab(scene, litMeshes, 'plaza', 22, 18, 0, 0.04, 4, 'concrete', 'plaza');

  for (let i = -4; i <= 4; i++) {
    box(scene, litMeshes, `xw${i}`, 1.2, 0.05, 8, i * 2.2, 0.06, 0, 'sidewalk', 'plaza', false);
  }

  box(scene, litMeshes, 'bldN1', 14, 10, 12, -18, 0, -14, 'stucco', 'street');
  box(scene, litMeshes, 'bldN1win', 12, 6, 0.4, -18, 4, -7.9, 'window', 'street', false);
  box(scene, litMeshes, 'bldN2', 11, 8, 11, -5, 0, -14.5, 'brick', 'street');
  box(scene, litMeshes, 'bldN3', 13, 12, 13, 10, 0, -15, 'stucco', 'street');
  box(scene, litMeshes, 'N3store', 12, 3.5, 2.5, 10, 0, -8.8, 'awning_red', 'plaza', false);
  box(scene, litMeshes, 'bldN4', 10, 9, 10, 22, 0, -14, 'brick', 'street');

  box(scene, litMeshes, 'bldS1', 12, 11, 12, -16, 0, 14, 'brick', 'street');
  box(scene, litMeshes, 'bldS2', 14, 8, 10, -2, 0, 15, 'stucco', 'street');
  const mural = box(scene, litMeshes, 'muralWall', 7, 4.5, 0.5, -15, 2.25, 6, 'mural', 'plaza', false);
  mural.position.set(-15.2, 2.25, 6);
  box(scene, litMeshes, 'bldS3', 11, 10, 11, 16, 0, 14, 'stucco', 'street');
  box(scene, litMeshes, 'bldSfill', 6, 9, 8, 8, 0, 12, 'brick', 'street', false);
  box(scene, litMeshes, 'fireEsc', 1.2, 9, 0.3, 18, 4.5, 12, 'metal', 'street', false);
  for (let z = 8; z <= 18; z += 4) {
    box(scene, litMeshes, `wFace${z}`, 0.6, 9, 3.5, -17.5, 0, z, 'brick', 'street', false);
    box(scene, litMeshes, `eFace${z}`, 0.6, 8, 3.5, 17.5, 0, z - 1, 'stucco', 'street', false);
  }
  box(scene, litMeshes, 'northWall', 52, 12, 1.2, 0, 0, -19.5, 'brick', 'street', false);

  box(scene, litMeshes, 'kioskW', 5, 3.2, 5, -7.5, 0, -3, 'metal', 'plaza', false);
  box(scene, litMeshes, 'kioskE', 5, 3.2, 5, 7.5, 0, -3, 'metal', 'plaza', false);
  for (let s = 0; s < 10; s++) {
    const y = -0.3 - s * 0.95;
    const z = -5 - s;
    flatSlab(scene, litMeshes, `stepW${s}`, 3.5, 1, -7.5, y, z, 'concrete', 'stairs');
    flatSlab(scene, litMeshes, `stepE${s}`, 3.5, 1, 7.5, y, z, 'concrete', 'stairs');
  }

  flatSlab(scene, litMeshes, 'concourse', 24, 20, 0, -4.8, -12, 'tile', 'concourse');
  flatSlab(scene, litMeshes, 'concCeil', 24, 20, 0, -2.6, -12, 'concrete', 'concourse', Math.PI);
  box(scene, litMeshes, 'concW', 1, 4, 20, -12.5, -6.8, -12, 'concrete', 'concourse');
  box(scene, litMeshes, 'concE', 1, 4, 20, 12.5, -6.8, -12, 'concrete', 'concourse');
  box(scene, litMeshes, 'concN', 24, 4, 1, 0, -6.8, -22.5, 'concrete', 'concourse');
  box(scene, litMeshes, 'fareGate', 6, 2.5, 0.6, 0, -3.5, -8, 'metal', 'stairs', false);

  flatSlab(scene, litMeshes, 'platform', 40, 8, 0, -9.4, -18, 'concrete', 'platform');
  flatSlab(scene, litMeshes, 'platCeil', 40, 8, 0, -6.2, -18, 'concrete', 'platform', Math.PI);
  box(scene, litMeshes, 'platEdge', 40, 1.2, 0.5, 0, -9, -22, 'metal', 'platform', false);

  const trainRoot = new TransformNode('trainRoot', scene);
  trainRoot.position.set(0, -9.4, -18);
  const car = MeshBuilder.CreateBox('trainCar', { width: 3.2, height: 2.8, depth: 14 }, scene);
  car.parent = trainRoot;
  car.position.y = 1.4;
  car.material = makeDoomMaterial(scene, 'carMat', makePixelTexture(scene, 'carTex', 'metal', 48, 32), 'train');
  tag(car, 'train');
  litMeshes.push(car);

  const floorIn = MeshBuilder.CreateGround('carFloor', { width: 2.6, height: 11 }, scene);
  floorIn.parent = trainRoot;
  floorIn.position.y = 0.05;
  const ceilIn = MeshBuilder.CreateGround('carCeil', { width: 2.6, height: 11 }, scene);
  ceilIn.parent = trainRoot;
  ceilIn.position.y = 2.35;
  ceilIn.rotation.x = Math.PI;
  const wallTex = makePixelTexture(scene, 'carWallTex', 'metal', 32, 32);
  const tileTex = makePixelTexture(scene, 'carTileTex', 'tile', 32, 32);
  floorIn.material = makeDoomMaterial(scene, 'carTileMat', tileTex, 'train');
  ceilIn.material = makeDoomMaterial(scene, 'carWallMat', wallTex, 'train');
  tag(floorIn, 'train');
  tag(ceilIn, 'train');
  litMeshes.push(floorIn, ceilIn);
  for (const side of [-1.3, 1.3] as const) {
    const wall = MeshBuilder.CreatePlane(`carSide${side}`, { width: 11, height: 2.3 }, scene);
    wall.parent = trainRoot;
    wall.position.set(side, 1.2, 0);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.material = makeDoomMaterial(scene, `carSideMat${side}`, wallTex, 'train');
    tag(wall, 'train');
    litMeshes.push(wall);
  }
  floorIn.isVisible = false;
  ceilIn.isVisible = false;

  const doorPanels: Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const door = MeshBuilder.CreateBox(`door${side}`, { width: 0.12, height: 2.1, depth: 1.2 }, scene);
    door.parent = trainRoot;
    door.position.set(side * 1.55, 1.1, 0);
    const dMat = makeDoomMaterial(scene, `doorM${side}`, makePixelTexture(scene, `doorT${side}`, 'metal', 8, 16), 'train');
    door.material = dMat;
    tag(door, 'train');
    litMeshes.push(door);
    doorPanels.push(door);
  }

  for (const lx of [-16, -6, 6, 16]) {
    box(scene, litMeshes, `pole${lx}`, 0.25, 6, 0.25, lx, 0, 6.5, 'metal', 'street', false);
    box(scene, litMeshes, `lamp${lx}`, 1.2, 0.2, 0.4, lx, 5.8, 6.5, 'metal', 'street', false);
  }

  const tunnelLights: Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const bulb = MeshBuilder.CreateBox(`tlight${i}`, { width: 0.4, height: 0.2, depth: 2 }, scene);
    bulb.position.set(0, -8.5, -26 - i * 4);
    const tm = new StandardMaterial(`tlm${i}`, scene);
    tm.disableLighting = true;
    tm.emissiveColor = new Color3(0.9, 0.85, 0.55);
    tm.diffuseColor = Color3.Black();
    tm.specularColor = Color3.Black();
    bulb.material = tm;
    tag(bulb, 'tunnel');
    tunnelLights.push(bulb);
  }

  const propTex = makePropTextures(scene);
  const propSpots: { id: string; kind: keyof typeof propTex; x: number; z: number; sector: SectorId; w: number; h: number }[] = [
    { id: 'trash1', kind: 'trash', x: -3, z: 6, sector: 'plaza', w: 0.45, h: 0.55 },
    { id: 'news1', kind: 'news', x: 8, z: 7, sector: 'plaza', w: 0.5, h: 0.65 },
    { id: 'sign1', kind: 'sign', x: -12, z: 3, sector: 'street', w: 0.7, h: 0.9 },
    { id: 'trash2', kind: 'trash', x: 14, z: -5, sector: 'street', w: 0.45, h: 0.55 },
  ];
  for (const p of propSpots) {
    const mesh = MeshBuilder.CreatePlane(p.id, { width: p.w, height: p.h }, scene);
    mesh.billboardMode = Mesh.BILLBOARDMODE_Y;
    mesh.position.set(p.x, p.h * 0.5, p.z);
    const mat = new StandardMaterial(`${p.id}Mat`, scene);
    mat.disableLighting = true;
    mat.emissiveTexture = propTex[p.kind];
    mat.diffuseTexture = propTex[p.kind];
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.emissiveColor = Color3.White();
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    mesh.material = mat;
    tag(mesh, p.sector);
    propBillboards.push({ id: p.id, mesh, x: p.x, z: p.z, sector: p.sector });
  }

  return { trainRoot, tunnelLights, doorPanels, litMeshes, propBillboards };
}