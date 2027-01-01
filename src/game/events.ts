export type GameEventName =
  | 'mission.started'
  | 'train.boarded'
  | 'train.arrived:24th'
  | 'photo.taken:mural'
  | 'photo.taken:plaza'
  | 'collectible.picked:ticket'
  | 'collectible.noted:sign'
  | 'hazard.hit:zombie'
  | 'map.opened'
  | 'map.closed'
  | 'mission.completed'
  | 'tod.changed'
  | 'photo.blocked';

const log: GameEventName[] = [];
const listeners = new Set<(e: GameEventName) => void>();

export function emit(event: GameEventName): void {
  log.push(event);
  for (const fn of listeners) fn(event);
}

export function getEvents(): GameEventName[] {
  return [...log];
}

export function clearEvents(): void {
  log.length = 0;
}

export function onEvent(fn: (e: GameEventName) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}