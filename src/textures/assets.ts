import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';

const base = import.meta.env.BASE_URL ?? '/sf_doom/';

const cache = new Map<string, Texture>();

export type AssetTex =
  | 'brick'
  | 'brick1'
  | 'stone'
  | 'brbrick'
  | 'tile_floor'
  | 'tile_floor2'
  | 'concrete_flat'
  | 'ceiling'
  | 'asphalt';

const FILES: Record<AssetTex, string> = {
  brick: 'assets/textures/brick_wall.png',
  brick1: 'assets/textures/brick1_wall.png',
  stone: 'assets/textures/stonew1_wall.png',
  brbrick: 'assets/textures/brbrick_wall.png',
  tile_floor: 'assets/textures/floor5_1.png',
  tile_floor2: 'assets/textures/floor6_2.png',
  concrete_flat: 'assets/textures/floor0_1.png',
  ceiling: 'assets/textures/ceil3_2.png',
  asphalt: 'assets/textures/floor4_8.png',
};

export function assetTexture(scene: Scene, key: AssetTex, name: string): Texture {
  const path = `${base}${FILES[key]}`;
  const ckey = `${key}:${path}`;
  const hit = cache.get(ckey);
  if (hit) return hit;
  const tex = new Texture(path, scene, false, true, Texture.NEAREST_SAMPLINGMODE);
  tex.name = name;
  cache.set(ckey, tex);
  return tex;
}

export async function loadPlayPal(): Promise<Uint8Array> {
  const url = `${base}assets/palette/playpal.bin`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`playpal fetch ${res.status}`);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}