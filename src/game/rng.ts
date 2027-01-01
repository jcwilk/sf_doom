let seed = 0x5f3759df;

export function setSeed(next: number): void {
  seed = next >>> 0 || 1;
}

export function getSeed(): number {
  return seed;
}

export function random(): number {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 0x100000000;
}