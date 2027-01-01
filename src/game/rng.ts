let seed = 42;

export function setSeed(n: number) {
  seed = n >>> 0 || 1;
}

export function getSeed() {
  return seed;
}

export function random() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
}