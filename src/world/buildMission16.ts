import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import {
  registerMission16Colliders,
  FACADE_WALLS,
  SPRITE_PLACEMENTS,
  NE_PLAZA,
  SW_PLAZA,
  NE_PIT,
  SW_PIT,
  MURAL_CENTER,
  ROAD_HALF,
  SIDEWALK_W,
  CURB_H,
  MEZZ_Y,
  PLATFORM_Y,
  PLATFORM_Z_MIN,
  PLATFORM_Z_MAX,
  facadeMissionWestX,
  facadeMissionEastX,
  facade16thNorthZ,
  facade16thSouthZ,
  sidewalkMissionWestX,
  sidewalkMissionEastX,
} from './level16.ts';
import { surfaceMaterial, type SurfaceId } from './materials.ts';
import type { SectorId } from '../render/sectors.ts';
import { spriteBillboard, type SpriteAssetKey } from '../textures/sprites.ts';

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

function ground(
  scene: Scene,
  lit: Mesh[],
  name: string,
  wx: number,
  wz: number,
  sx: number,
  sz: number,
  y: number,
  surface: SurfaceId,
  sector: SectorId,
) {
  const m = MeshBuilder.CreateGround(name, { width: sx, height: sz }, scene);
  m.position.set(wx, y, wz);
  const uv = Math.max(1, sx / 8);
  m.material = surfaceMaterial(scene, surface, sector, name, { u: uv, v: uv });
  tag(m, sector);
  lit.push(m);
  return m;
}

function boxSurf(
  scene: Scene,
  lit: Mesh[],
  name: string,
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  surface: SurfaceId,
  sector: SectorId,
) {
  const m = MeshBuilder.CreateBox(name, { width: sx, height: sy, depth: sz }, scene);
  m.position.set(x, y + sy / 2, z);
  m.material = surfaceMaterial(scene, surface, sector, name);
  tag(m, sector);
  lit.push(m);
  return m;
}

function addFacade(scene: Scene, lit: Mesh[], slot: (typeof FACADE_WALLS)[0]) {
  const plane = MeshBuilder.CreatePlane(`fac_${slot.id}`, { width: slot.width, height: slot.height }, scene);
  let x = 0;
  let z = slot.along;
  let rotY = 0;
  const sector: SectorId = 'street';
  if (slot.arm === 'mission_w') {
    x = facadeMissionWestX() - 0.05;
    rotY = Math.PI / 2;
    plane.position.set(x, slot.height / 2, z);
  } else if (slot.arm === 'mission_e') {
    x = facadeMissionEastX() + 0.05;
    rotY = -Math.PI / 2;
    plane.position.set(x, slot.height / 2, z);
  } else if (slot.arm === '16th_n') {
    z = facade16thNorthZ() + 0.05;
    rotY = Math.PI;
    plane.position.set(slot.along, slot.height / 2, z);
  } else {
    z = facade16thSouthZ() - 0.05;
    rotY = 0;
    plane.position.set(slot.along, slot.height / 2, z);
  }
  plane.rotation.y = rotY;
  if (slot.mirror) plane.scaling.x = -1;
  plane.material = surfaceMaterial(scene, slot.facade, sector, slot.id);
  tag(plane, sector);
  lit.push(plane);
}

