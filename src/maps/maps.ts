import type { GameMap } from '../engine/map.ts';

function rectWalls(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tex: number,
  inner: number,
  outer = -1,
): import('../engine/map.ts').WallDef[] {
  return [
    { x1: x0, y1: y0, x2: x1, y2: y0, texture: tex, sectorFront: inner, sectorBack: outer },
    { x1: x1, y1: y0, x2: x1, y2: y1, texture: tex, sectorFront: inner, sectorBack: outer },
    { x1: x1, y1: y1, x2: x0, y2: y1, texture: tex, sectorFront: inner, sectorBack: outer },
    { x1: x0, y1: y1, x2: x0, y2: y0, texture: tex, sectorFront: inner, sectorBack: outer },
  ];
}

export function map16thPlaza(): GameMap {
  const walls = [
    ...rectWalls(0, 0, 24, 24, 3, 0),
    { x1: 6, y1: 10, x2: 14.5, y2: 10, texture: 3, sectorFront: 0, sectorBack: 1 },
    { x1: 16.5, y1: 10, x2: 18, y2: 10, texture: 3, sectorFront: 0, sectorBack: 1 },
    { x1: 18, y1: 10, x2: 18, y2: 11.3, texture: 3, sectorFront: 0, sectorBack: 1 },
    { x1: 18, y1: 13.8, x2: 18, y2: 18, texture: 3, sectorFront: 0, sectorBack: 1 },
    { x1: 18, y1: 18, x2: 6, y2: 18, texture: 3, sectorFront: 0, sectorBack: 1 },
    { x1: 6, y1: 18, x2: 6, y2: 10, texture: 3, sectorFront: 0, sectorBack: 1 },
    { x1: 20, y1: 4, x2: 23, y2: 4, texture: 4, sectorFront: 0, sectorBack: -1 },
    { x1: 23, y1: 4, x2: 23, y2: 9, texture: 4, sectorFront: 0, sectorBack: -1 },
    { x1: 23, y1: 9, x2: 20, y2: 9, texture: 4, sectorFront: 0, sectorBack: -1 },
    { x1: 20, y1: 9, x2: 20, y2: 4, texture: 4, sectorFront: 0, sectorBack: -1 },
    { x1: 21, y1: 9, x2: 22, y2: 9, texture: 1, sectorFront: 0, sectorBack: -1, portal: 'board-bart' },
    { x1: 0, y1: 0, x2: 0, y2: 24, texture: 0, sectorFront: -1, sectorBack: 0 },
    { x1: 0, y1: 0, x2: 8, y2: 0, texture: 0, sectorFront: -1, sectorBack: 0 },
    { x1: 0, y1: 24, x2: 24, y2: 24, texture: 0, sectorFront: -1, sectorBack: 0 },
    { x1: 2, y1: 3, x2: 5, y2: 3, texture: 0, sectorFront: 0, sectorBack: -1 },
    { x1: 5, y1: 3, x2: 5, y2: 7, texture: 0, sectorFront: 0, sectorBack: -1 },
    { x1: 5, y1: 7, x2: 2, y2: 7, texture: 0, sectorFront: 0, sectorBack: -1 },
    { x1: 2, y1: 7, x2: 2, y2: 3, texture: 0, sectorFront: 0, sectorBack: -1 },
  ];
  return {
    id: '16th-plaza',
    name: '16th St Mission',
    walls,
    sectors: [
      { floorZ: 0, ceilZ: 4, floorTex: 3, ceilTex: 0, light: 220 },
      { floorZ: 0.4, ceilZ: 4.4, floorTex: 3, ceilTex: 0, light: 200 },
    ],
    playerStart: { x: 12, y: 14, angle: -Math.PI / 2 },
    things: [
      { id: 'board', kind: 'board', x: 19.2, y: 11.8, label: 'BART' },
      { id: 'ticket1', kind: 'ticket', x: 14, y: 12 },
      { id: 'sign16', kind: 'sign', x: 10, y: 11, label: '16TH ST MISSION' },
      { id: 'photo16', kind: 'photo', x: 8, y: 15, label: 'Plaza view' },
      { id: 'z1', kind: 'zombie', x: 4, y: 16 },
      { id: 'z2', kind: 'zombie', x: 6, y: 20 },
      { id: 'z3', kind: 'zombie', x: 3, y: 18 },
    ],
    bounds: { minX: 0.5, maxX: 23.5, minY: 0.5, maxY: 23.5 },
  };
}

