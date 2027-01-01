import { FRAME_H, VIEW_H, VIEW_W } from '../config.ts';

export function applyFrameSize(frame: HTMLElement, hudCanvas: HTMLCanvasElement, vw: number, vh: number) {
  const scale = Math.min(vw / VIEW_W, vh / FRAME_H);
  const w = Math.floor(VIEW_W * scale);
  const h = Math.floor(FRAME_H * scale);
  frame.style.width = `${w}px`;
  frame.style.height = `${h}px`;
  hudCanvas.style.width = `${w}px`;
  hudCanvas.style.height = `${h}px`;
  const game = document.getElementById('game') as HTMLCanvasElement | null;
  if (game) {
    game.style.width = `${w}px`;
    game.style.height = `${Math.floor((VIEW_W / VIEW_W) * (VIEW_H / FRAME_H) * h)}px`;
  }
}