function buildStreets(scene: Scene, lit: Mesh[]) {
  const zSpan = 90;
  const xSpan = 90;
  ground(scene, lit, 'missionRoad', 0, 0, ROAD_HALF * 2, zSpan, 0.02, 'asphalt', 'street');
  ground(scene, lit, 'swWest', sidewalkMissionWestX(), 0, SIDEWALK_W, zSpan, 0.05, 'sidewalk', 'street');
  ground(scene, lit, 'swEast', sidewalkMissionEastX(), 0, SIDEWALK_W, zSpan, 0.05, 'sidewalk', 'street');
  ground(scene, lit, '16thRoad', 0, 0, xSpan, ROAD_HALF * 2, 0.021, 'asphalt', 'street');

  for (let z = -40; z < 40; z += 3.5) {
    boxSurf(scene, lit, `yc${z}`, 0.35, 0.02, 1.8, 0, 0.04, z, 'asphalt_line_yellow', 'street');
  }
  for (let i = -4; i <= 4; i++) {
    ground(scene, lit, `xw${i}`, i * 2.2, 0, ROAD_HALF * 2 + SIDEWALK_W * 2, 1.1, 0.055, 'crosswalk', 'street');
  }

  boxSurf(scene, lit, 'curbW', 0.15, CURB_H, zSpan, -ROAD_HALF - 0.08, CURB_H / 2, 0, 'curb', 'street');
  boxSurf(scene, lit, 'curbE', 0.15, CURB_H, zSpan, ROAD_HALF + 0.08, CURB_H / 2, 0, 'curb', 'street');
  boxSurf(scene, lit, 'curbN', xSpan, CURB_H, 0.15, 0, CURB_H / 2, ROAD_HALF + 0.08, 'curb', 'street');
  boxSurf(scene, lit, 'curbS', xSpan, CURB_H, 0.15, 0, CURB_H / 2, -ROAD_HALF - 0.08, 'curb', 'street');

  ground(scene, lit, 'nePlaza', (NE_PLAZA.minX + NE_PLAZA.maxX) / 2, (NE_PLAZA.minZ + NE_PLAZA.maxZ) / 2, NE_PLAZA.maxX - NE_PLAZA.minX, NE_PLAZA.maxZ - NE_PLAZA.minZ, 0.06, 'plaza_paver', 'plaza');
  ground(scene, lit, 'swPlaza', (SW_PLAZA.minX + SW_PLAZA.maxX) / 2, (SW_PLAZA.minZ + SW_PLAZA.maxZ) / 2, SW_PLAZA.maxX - SW_PLAZA.minX, SW_PLAZA.maxZ - SW_PLAZA.minZ, 0.06, 'plaza_paver', 'plaza');
  ground(scene, lit, 'tactNe', 15, 8, 12, 1.2, 0.07, 'tactile_strip', 'plaza');
  ground(scene, lit, 'tactSw', -22, -15, 10, 1.2, 0.07, 'tactile_strip', 'plaza');
}

function buildEntrances(scene: Scene, lit: Mesh[]) {
  const pitWall = (cx: number, cz: number, sx: number, sz: number) =>
    ground(scene, lit, `pit${cx}${cz}`, cx, cz, sx, sz, -0.4, 'bart_entrance_wall', 'plaza');

  pitWall((NE_PIT.minX + NE_PIT.maxX) / 2, (NE_PIT.minZ + NE_PIT.maxZ) / 2, NE_PIT.maxX - NE_PIT.minX, NE_PIT.maxZ - NE_PIT.minZ);
  pitWall((SW_PIT.minX + SW_PIT.maxX) / 2, (SW_PIT.minZ + SW_PIT.maxZ) / 2, SW_PIT.maxX - SW_PIT.minX, SW_PIT.maxZ - SW_PIT.minZ);

  const mosaic = MeshBuilder.CreatePlane('neMosaic', { width: 10, height: 2.2 }, scene);
  mosaic.position.set(NE_PIT.minX - 0.5, 1.1, (NE_PIT.minZ + NE_PIT.maxZ) / 2);
  mosaic.rotation.y = Math.PI / 2;
  mosaic.material = surfaceMaterial(scene, 'bart_entrance_mosaic', 'plaza', 'neMosaic');
  tag(mosaic, 'plaza');
  lit.push(mosaic);

  const swMosaic = MeshBuilder.CreatePlane('swMosaic', { width: 9, height: 2 }, scene);
  swMosaic.position.set((SW_PIT.minX + SW_PIT.maxX) / 2, 1, SW_PIT.maxZ + 0.6);
  swMosaic.material = surfaceMaterial(scene, 'bart_entrance_mosaic', 'plaza', 'swMosaic');
  tag(swMosaic, 'plaza');
  lit.push(swMosaic);

  const railPanel = (id: string, x: number, z: number, w: number, ry: number) => {
    const p = MeshBuilder.CreatePlane(id, { width: w, height: 1.15 }, scene);
    p.position.set(x, 0.7, z);
    p.rotation.y = ry;
    p.material = surfaceMaterial(scene, 'railing_papel_picado', 'plaza', id);
    tag(p, 'plaza');
    lit.push(p);
    boxSurf(scene, lit, `${id}post`, 0.14, 1.3, 0.14, x - w / 2, 0, z, 'metal_dark', 'plaza');
    boxSurf(scene, lit, `${id}post2`, 0.14, 1.3, 0.14, x + w / 2, 0, z, 'metal_dark', 'plaza');
  };
  railPanel('railNeW', NE_PIT.minX + 1, (NE_PIT.minZ + NE_PIT.maxZ) / 2, 8, Math.PI / 2);
  railPanel('railNeE', NE_PIT.maxX - 1, (NE_PIT.minZ + NE_PIT.maxZ) / 2, 8, Math.PI / 2);
  railPanel('railSw', (SW_PIT.minX + SW_PIT.maxX) / 2, SW_PIT.minZ + 1.5, 7, 0);

  for (let s = 0; s < 10; s++) {
    const t = s / 10;
    const sx = SW_PIT.minX + (SW_PIT.maxX - SW_PIT.minX) * t;
    const sz = SW_PIT.maxZ - (SW_PIT.maxZ - SW_PIT.minZ) * t * 0.85;
    ground(scene, lit, `swSt${s}`, sx, sz, 2.8, 1.1, -0.35 - s * 0.75, 'stairs_step', 'stairs');
  }
}

