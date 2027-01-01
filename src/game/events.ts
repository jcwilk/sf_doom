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

export function emit(event: GameEventName): void {
  log.push(event);
}

export function getEvents(): GameEventName[] {
  return [...log];
}

export function clearEvents(): void {
  log.length = 0;
}