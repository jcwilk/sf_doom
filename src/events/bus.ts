import type { SimEvent, SimEventType } from './catalog.ts';

export type EventSink = (line: string) => void;

let log: SimEvent[] = [];
let sinks: EventSink[] = [];
let jsonlFileSink: EventSink | null = null;
let echoConsole = false;

export function configureEventBus(opts?: { jsonlSink?: EventSink; echoConsole?: boolean }) {
  if (opts?.jsonlSink) jsonlFileSink = opts.jsonlSink;
  if (opts?.echoConsole !== undefined) echoConsole = opts.echoConsole;
}

export function emitSim(event: SimEvent) {
  log.push(event);
  const line = JSON.stringify(event);
  if (echoConsole && typeof console !== 'undefined') {
    console.debug('[sfdoom]', line);
  }
  for (const s of sinks) s(line);
  jsonlFileSink?.(line);
}

export function addEventSink(s: EventSink) {
  sinks.push(s);
}

export function clearSimEvents() {
  log = [];
}

export function getSimEvents(): readonly SimEvent[] {
  return log;
}

export function getSimEventsOfType<T extends SimEventType>(type: T): Extract<SimEvent, { type: T }>[] {
  return log.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);
}

export function eventsSnapshot(): SimEvent[] {
  return [...log];
}

/** Legacy string events for thin Playwright adapters. */
export type GameEventName =
  | 'mission.started'
  | 'train.boarded'
  | 'train.arrived:24th'
  | 'photo.taken:mural'
  | 'photo.taken:plaza'
  | 'collectible.picked:ticket'
  | 'hazard.hit:zombie'
  | 'map.opened'
  | 'map.closed'
  | 'mission.completed'
  | 'tod.changed'
  | 'photo.blocked';

const legacyLog: GameEventName[] = [];

function pushLegacy(name: GameEventName) {
  legacyLog.push(name);
}

export function emitLegacy(name: GameEventName) {
  pushLegacy(name);
}

export function getEvents(): GameEventName[] {
  return [...legacyLog];
}

export function clearEvents() {
  legacyLog.length = 0;
  clearSimEvents();
}

export function bridgeLegacyFromSim(event: SimEvent) {
  switch (event.type) {
    case 'mission_started':
      pushLegacy('mission.started');
      break;
    case 'boarded_train':
      pushLegacy('train.boarded');
      break;
    case 'ride_arrived':
      pushLegacy('train.arrived:24th');
      break;
    case 'photo_taken':
      if (event.subject === 'mural') pushLegacy('photo.taken:mural');
      break;
    case 'photo_blocked':
      pushLegacy('photo.blocked');
      break;
    case 'collectible_picked':
      if (event.kind === 'ticket') pushLegacy('collectible.picked:ticket');
      break;
    case 'zombie_bump':
      pushLegacy('hazard.hit:zombie');
      break;
    case 'map_opened':
      pushLegacy('map.opened');
      break;
    case 'map_closed':
      pushLegacy('map.closed');
      break;
    case 'mission_updated':
      if (event.done) pushLegacy('mission.completed');
      break;
    case 'time_of_day_changed':
      pushLegacy('tod.changed');
      break;
    default:
      break;
  }
}

export function emit(event: SimEvent) {
  emitSim(event);
  bridgeLegacyFromSim(event);
}