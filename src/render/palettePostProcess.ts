import { Effect } from '@babylonjs/core/Materials/effect';
import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { Scene } from '@babylonjs/core/scene';

Effect.ShadersStore['paletteFragmentShader'] = `
    precision highp float;
    varying vec2 vUV;
    uniform sampler2D textureSampler;
    uniform sampler2D paletteSampler;
    void main(void) {
        vec3 c = texture2D(textureSampler, vUV).rgb;
        vec3 best = c;
        float bestD = 1e9;
        for (int i = 0; i < 256; i++) {
            float u = (float(i) + 0.5) / 256.0;
            vec3 p = texture2D(paletteSampler, vec2(u, 0.5)).rgb;
            vec3 d = p - c;
            float dist = dot(d, d);
            if (dist < bestD) {
                bestD = dist;
                best = p;
            }
        }
        gl_FragColor = vec4(best, 1.0);
    }
`;

export function createPaletteTexture(scene: Scene, rgb: Uint8Array) {
  const data = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    data[i * 4] = rgb[i * 3] ?? 0;
    data[i * 4 + 1] = rgb[i * 3 + 1] ?? 0;
    data[i * 4 + 2] = rgb[i * 3 + 2] ?? 0;
    data[i * 4 + 3] = 255;
  }
  return RawTexture.CreateRGBATexture(data, 256, 1, scene, false, false);
}

export function attachPalettePostProcess(camera: Camera, scene: Scene, paletteRgb: Uint8Array) {
  const palTex = createPaletteTexture(scene, paletteRgb);
  const pp = new PostProcess(
    'doomPalette',
    'palette',
    [],
    ['paletteSampler'],
    1,
    camera,
    undefined,
    undefined,
    true,
  );
  pp.onApply = (effect) => {
    effect.setTexture('paletteSampler', palTex);
  };
  return pp;
}