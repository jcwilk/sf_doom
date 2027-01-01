let tick = 0;
let ts = 0;

export function setEventContext(nextTick: number, nextTs: number) {
  tick = nextTick;
  ts = nextTs;
}

export function eventContext() {
  return { tick, ts };
}