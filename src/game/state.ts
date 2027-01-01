import type { MapZone } from '../config.ts';
import { PLAYER_HEIGHT } from '../config.ts';
import * as rng from './rng.ts';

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

export function createInitialState(seed: number, fastTime: boolean): GameState {
  rng.setSeed(seed);
  return {
    mapId: '16th-plaza',
    px: -5.5,
    pz: 11,
    angle: -Math.PI / 2,
    py: PLAYER_HEIGHT,
    stunUntil: 0,
    message: 'Explore 16th & Mission. Clipper card on the plaza. Photograph the mural.',
    messageUntil: 8,
    missionDone: false,
    collect: { tickets: 0, photos: [] },
    zombies: spawnZombies(),
    collectibles: [
      { id: 'clipper', kind: 'ticket', x: 3.5, z: 2.5, taken: false },
      { id: 'mural', kind: 'photo', x: -15, z: 6, taken: false },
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
}

function spawnZombies(): Zombie[] {
  const spots = [
    { id: 'z1', x: 5.5, z: 5 },
    { id: 'z2', x: 12, z: 4 },
    { id: 'z3', x: 9, z: 8 },
  ];
  return spots.map((s) => ({
    ...s,
    vx: 0,
    vz: 0,
    wanderT: rng.random() * 3,
    bumpCooldown: 0,
    frame: 0,
    frameT: 0,
  }));
}

export function resetZombies(state: GameState) {
  state.zombies = spawnZombies();
}

export function zoneFootY(mapId: MapZone): number {
  if (mapId === 'bart-car') return -9.35;
  return 0;
}