function buildMural(scene: Scene, lit: Mesh[]) {
  const m = MeshBuilder.CreatePlane('mural', { width: MURAL_CENTER.w, height: MURAL_CENTER.h }, scene);
  m.position.set(MURAL_CENTER.x, MURAL_CENTER.h / 2 + 0.5, MURAL_CENTER.z);
  m.rotation.y = Math.PI / 2;
  m.material = surfaceMaterial(scene, 'mural', 'street', 'mural');
  tag(m, 'street');
  lit.push(m);
}

function buildStation(scene: Scene, lit: Mesh[]) {
  const mezzLen = 36;
  const mezzZ = (PLATFORM_Z_MIN - 6 + PLATFORM_Z_MAX) / 2 - 8;
  ground(scene, lit, 'mezzFloor', 0, mezzZ, 34, mezzLen, MEZZ_Y, 'platform_floor', 'concourse');
  boxSurf(scene, lit, 'mezzCeil', 34, 0.25, mezzLen, 0, MEZZ_Y + 4.8, mezzZ, 'station_wall_tile', 'concourse');

  for (let i = 0; i < 8; i++) {
    const az = mezzZ - mezzLen / 2 + i * 4.5 + 2;
    boxSurf(scene, lit, `arch${i}`, 30, 0.35, 3.5, 0, MEZZ_Y + 3.2, az, 'concrete_station', 'concourse');
  }

  boxSurf(scene, lit, 'mezzW', 0.7, 4.5, mezzLen, -17, MEZZ_Y + 2, mezzZ, 'station_wall_tile', 'concourse');
  boxSurf(scene, lit, 'mezzE', 0.7, 4.5, mezzLen, 17, MEZZ_Y + 2, mezzZ, 'station_wall_tile', 'concourse');

  const gate = MeshBuilder.CreatePlane('fareGateBank', { width: 9, height: 2.4 }, scene);
  gate.position.set(0, MEZZ_Y + 1.3, -10.7);
  gate.material = surfaceMaterial(scene, 'fare_gate', 'concourse', 'fareGate');
  tag(gate, 'concourse');
  lit.push(gate);

  const platLen = PLATFORM_Z_MAX - PLATFORM_Z_MIN;
  const platZ = (PLATFORM_Z_MIN + PLATFORM_Z_MAX) / 2;
  ground(scene, lit, 'platFloor', 0, platZ, 7, platLen, PLATFORM_Y, 'platform_floor', 'platform');
  ground(scene, lit, 'platEdgeW', -3.2, platZ, 0.65, platLen, PLATFORM_Y + 0.02, 'platform_edge_yellow', 'platform');
  ground(scene, lit, 'platEdgeE', 3.2, platZ, 0.65, platLen, PLATFORM_Y + 0.02, 'platform_edge_yellow', 'platform');
  boxSurf(scene, lit, 'platCeil', 7.2, 0.2, platLen, 0, PLATFORM_Y + 3.3, platZ, 'platform_ceiling', 'platform');
  boxSurf(scene, lit, 'platW', 0.6, 3.5, platLen, -3.8, PLATFORM_Y + 1.6, platZ, 'station_wall_tile', 'platform');
  boxSurf(scene, lit, 'platE', 0.6, 3.5, platLen, 3.8, PLATFORM_Y + 1.6, platZ, 'station_wall_tile', 'platform');

  const sign = MeshBuilder.CreatePlane('platSign', { width: 6, height: 0.85 }, scene);
  sign.position.set(0, PLATFORM_Y + 2.8, platZ - 4);
  sign.material = surfaceMaterial(scene, 'bart_sign', 'platform', 'platSign');
  tag(sign, 'platform');
  lit.push(sign);

  for (let s = 0; s < 6; s++) {
    ground(scene, lit, `platSt${s}`, 0, -6 - s * 1.2, 2.5, 1.1, MEZZ_Y - 0.35 - s * 0.9, 'stairs_step', 'stairs');
  }
}

