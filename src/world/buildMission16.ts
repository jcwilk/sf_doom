import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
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
    rotY = -Math.PI / 2;
    plane.position.set(x, slot.height / 2, z);
  } else if (slot.arm === 'mission_e') {
    x = facadeMissionEastX() + 0.05;
    rotY = Math.PI / 2;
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
  (plane.material as StandardMaterial).backFaceCulling = false;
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
  const pitFloor = (cx: number, cz: number, sx: number, sz: number, y: number) =>
    ground(scene, lit, `pit${cx}${cz}y${y}`, cx, cz, sx, sz, y, 'bart_entrance_wall', 'plaza');

  pitFloor(
    (NE_PIT.minX + NE_PIT.maxX) / 2,
    (NE_PIT.minZ + NE_PIT.maxZ) / 2,
    NE_PIT.maxX - NE_PIT.minX,
    NE_PIT.maxZ - NE_PIT.minZ,
    -0.45,
  );
  pitFloor(
    (SW_PIT.minX + SW_PIT.maxX) / 2,
    (SW_PIT.minZ + SW_PIT.maxZ) / 2,
    SW_PIT.maxX - SW_PIT.minX,
    SW_PIT.maxZ - SW_PIT.minZ,
    -0.5,
  );

  const pitWall = (name: string, sx: number, sy: number, sz: number, x: number, z: number) =>
    boxSurf(scene, lit, name, sx, sy, sz, x, sy / 2, z, 'bart_entrance_wall', 'plaza');

  const swCx = (SW_PIT.minX + SW_PIT.maxX) / 2;
  const swCz = (SW_PIT.minZ + SW_PIT.maxZ) / 2;
  const swW = SW_PIT.maxX - SW_PIT.minX;
  const swD = SW_PIT.maxZ - SW_PIT.minZ;
  pitWall('swPitN', swW + 0.3, 2.8, 0.35, swCx, SW_PIT.maxZ + 0.2);
  pitWall('swPitS', swW + 0.3, 3.2, 0.35, swCx, SW_PIT.minZ - 0.2);
  pitWall('swPitW', 0.35, 3, swD, SW_PIT.minX - 0.15, swCz);
  pitWall('swPitE', 0.35, 2.6, swD, SW_PIT.maxX + 0.15, swCz);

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

  for (let s = 0; s < 14; s++) {
    const t = s / 14;
    const sx = SW_PIT.minX + 3 + (SW_PIT.maxX - SW_PIT.minX - 6) * t;
    const sz = SW_PIT.maxZ - 1.4 - (SW_PIT.maxZ - SW_PIT.minZ - 2.8) * t;
    const drop = -0.52 - s * 0.48;
    boxSurf(scene, lit, `swSt${s}`, 2.4, 0.2, 0.95, sx, drop + 0.1, sz, 'stairs_step', 'stairs');
  }

  const railCap = (name: string, sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
    boxSurf(scene, lit, name, sx, sy, sz, x, y, z, 'metal_dark', 'plaza');
  railCap('swRailTopW', swW + 0.5, 0.08, 0.22, swCx, 1.18, SW_PIT.minZ + 0.4);
  railCap('swRailTopE', swW + 0.5, 0.08, 0.22, swCx, 1.18, SW_PIT.maxZ - 0.35);
  railCap('swRailTopS', 0.22, 0.08, swD + 0.4, SW_PIT.minX + 0.35, 1.15, swCz);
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
  const mezzLen = 34;
  const mezzZ = -4;
  ground(scene, lit, 'mezzFloor', 0, mezzZ, 32, mezzLen, MEZZ_Y, 'bart_tile', 'concourse');
  boxSurf(scene, lit, 'mezzCeil', 32, 0.2, mezzLen, 0, MEZZ_Y + 4.6, mezzZ, 'platform_ceiling', 'concourse');

  for (let i = 0; i < 9; i++) {
    const az = mezzZ - mezzLen / 2 + i * 3.8 + 1.8;
    for (const side of [-1, 1] as const) {
      const arch = MeshBuilder.CreatePlane(`arch${i}${side}`, { width: 3.2, height: 1.4 }, scene);
      arch.position.set(side * 15.5, MEZZ_Y + 3.8, az);
      arch.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      arch.material = surfaceMaterial(scene, 'concrete_station', 'concourse', `arch${i}`);
      tag(arch, 'concourse');
      lit.push(arch);
    }
  }

  boxSurf(scene, lit, 'mezzW', 0.55, 4.4, mezzLen, -16, MEZZ_Y + 2.1, mezzZ, 'station_wall_tile', 'concourse');
  boxSurf(scene, lit, 'mezzE', 0.55, 4.4, mezzLen, 16, MEZZ_Y + 2.1, mezzZ, 'station_wall_tile', 'concourse');

  const gate = MeshBuilder.CreatePlane('fareGateBank', { width: 9, height: 2.5 }, scene);
  gate.position.set(0, MEZZ_Y + 1.35, -10.7);
  gate.rotation.y = Math.PI;
  gate.material = surfaceMaterial(scene, 'fare_gate', 'concourse', 'fareGate');
  tag(gate, 'concourse');
  lit.push(gate);

  const booth = boxSurf(scene, lit, 'agentBooth', 2.2, 2.6, 1.4, 6.5, MEZZ_Y + 1.3, -11.2, 'station_wall_tile', 'concourse');
  booth.metadata = { ...(booth.metadata ?? {}), sector: 'concourse' };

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

  const platStZ = -11.8;
  for (let s = 0; s < 8; s++) {
    ground(scene, lit, `platSt${s}`, 0, platStZ - s * 0.72, 2.3, 0.85, MEZZ_Y - 0.15 - s * 0.82, 'stairs_step', 'stairs');
  }

  for (const side of [-1, 1] as const) {
    ground(scene, lit, `trackBed${side}`, side * 6.2, platZ, 4.2, platLen * 0.85, PLATFORM_Y - 1.45, 'asphalt', 'platform');
    boxSurf(scene, lit, `trackWall${side}`, 0.5, 2.8, platLen * 0.8, side * 4.6, PLATFORM_Y - 0.6, platZ, 'concrete_station', 'platform');
  }
}

function buildSky(scene: Scene): Mesh {
  const sky = MeshBuilder.CreateSphere('skyDome', { diameter: 400, segments: 32, sideOrientation: Mesh.DOUBLESIDE }, scene);
  sky.isPickable = false;
  sky.infiniteDistance = true;
  sky.scaling.set(1, 0.62, 1);
  sky.position.y = 24;
  const mat = new StandardMaterial('skyMat', scene);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.emissiveColor.set(0.58, 0.76, 0.98);
  mat.diffuseColor.set(0, 0, 0);
  const grad = MeshBuilder.CreateDisc('skyHorizon', { radius: 280, tessellation: 48, sideOrientation: Mesh.DOUBLESIDE }, scene);
  grad.rotation.x = Math.PI / 2;
  grad.position.y = -2;
  grad.parent = sky;
  const gmat = new StandardMaterial('skyHorizonMat', scene);
  gmat.disableLighting = true;
  gmat.emissiveColor.set(0.82, 0.84, 0.78);
  gmat.diffuseColor.set(0, 0, 0);
  gmat.alpha = 0.55;
  grad.material = gmat;
  sky.material = mat;
  sky.isVisible = true;
  return sky;
}

function buildTrain(scene: Scene, lit: Mesh[], trainRoot: TransformNode) {
  trainRoot.position.set(0, PLATFORM_Y, -7.2);
  const shellSide = MeshBuilder.CreatePlane('trainSide', { width: 18, height: 2.85 }, scene);
  shellSide.position.set(0, 1.45, 0.3);
  shellSide.rotation.y = 0;
  shellSide.material = surfaceMaterial(scene, 'train_side', 'platform', 'trainSide');
  shellSide.parent = trainRoot;
  tag(shellSide, 'platform');
  lit.push(shellSide);

  const front = MeshBuilder.CreatePlane('trainFront', { width: 2.6, height: 2.6 }, scene);
  front.position.set(0, 1.4, -8.2);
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
  skyDome: Mesh;
  tunnelLights: Mesh[];
  doorPanels: Mesh[];
  litMeshes: Mesh[];
  propBillboards: PropBillboard[];
}

export function buildMission16World(scene: Scene): WorldRefs {
  registerMission16Colliders();
  const litMeshes: Mesh[] = [];
  const propBillboards: PropBillboard[] = [];

  const skyDome = buildSky(scene);
  buildStreets(scene, litMeshes);
  for (const f of FACADE_WALLS) addFacade(scene, litMeshes, f);
  buildMural(scene, litMeshes);
  buildEntrances(scene, litMeshes);
  buildStation(scene, litMeshes);

  const trainRoot = new TransformNode('trainRoot', scene);
  const doorPanels = buildTrain(scene, litMeshes, trainRoot);
  placeSprites(scene, litMeshes, propBillboards);

  const tunnelLights: Mesh[] = [];
  return { trainRoot, skyDome, tunnelLights, doorPanels, litMeshes, propBillboards };
}