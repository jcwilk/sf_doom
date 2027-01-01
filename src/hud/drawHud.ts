import { VIEW_W, VIEW_H } from '../engine/constants.ts';
import type { GameState } from '../game/gameState.ts';
import { currentMap, skyForTime } from '../game/gameState.ts';

const STATUS_H = 48;

export function setupHudCanvas(canvas: HTMLCanvasElement) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H + STATUS_H;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
}

export function drawHud(ctx: CanvasRenderingContext2D, state: GameState) {
  const w = VIEW_W;
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(0, VIEW_H, w, STATUS_H);

  ctx.fillStyle = '#6b4';
  ctx.fillRect(0, VIEW_H, 80, STATUS_H);
  ctx.fillStyle = '#111';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText('SF', 16, VIEW_H + 28);

  const map = currentMap(state);
  ctx.fillStyle = '#ccc';
  ctx.font = '12px "Courier New", monospace';
  ctx.fillText(map.name, 90, VIEW_H + 18);
  ctx.fillText(`Photos:${state.collect.photos.length}  Tickets:${state.collect.tickets}  Signs:${state.collect.signs.length}`, 90, VIEW_H + 34);

  const tod = formatTod(state.timeOfDay);
  ctx.fillText(`Time:${tod}`, 400, VIEW_H + 18);
  ctx.fillText(state.missionDone ? 'Mission: DONE' : 'Mission: 24th mural photo', 400, VIEW_H + 34);

  if (state.messageUntil > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(8, VIEW_H - 36, w - 16, 28);
    ctx.fillStyle = '#ff6';
    ctx.fillText(state.message.slice(0, 70), 14, VIEW_H - 16);
  }

  if (state.transitMapOpen) {
    drawTransitMap(ctx, state);
  }
}

function formatTod(t: number): string {
  const mins = Math.floor(t * 24 * 60);
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 || 12;
  return `${hr}:${m.toString().padStart(2, '0')} ${ap}`;
}

function drawTransitMap(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.fillStyle = 'rgba(0,0,0,0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H + STATUS_H);
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(120, 200);
  ctx.lineTo(520, 200);
  ctx.stroke();
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillStyle = state.mapId === '16th-plaza' ? '#6f6' : '#888';
  ctx.fillText('16TH ST', 80, 210);
  ctx.fillStyle = state.mapId === '24th-plaza' || state.mapId === 'bart-car' ? '#6f6' : '#888';
  ctx.fillText('24TH ST', 480, 210);
  const future = ['CIVIC CTR', 'POWELL', 'CASTRO'];
  future.forEach((name, i) => {
    ctx.fillStyle = '#444';
    ctx.fillText(name, 200 + i * 100, 280);
  });
  ctx.fillStyle = '#fff';
  ctx.fillText('BART Mission Line — Transit Map (M to close)', 140, 80);
  const sky = skyForTime(state.timeOfDay);
  ctx.fillStyle = `rgb(${sky.top[0]},${sky.top[1]},${sky.top[2]})`;
  ctx.fillRect(40, 320, 60, 40);
  ctx.fillStyle = '#ccc';
  ctx.font = '12px monospace';
  ctx.fillText('Time of day shifts while you play', 120, 345);
}