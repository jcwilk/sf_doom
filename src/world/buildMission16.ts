import { Color3 } from '@babylonjs/core/Maths/math';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import { registerMission16Colliders, BUILDING_LOTS, PLAZA_FEATURES, MISSION_Z_MIN, MISSION_Z_MAX, ROAD_HALF_W, SIDEWALK_W, SIXTEENTH_Z, buildingRowX, sidewalkWestX, sidewalkEastX } from './level16.ts';
import { surfaceMaterial, type SurfaceId } from './materials.ts';
import type { SectorId } from '../render/sectors.ts';
import { spriteBillboard } from '../textures/sprites.ts';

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
  m.material = surfaceMaterial(scene, surface, sector, name);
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

const CURB_H = 0.14;

function buildMissionStreet(scene: Scene, lit: Mesh[]) {
  const zMid = (MISSION_Z_MAX + MISSION_Z_MIN) / 2;
  const len = MISSION_Z_MAX - MISSION_Z_MIN;
  ground(scene, lit, 'missionAsphalt', 0, zMid, ROAD_HALF_W * 2, len, 0.02, 'asphalt', 'street');
  ground(scene, lit, 'swWest', sidewalkWestX(), zMid, SIDEWALK_W, len, 0.05, 'sidewalk', 'street');
  ground(scene, lit, 'swEast', sidewalkEastX(), zMid, SIDEWALK_W, len, 0.05, 'sidewalk', 'street');

  for (let z = MISSION_Z_MIN + 1; z < MISSION_Z_MAX; z += 2.4) {
    boxSurf(scene, lit, `yl${z}`, 0.18, 0.02, 1.2, 0, 0.04, z, 'asphalt_line_yellow', 'street');
  }
  for (let x = -ROAD_HALF_W + 0.8; x <= ROAD_HALF_W - 0.8; x += 2) {
    boxSurf(scene, lit, `dash${x}`, 0.8, 0.015, 0.12, x, 0.035, zMid + 8, 'asphalt_line_white', 'street');
  }

  const crossLen = 26;
  ground(scene, lit, '16thRoad', 0, SIXTEENTH_Z, crossLen, ROAD_HALF_W * 2 + 2, 0.021, 'asphalt', 'street');
  for (let i = -5; i <= 5; i++) {
    ground(scene, lit, `xw${i}`, i * 1.4, SIXTEENTH_Z, 0.9, SIDEWALK_W * 2 + ROAD_HALF_W * 2, 0.055, 'crosswalk', 'street');
  }

  boxSurf(scene, lit, 'curbW', 0.12, CURB_H, len, -ROAD_HALF_W - 0.06, CURB_H / 2, zMid, 'curb', 'street');
  boxSurf(scene, lit, 'curbE', 0.12, CURB_H, len, ROAD_HALF_W + 0.06, CURB_H / 2, zMid, 'curb', 'street');

  ground(scene, lit, 'plaza', 0, 5.5, 20, 16, 0.06, 'plaza_paver', 'plaza');
}

