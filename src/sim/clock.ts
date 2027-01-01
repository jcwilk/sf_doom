import { SIM_DT } from './constants.ts';

export class SimClock {
  tick = 0;
  /** Simulated time in seconds (tick * SIM_DT). */
  time = 0;

  constructor(startTick = 0) {
    this.tick = startTick;
    this.time = startTick * SIM_DT;
  }

  advance(steps = 1) {
    this.tick += steps;
    this.time = this.tick * SIM_DT;
  }

  setTick(t: number) {
    this.tick = t;
    this.time = t * SIM_DT;
  }
}