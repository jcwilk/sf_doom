import type { MapZone } from '../config.ts';
import { PLAYER_HEIGHT } from '../config.ts';
import * as rng from './rng.ts';
import { isTestboxLevel, getActiveLevel } from '../../levels/registry.ts';
import type { LevelLayer } from '../level/layers.ts';

export type Phase = 'explore' | 'train' | 'missionComplete';

export interface Zombie {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  wanderT: number;
  bumpCooldown: number;
  frame: number;
  frameT: number;
}

export interface Collectible {
  id: string;
  kind: 'ticket' | 'photo';
  x: number;
  z: number;
  taken: boolean;
}

export interface GameState {
  mapId: MapZone;
  layer: LevelLayer;
  px: number;
  pz: number;
  angle: number;
  py: number;
  stunUntil: number;
  message: string;
  messageUntil: number;
  missionDone: boolean;
  collect: { tickets: number; photos: string[] };
  zombies: Zombie[];
  collectibles: Collectible[];
  trainProgress: number;
  trainArrived: boolean;
  trainDoorsClosed: boolean;
  trainDoorAnim: number;
  trainRiding: boolean;
  phoneRaised: boolean;
  transitMapOpen: boolean;
  timeOfDay: number;
  phase: Phase;
  fareGatePassed: boolean;
}

function applyLevelBootstrap(state: GameState) {
  if (!isTestboxLevel()) return;
  const level = getActiveLevel();
  const ps = level.map.things.find((t) => t.kind === 'player_start');
  if (ps) {
    state.px = ps.x;
    state.pz = ps.z;
    state.angle = ps.yaw ?? state.angle;
  }
  state.zombies = [];
  state.collectibles = [];
  state.message = 'Testbox: walls, steps, window, sky court';
  state.messageUntil = 6;
}

export function createInitialState(seed: number, fastTime: boolean): GameState {
  rng.setSeed(seed);
  const state: GameState = {
    mapId: '16th-plaza',
    layer: 'street',
    px: -11,
    pz: 22,
    angle: -Math.PI / 2,
    py: PLAYER_HEIGHT,
    stunUntil: 0,
    message: 'Explore 16th & Mission. Clipper card on the plaza. Photograph the mural.',
    messageUntil: 8,
    missionDone: false,
    collect: { tickets: 0, photos: [] },
    zombies: spawnZombies(),
    collectibles: [
      { id: 'clipper', kind: 'ticket', x: 8, z: 11, taken: false },
      { id: 'mural', kind: 'photo', x: -12.4, z: -6, taken: false },
    ],
    trainProgress: 0,
    trainArrived: false,
    trainDoorsClosed: false,
    trainDoorAnim: 0,
    trainRiding: false,
    phoneRaised: false,
    transitMapOpen: false,
    timeOfDay: fastTime ? 0.35 : 0.28,
    phase: 'explore',
    fareGatePassed: false,
  };
  applyLevelBootstrap(state);
  return state;
}

function spawnZombies(): Zombie[] {
  const spots = [
    { id: 'z1', x: 13.2, z: 19.05 },
    { id: 'z2', x: 16, z: 28 },
    { id: 'z3', x: 30, z: 14 },
  ];
  return spots.map((s) => ({
    ...s,
    vx: 0,
    vz: 0,
    wanderT: s.id === 'z1' ? 1e6 : rng.random() * 3,
    bumpCooldown: 0,
    frame: 0,
    frameT: 0,
  }));
}

export function resetZombies(state: GameState) {
  state.zombies = spawnZombies();
}

export function zoneFootY(mapId: MapZone): number {
  if (mapId === 'bart-car') return -13.5;
  return 0;
}