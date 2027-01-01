export {
  emit,
  clearEvents,
  getEvents,
  getSimEvents,
  eventsSnapshot,
  emitLegacy,
  configureEventBus,
  addEventSink,
  type GameEventName,
} from '../events/bus.ts';
export type { SimEvent, SimEventType, AreaName } from '../events/catalog.ts';