function buildFacades(scene: Scene, lit: Mesh[]) {
  for (const b of BUILDING_LOTS) {
    const rowX = buildingRowX(b.side);
    const sign = b.side === 'west' ? -1 : 1;
    const cx = rowX + sign * (b.depth / 2);
    const h = 2.8 + b.stories * 2.4;
    if (b.id !== 'wMural') {
      boxSurf(scene, lit, `${b.id}_blk`, b.depth, h, b.width, cx, 0, b.z, b.facade, 'street');
    }
    const cornY = h - 0.15;
    boxSurf(scene, lit, `${b.id}_corn`, b.depth + 0.1, 0.25, b.width + 0.08, cx, cornY, b.z, 'cornice', 'street');
    if (b.storefront) {
      const fx = cx - sign * (b.depth / 2 - 0.08);
      boxSurf(scene, lit, `${b.id}_store`, 0.12, 2.8, b.width * 0.65, fx, 0, b.z, 'storefront_glass', 'street');
      boxSurf(scene, lit, `${b.id}_door`, 0.14, 2.2, 1.1, fx, 0, b.z - 1.2, 'storefront_door', 'street');
      if (b.awning) {
        const aw = MeshBuilder.CreateBox(`${b.id}_awn`, { width: 0.35, height: 0.08, depth: b.width * 0.7 }, scene);
        aw.position.set(fx - sign * 0.4, 2.65, b.z);
        aw.material = surfaceMaterial(scene, b.awning, 'street');
        tag(aw, 'street');
        lit.push(aw);
      }
    }
    if (b.bayWindow) {
      const bx = cx - sign * (b.depth / 2 + 0.35);
      boxSurf(scene, lit, `${b.id}_bay`, 0.7, 1.5, 1.8, bx, 4.5, b.z, 'window_glass', 'street');
    }
    for (let sy = 1; sy < b.stories; sy++) {
      const wy = 2.2 + sy * 2.4;
      const wx = cx - sign * (b.depth / 2 - 0.06);
      boxSurf(scene, lit, `${b.id}_w${sy}`, 0.1, 1.1, 1.4, wx, wy, b.z + 1.2, 'window_glass', 'street');
      boxSurf(scene, lit, `${b.id}_w${sy}b`, 0.1, 1.1, 1.4, wx, wy, b.z - 1.2, 'window_glass', 'street');
    }
    if (b.id === 'wMural') {
      const mx = cx - sign * (b.depth / 2 + 0.02);
      const mural = MeshBuilder.CreatePlane('mural', { width: b.width - 0.5, height: 3.8 }, scene);
      mural.position.set(mx, 2.4, b.z);
      mural.rotation.y = sign > 0 ? -Math.PI / 2 : Math.PI / 2;
      mural.material = surfaceMaterial(scene, 'mural', 'plaza', 'muralMat');
      tag(mural, 'plaza');
      lit.push(mural);
    }
  }
}

function buildPlazaFeatures(scene: Scene, lit: Mesh[], props: PropBillboard[]) {
  for (const f of PLAZA_FEATURES) {
    if (f.kind === 'tree') {
      const trunk = boxSurf(scene, lit, `tr${f.x}`, 0.35, 2.2, 0.35, f.x, 0, f.z, 'metal_dark', 'plaza');
      trunk.isVisible = true;
      props.push(spriteBillboard(scene, lit, `palm_${f.x}`, f.x, 3.2, f.z, 'foliage_palm', 1.8, 2.4, 'plaza'));
    }
    if (f.kind === 'bench') {
      boxSurf(scene, lit, `bench${f.x}`, 1.4, 0.45, 0.5, f.x, 0.25, f.z, 'metal_dark', 'plaza');
    }
    if (f.kind === 'bart_sign') {
      boxSurf(scene, lit, 'signPost', 0.12, 2.6, 0.12, f.x, 0, f.z, 'metal_dark', 'plaza');
      const panel = MeshBuilder.CreatePlane('bartSign', { width: 1.3, height: 0.55 }, scene);
      panel.position.set(f.x + 0.7, 2.3, f.z);
      panel.rotation.y = -Math.PI / 4;
      panel.material = surfaceMaterial(scene, 'bart_sign', 'plaza', 'bartSignMat');
      tag(panel, 'plaza');
      lit.push(panel);
    }
  }
}

