import { FRAME_H, STATUS_H, VIEW_H, VIEW_W } from '../config.ts';
import type { GameState } from '../game/state.ts';

export const PHONE_W = 72;
export const PHONE_H = 88;

const hudBase = import.meta.env.BASE_URL ?? '/sf_doom/';
let phoneHandImg: HTMLImageElement | null = null;

export function loadHudSprites() {
  phoneHandImg = new Image();
  phoneHandImg.src = `${hudBase}assets/sf/phone_hand.png`;
}
export const MESSAGE_BAR_X = 8;
export const MESSAGE_BAR_Y = VIEW_H + 6;
export const MESSAGE_BAR_W = VIEW_W - PHONE_W - 20;

export function setupHudCanvas(canvas: HTMLCanvasElement) {
  canvas.width = VIEW_W;
  canvas.height = FRAME_H;
}

export function hudMessageFont() {
  return 'bold 11px "Courier New", monospace';
}

export function layoutMessageLines(
  measure: (t: string) => number,
  message: string,
  maxW: number,
): { fits: boolean; lines: string[] } {
  const words = message.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (measure(test) <= maxW) line = test;
    else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  const fits = lines.length <= 2 && lines.every((l) => measure(l) <= maxW);
  return { fits, lines };
}

function drawPhone(ctx: CanvasRenderingContext2D, raised: boolean) {
  const r = activePhoneRect(raised);
  if (phoneHandImg?.complete && phoneHandImg.naturalWidth > 0) {
    ctx.drawImage(phoneHandImg, r.x, r.y, r.w, r.h);
    if (raised) {
      ctx.fillStyle = 'rgba(144,176,192,0.35)';
      ctx.fillRect(r.x + 8, r.y + 10, r.w - 16, 18);
    }
    return;
  }
  ctx.fillStyle = raised ? '#3a4858' : '#2a3038';
  ctx.fillRect(r.x, r.y, r.w, r.h);
}

function drawStatusBar(ctx: CanvasRenderingContext2D, state: GameState) {
  const y = VIEW_H;
  ctx.fillStyle = '#1a1818';
  ctx.fillRect(0, y, VIEW_W, STATUS_H);
  ctx.fillStyle = '#3c3428';
  for (let i = 0; i < VIEW_W; i += 4) {
    ctx.fillStyle = (i >> 2) % 2 ? '#342c24' : '#2a2420';
    ctx.fillRect(i, y, 4, STATUS_H);
  }
  ctx.fillStyle = '#48a848';
  ctx.fillRect(2, y + 4, VIEW_W - 4, 10);

  const hour = Math.floor(state.timeOfDay * 24);
  const mins = Math.floor((state.timeOfDay * 24 - hour) * 60);
  const tod =
    hour >= 22 || hour < 6 ? 'NIGHT' : hour >= 18 ? 'DUSK' : hour >= 6 && hour < 9 ? 'MORN' : 'DAY';
  ctx.fillStyle = '#b0c8b0';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText(`${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${tod}`, 10, y + 24);

  ctx.fillStyle = '#90a890';
  ctx.fillText(`TKT ${state.collect.tickets}`, 110, y + 24);
  ctx.fillText(`PHO ${state.collect.photos.length}`, 170, y + 24);

  if (state.message && state.messageUntil > 0) {
    ctx.fillStyle = '#d8e0a8';
    ctx.font = hudMessageFont();
    const msgW = VIEW_W - PHONE_W - 24;
    const laid = layoutMessageLines((t) => ctx.measureText(t).width, state.message, msgW);
    laid.lines.slice(0, 1).forEach((ln) => {
      ctx.fillText(ln, 8, y + 38);
    });
  }

  drawPhone(ctx, state.phoneRaised);
}

function drawTransitMap(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.fillStyle = '#080c10';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = '#f0a030';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 300);
  ctx.lineTo(160, 260);
  ctx.lineTo(300, 200);
  ctx.lineTo(480, 120);
  ctx.stroke();
  const stops = [
    { label: '16th St', x: 160, y: 260, lx: 172, ly: 276 },
    { label: '24th St', x: 480, y: 120, lx: 492, ly: 136 },
  ];
  ctx.font = 'bold 11px "Courier New", monospace';
  for (const s of stops) {
    ctx.fillStyle = '#080c10';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0a030';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e8d8a0';
    ctx.fillText(s.label, s.lx, s.ly);
  }
  const px = Math.max(40, Math.min(VIEW_W - 44, 160 + (state.px + 10) * 4));
  const py = Math.max(64, Math.min(VIEW_H - 20, 260 + (state.pz - 4) * 2));
  ctx.fillStyle = '#40e050';
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0e8f0';
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.fillText('YOU', px + 8, py + 4);
  ctx.fillStyle = '#c0d0e0';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText('MUNI / BART — 16TH MISSION', 24, 32);
  ctx.fillStyle = '#88a0b0';
  ctx.font = '11px "Courier New", monospace';
  ctx.fillText('Mission slice — tap M to close', 24, 52);
}

export function drawHud(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.transitMapOpen) {
    drawTransitMap(ctx, state);
  }
  drawStatusBar(ctx, state);
}

export function messageBarRect() {
  return {
    x: MESSAGE_BAR_X,
    y: MESSAGE_BAR_Y,
    w: MESSAGE_BAR_W,
    h: 28,
  };
}

export function activePhoneRect(_raised: boolean) {
  return {
    x: VIEW_W - PHONE_W - 6,
    y: VIEW_H + STATUS_H - PHONE_H - 4,
    w: PHONE_W - 8,
    h: PHONE_H,
  };
}

export function rectsIntersect(a: { x: number; y: number; w: number; h: number }, b: typeof a) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}