function buildTrain(scene: Scene, lit: Mesh[], trainRoot: TransformNode) {
  trainRoot.position.set(0, PLATFORM_Y, -8);
  const shellSide = MeshBuilder.CreatePlane('trainSide', { width: 22, height: 2.8 }, scene);
  shellSide.position.set(0, 1.5, -6.5);
  shellSide.rotation.y = Math.PI;
  shellSide.material = surfaceMaterial(scene, 'train_side', 'platform', 'trainSide');
  shellSide.parent = trainRoot;
  tag(shellSide, 'platform');
  lit.push(shellSide);

  const front = MeshBuilder.CreatePlane('trainFront', { width: 2.6, height: 2.6 }, scene);
  front.position.set(0, 1.4, -7.8);
  front.material = surfaceMaterial(scene, 'train_front', 'platform', 'trainFront');
  front.parent = trainRoot;
  tag(front, 'platform');
  lit.push(front);

  ground(scene, lit, 'carFloor', 0, 0, 2.6, 12, 0.05, 'train_floor', 'train').parent = trainRoot;
  boxSurf(scene, lit, 'carCeil', 2.6, 0.12, 12, 0, 2.45, 0, 'train_ceiling', 'train').parent = trainRoot;

  for (const side of [-1.2, 1.2] as const) {
    const wall = MeshBuilder.CreatePlane(`carWall${side}`, { width: 12, height: 2.2 }, scene);
    wall.parent = trainRoot;
    wall.position.set(side, 1.2, 0);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.material = surfaceMaterial(scene, 'train_interior', 'train');
    tag(wall, 'train');
    lit.push(wall);
  }
  const doors: Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const door = boxSurf(scene, lit, `door${side}`, 0.08, 2.05, 1.1, side * 1.45, 1.05, 0, 'metal_dark', 'train');
    door.parent = trainRoot;
    doors.push(door);
  }
  return doors;
}

function placeSprites(scene: Scene, lit: Mesh[], props: PropBillboard[]) {
  for (const s of SPRITE_PLACEMENTS) {
    if (s.kind === 'clipper_card') continue;
    const h = s.kind.includes('tree') || s.kind === 'palm_tree' ? 2.6 : s.kind === 'bus_shelter' ? 1.1 : 1.3;
    const w = s.kind === 'bus_shelter' ? 2.2 : s.kind === 'streetlight_blue' ? 0.4 : 0.75;
    props.push(
      spriteBillboard(scene, lit, s.id, s.x, h * 0.5, s.z, s.kind as SpriteAssetKey, w * (s.scale ?? 1), h * (s.scale ?? 1), s.sector),
    );
  }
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

  buildStreets(scene, litMeshes);
  for (const f of FACADE_WALLS) addFacade(scene, litMeshes, f);
  buildMural(scene, litMeshes);
  buildEntrances(scene, litMeshes);
  buildStation(scene, litMeshes);

  const trainRoot = new TransformNode('trainRoot', scene);
  const doorPanels = buildTrain(scene, litMeshes, trainRoot);
  placeSprites(scene, litMeshes, propBillboards);

  const tunnelLights: Mesh[] = [];
  return { trainRoot, tunnelLights, doorPanels, litMeshes, propBillboards };
}