function buildStairwell(scene: Scene, lit: Mesh[]) {
  const openZ = -1.2;
  for (const side of [-1, 1] as const) {
    const sx = side * 8;
    for (let s = 0; s < 9; s++) {
      const z = openZ - s * 1.05;
      const y = -0.2 - s * 0.28;
      ground(scene, lit, `st${side}${s}`, sx, z, 3.2, 1, y, 'concrete_station', 'stairs');
    }
  }
  boxSurf(scene, lit, 'railN', 17, 0.9, 0.12, 0, 0.35, -6.2, 'metal_dark', 'stairs');
  boxSurf(scene, lit, 'railW', 0.12, 0.9, 5, -8.5, 0.35, -3.5, 'metal_dark', 'stairs');
  boxSurf(scene, lit, 'railE', 0.12, 0.9, 5, 8.5, 0.35, -3.5, 'metal_dark', 'stairs');

  boxSurf(scene, lit, 'entRailS', 5.5, 0.75, 0.12, -5.8, 0.38, -1.4, 'metal_dark', 'plaza');
  boxSurf(scene, lit, 'entRailN', 5.5, 0.75, 0.12, -5.8, 0.38, 1.7, 'metal_dark', 'plaza');
  boxSurf(scene, lit, 'entRailW', 0.12, 0.75, 3.4, -8.2, 0.38, 0.2, 'metal_dark', 'plaza');
}