export function mapTrain(): GameMap {
  const walls = [
    ...rectWalls(0, 0, 14, 4, 1, 0),
    { x1: 0.1, y1: 2, x2: 0.1, y2: 3.2, texture: 1, sectorFront: 0, sectorBack: -1 },
    { x1: 13.9, y1: 2, x2: 13.9, y2: 3.2, texture: 1, sectorFront: 0, sectorBack: -1 },
    { x1: 13, y1: 0, x2: 14, y2: 0, texture: 7, sectorFront: 0, sectorBack: -1, portal: 'exit-bart' },
  ];
  return {
    id: 'bart-car',
    name: 'BART Train',
    walls,
    sectors: [{ floorZ: 0, ceilZ: 3.2, floorTex: 1, ceilTex: 1, light: 235 }],
    playerStart: { x: 2, y: 2, angle: 0 },
    things: [],
    bounds: { minX: 0.8, maxX: 13.2, minY: 0.8, maxY: 3.2 },
  };
}

/** 24th: plaza south, Balmy Alley open to the north (mural on north wall). */
export function map24thPlaza(): GameMap {
  const walls = [
    ...rectWalls(0, 0, 22, 22, 3, 0),
    { x1: 0, y1: 0, x2: 0, y2: 22, texture: 0, sectorFront: -1, sectorBack: 0 },
    { x1: 0, y1: 22, x2: 22, y2: 22, texture: 0, sectorFront: -1, sectorBack: 0 },
    // station headhouse (gap at y=13 for plaza → alley)
    { x1: 7, y1: 13, x2: 9.2, y2: 13, texture: 6, sectorFront: 0, sectorBack: -1 },
    { x1: 10.8, y1: 13, x2: 13, y2: 13, texture: 6, sectorFront: 0, sectorBack: -1 },
    { x1: 7, y1: 13, x2: 7, y2: 17, texture: 6, sectorFront: 0, sectorBack: -1 },
    // gap below y=15 so plaza exit can walk east into Balmy Alley
    { x1: 13, y1: 15, x2: 13, y2: 17, texture: 6, sectorFront: 0, sectorBack: -1 },
  ];
  // Balmy Alley sides + mural end cap (open from plaza to the south)
  walls.push(
    { x1: 13.5, y1: 7.2, x2: 13.5, y2: 11.4, texture: 0, sectorFront: 0, sectorBack: -1 },
    { x1: 20.5, y1: 7.5, x2: 20.5, y2: 11.4, texture: 0, sectorFront: 0, sectorBack: -1 },
    { x1: 14, y1: 6, x2: 21, y2: 6, texture: 2, sectorFront: 0, sectorBack: -1 },
  );
  return {
    id: '24th-plaza',
    name: '24th St Mission',
    walls,
    sectors: [{ floorZ: 0, ceilZ: 4, floorTex: 3, ceilTex: 0, light: 215 }],
    playerStart: { x: 10, y: 15.5, angle: -Math.PI / 2 },
    things: [
      { id: 'mural', kind: 'photo', x: 17.5, y: 7.2, label: 'Balmy Alley mural' },
      { id: 'sign24', kind: 'sign', x: 10, y: 14.2, label: '24TH ST MISSION' },
      { id: 'exit', kind: 'exit', x: 10, y: 13 },
    ],
    bounds: { minX: 0.5, maxX: 21.5, minY: 0.5, maxY: 21.5 },
  };
}

export const ALL_MAPS = {
  '16th-plaza': map16thPlaza,
  'bart-car': mapTrain,
  '24th-plaza': map24thPlaza,
};