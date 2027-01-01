import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import { assetTexture, type AssetTex } from './assets.ts';

export type TexKind =
  | 'asphalt'
  | 'sidewalk'
  | 'brick'
  | 'stucco'
  | 'awning_red'
  | 'window'
  | 'metal'
  | 'tile'
  | 'concrete'
  | 'mural';

function palette(kind: TexKind): string[] {
  switch (kind) {
    case 'asphalt':
      return ['#1a1a22', '#22222c', '#2a2a34', '#30303a'];
    case 'sidewalk':
      return ['#8a8078', '#9a9088', '#7a7268', '#b0a898'];
    case 'brick':
      return ['#6a3a32', '#7a4438', '#5a2e28', '#8a5040'];
    case 'stucco':
      return ['#c4b8a4', '#b0a490', '#d0c4b0', '#a89884'];
    case 'awning_red':
      return ['#a02030', '#c02838', '#801828', '#e03848'];
    case 'window':
      return ['#283848', '#384858', '#182030', '#506070'];
    case 'metal':
      return ['#505860', '#606870', '#404850', '#788088'];
    case 'tile':
      return ['#c8c0b4', '#b0a8a0', '#d8d0c8', '#989088'];
    case 'concrete':
      return ['#909088', '#a0a098', '#808078', '#b0b0a8'];
    case 'mural':
      return ['#e85040', '#40a0d0', '#f0c030', '#283030', '#d070a0', '#50c080'];
    default:
      return ['#888', '#aaa', '#666', '#ccc'];
  }
}

function pick(p: string[], i: number, j: number, n = 4) {
  return p[((i * 7 + j * 13) >>> 0) % n];
}

const ASSET_KIND: Partial<Record<TexKind, AssetTex>> = {
  asphalt: 'asphalt',
  sidewalk: 'concrete_flat',
  brick: 'brick',
  stucco: 'stone',
  metal: 'brbrick',
  tile: 'tile_floor',
  concrete: 'concrete_flat',
};

export function makePixelTexture(scene: Scene, name: string, kind: TexKind, w = 64, h = 64) {
  const assetKey = ASSET_KIND[kind];
  if (assetKey) return assetTexture(scene, assetKey, name);
  const tex = new DynamicTexture(name, { width: w, height: h }, scene, false);
  tex.wrapU = Texture.CLAMP_ADDRESSMODE;
  tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const p = palette(kind);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c = pick(p, x, y);
      if (kind === 'brick' && y % 8 < 1) c = pick(p, x + 2, y, 2);
      if (kind === 'awning_red' && y % 6 < 2) c = p[1];
      if (kind === 'window' && x % 16 < 2 && y % 16 < 2) c = '#101820';
      if (kind === 'mural') {
        const u = x / w;
        const v = y / h;
        if (u < 0.15 || u > 0.92) c = '#1a1820';
        else if (v < 0.12) c = '#283038';
        else if (u > 0.2 && u < 0.45 && v > 0.2 && v < 0.55) c = '#e04050';
        else if (u > 0.45 && u < 0.7 && v > 0.25 && v < 0.6) c = '#40a8d8';
        else if (u > 0.55 && u < 0.85 && v > 0.55 && v < 0.85) c = '#f0c040';
        else if ((u * 12 + v * 8) % 5 === 0) c = '#c060a0';
        else c = p[(Math.floor(v * 6) + Math.floor(u * 4)) % p.length];
      }
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  tex.update(false);
  tex.updateSamplingMode(Texture.NEAREST_NEAREST);
  return tex;
}

export function makeZombieFrames(scene: Scene): Texture[] {
  const frames: Texture[] = [];
  for (let f = 0; f < 3; f++) {
    const tex = new DynamicTexture(`zombie${f}`, { width: 32, height: 48 }, scene, false);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle = '#201828';
    ctx.fillRect(0, 0, 32, 48);
    const wobble = f === 1 ? 1 : f === 2 ? -1 : 0;
    ctx.fillStyle = '#70d050';
    ctx.fillRect(10 + wobble, 6, 12, 10);
    ctx.fillStyle = '#402050';
    ctx.fillRect(8, 16, 16, 18);
    ctx.fillStyle = '#90e060';
    ctx.fillRect(6 + wobble, 34, 8, 12);
    ctx.fillRect(18 - wobble, 34, 8, 12);
    ctx.fillStyle = '#f0f0a0';
    ctx.fillRect(12, 8, 3, 3);
    ctx.fillRect(17, 8, 3, 3);
    tex.update(false);
    tex.updateSamplingMode(Texture.NEAREST_NEAREST);
    frames.push(tex);
  }
  return frames;
}

export function makePropTextures(scene: Scene) {
  const trash = new DynamicTexture('propTrash', { width: 16, height: 20 }, scene, false);
  const tc = trash.getContext() as CanvasRenderingContext2D;
  tc.fillStyle = '#283038';
  tc.fillRect(4, 8, 8, 12);
  tc.fillStyle = '#404850';
  tc.fillRect(3, 6, 10, 3);
  trash.update(false);
  trash.updateSamplingMode(Texture.NEAREST_NEAREST);

  const news = new DynamicTexture('propNews', { width: 18, height: 24 }, scene, false);
  const nc = news.getContext() as CanvasRenderingContext2D;
  nc.fillStyle = '#304858';
  nc.fillRect(2, 4, 14, 16);
  nc.fillStyle = '#c04038';
  nc.fillRect(3, 5, 12, 5);
  nc.fillStyle = '#e8e0c8';
  nc.fillRect(4, 12, 10, 6);
  news.update(false);
  news.updateSamplingMode(Texture.NEAREST_NEAREST);

  const sign = new DynamicTexture('propSign', { width: 20, height: 28 }, scene, false);
  const sc = sign.getContext() as CanvasRenderingContext2D;
  sc.fillStyle = '#485060';
  sc.fillRect(8, 18, 4, 10);
  sc.fillStyle = '#b83838';
  sc.fillRect(2, 2, 16, 14);
  sc.fillStyle = '#f0e8c0';
  sc.fillRect(4, 5, 12, 6);
  sign.update(false);
  sign.updateSamplingMode(Texture.NEAREST_NEAREST);

  return { trash, news, sign };
}

export function makeClipperTexture(scene: Scene) {
  const tex = new DynamicTexture('clipper', { width: 24, height: 16 }, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = '#2860b0';
  ctx.fillRect(0, 0, 24, 16);
  ctx.fillStyle = '#f0f0e8';
  ctx.fillRect(4, 4, 16, 8);
  ctx.fillStyle = '#183870';
  ctx.fillRect(6, 6, 12, 4);
  tex.update(false);
  tex.updateSamplingMode(Texture.NEAREST_NEAREST);
  return tex;
}