function buildStation(scene: Scene, lit: Mesh[]) {
  const yf = -4.85;
  ground(scene, lit, 'concFloor', 0, -12, 22, 18, yf, 'bart_tile', 'concourse');
  boxSurf(scene, lit, 'concCeil', 22, 0.2, 18, 0, yf + 3.25, -12, 'concrete_station', 'concourse');
  const meshes = lit;
  const shell = (name: string, sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
    boxSurf(scene, meshes, name, sx, sy, sz, x, y, z, 'concrete_station', 'concourse');
  shell('cW', 0.8, 3.6, 18, -11, yf + 1.6, -12);
  shell('cE', 0.8, 3.6, 18, 11, yf + 1.6, -12);
  shell('cN', 22, 3.6, 0.8, 0, yf + 1.6, -21);
  shell('cS', 22, 3.6, 0.8, 0, yf + 1.6, -4);

  for (let i = -1; i <= 1; i++) {
    boxSurf(scene, lit, `gateL${i}`, 0.14, 1.25, 0.14, i * 1.5 - 0.65, yf + 0.62, -8.05, 'metal_dark', 'concourse');
    boxSurf(scene, lit, `gateR${i}`, 0.14, 1.25, 0.14, i * 1.5 + 0.65, yf + 0.62, -8.05, 'metal_dark', 'concourse');
    boxSurf(scene, lit, `gateA${i}`, 1.15, 0.1, 0.14, i * 1.5, yf + 1.05, -8.1, 'bart_sign', 'concourse');
  }

  const yp = -9.35;
  ground(scene, lit, 'platFloor', 0, -17.5, 36, 10, yp, 'concrete_station', 'platform');
  boxSurf(scene, lit, 'platCeil', 36, 0.2, 10, 0, yp + 3.35, -17.5, 'concrete_station', 'platform');
  boxSurf(scene, lit, 'pW', 0.8, 3.6, 10, -18.5, yp + 1.6, -17.5, 'concrete_station', 'platform');
  boxSurf(scene, lit, 'pE', 0.8, 3.6, 10, 18.5, yp + 1.6, -17.5, 'concrete_station', 'platform');
  boxSurf(scene, lit, 'pN', 36, 3.6, 0.8, 0, yp + 1.6, -22.5, 'concrete_station', 'platform');
}

function buildTrain(scene: Scene, lit: Mesh[], trainRoot: TransformNode) {
  trainRoot.position.set(0, -9.35, -17.5);
  const shell = boxSurf(scene, lit, 'trainShell', 3.4, 2.9, 13.5, 0, 1.5, 0, 'train_side', 'train');
  shell.parent = trainRoot;
  shell.isVisible = false;

  const carFloor = ground(scene, lit, 'carFloor', 0, 0, 2.7, 11.5, 0.05, 'bart_tile', 'train');
  carFloor.parent = trainRoot;
  const carCeil = boxSurf(scene, lit, 'carCeil', 2.7, 0.12, 11.5, 0, 2.45, 0, 'train_interior', 'train');
  carCeil.parent = trainRoot;

  for (const side of [-1.25, 1.25] as const) {
    const wall = MeshBuilder.CreatePlane(`carWall${side}`, { width: 11, height: 2.2 }, scene);
    wall.parent = trainRoot;
    wall.position.set(side, 1.2, 0);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.material = surfaceMaterial(scene, 'train_interior', 'train');
    tag(wall, 'train');
    lit.push(wall);
    for (let z = -4; z <= 4; z += 2.5) {
      const win = MeshBuilder.CreatePlane(`win${side}${z}`, { width: 1.1, height: 0.85 }, scene);
      win.parent = trainRoot;
      win.position.set(side * 1.26, 1.45, z);
      win.rotation.y = wall.rotation.y;
      win.material = surfaceMaterial(scene, 'window_glass', 'train');
      tag(win, 'train');
      lit.push(win);
    }
    for (let z = -3.5; z <= 3.5; z += 2.2) {
      boxSurf(scene, lit, `seat${side}${z}`, 0.45, 0.55, 0.45, side * 0.65, 0.35, z, 'train_seat', 'train').parent =
        trainRoot;
    }
  }

  const doors: Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const door = boxSurf(scene, lit, `door${side}`, 0.1, 2.05, 1.15, side * 1.55, 1.05, 0, 'metal_dark', 'train');
    door.parent = trainRoot;
    doors.push(door);
  }
  boxSurf(scene, lit, 'carEndFront', 2.6, 2.1, 0.12, 0, 1.05, -5.65, 'train_interior', 'train').parent = trainRoot;
  boxSurf(scene, lit, 'carEndBack', 2.6, 2.1, 0.12, 0, 1.05, 5.65, 'train_interior', 'train').parent = trainRoot;
  return doors;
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

  buildMissionStreet(scene, litMeshes);
  buildFacades(scene, litMeshes);
  buildPlazaFeatures(scene, litMeshes, propBillboards);
  buildStairwell(scene, litMeshes);
  buildStation(scene, litMeshes);

  const trainRoot = new TransformNode('trainRoot', scene);
  const doorPanels = buildTrain(scene, litMeshes, trainRoot);

  for (const lx of [-14, 0, 14]) {
    boxSurf(scene, litMeshes, `lampP${lx}`, 0.2, 5.5, 0.2, lx, 0, 9.5, 'metal_dark', 'street');
    const bulb = MeshBuilder.CreateBox(`lampB${lx}`, { width: 0.5, height: 0.15, depth: 0.35 }, scene);
    bulb.position.set(lx, 5.6, 9.5);
    const lm = new StandardMaterial(`lb${lx}`, scene);
    lm.disableLighting = true;
    lm.emissiveColor = new Color3(1, 0.95, 0.75);
    lm.diffuseColor = Color3.Black();
    bulb.material = lm;
    tag(bulb, 'street');
    litMeshes.push(bulb);
  }

  const tunnelLights: Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const bulb = MeshBuilder.CreateBox(`tun${i}`, { width: 3.5, height: 0.15, depth: 0.6 }, scene);
    bulb.position.set(0, -6.8, -23 - i * 5);
    const tm = new StandardMaterial(`tl${i}`, scene);
    tm.disableLighting = true;
    tm.emissiveColor = new Color3(0.85, 0.9, 0.95);
    tm.diffuseColor = Color3.Black();
    bulb.material = tm;
    tag(bulb, 'concourse');
    tunnelLights.push(bulb);
    litMeshes.push(bulb);
  }

  propsSprites(scene, litMeshes, propBillboards);

  return { trainRoot, tunnelLights, doorPanels, litMeshes, propBillboards };
}

function propsSprites(scene: Scene, lit: Mesh[], props: PropBillboard[]) {
  props.push(spriteBillboard(scene, lit, 'trash1', -3.5, 0, 9, 'trash', 0.5, 0.65, 'plaza'));
  props.push(spriteBillboard(scene, lit, 'trash2', 9, 0, -3, 'trash', 0.5, 0.65, 'street'));
}