import { VIEW_W, FRAME_H } from '../engine/constants.ts';

const INTEGER_FIT_MIN_FRACTION = 0.85;

export function computeFrameScale(viewportW: number, viewportH: number): number {
  const scaleW = viewportW / VIEW_W;
  const scaleH = viewportH / FRAME_H;
  const fit = Math.min(scaleW, scaleH);
  // Narrow phones: fit width/height without clipping (fractional).
  if (fit < 1) return fit;
  const intFit = Math.floor(fit);
  if (intFit >= 1 && intFit >= INTEGER_FIT_MIN_FRACTION * fit) return intFit;
  return fit;
}

export function applyFrameSize(
  frame: HTMLElement,
  hudCanvas: HTMLCanvasElement,
  viewportW: number,
  viewportH: number,
): number {
  const scale = computeFrameScale(viewportW, viewportH);
  const cssW = VIEW_W * scale;
  const cssH = FRAME_H * scale;
  frame.style.width = `${cssW}px`;
  frame.style.height = `${cssH}px`;
  hudCanvas.style.width = `${cssW}px`;
  hudCanvas.style.height = `${cssH}px`;
  return scale;
}