import { VIEW_W, VIEW_H, STATUS_H, FRAME_H } from '../engine/constants.ts';
import { MESSAGE_BAR_H, MESSAGE_BAR_W, MESSAGE_BAR_X, MESSAGE_BAR_Y } from '../layout/viewOverlays.ts';
import { hudMessageFont, layoutMessageLines, messageLineHeight } from '../layout/messageLayout.ts';
import type { GameState } from '../game/gameState.ts';
import { currentMap, skyForTime } from '../game/gameState.ts';

export { STATUS_H };

export function setupHudCanvas(canvas: HTMLCanvasElement) {
  canvas.width = VIEW_W;
  canvas.height = FRAME_H;
}

export function drawHud(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.transitMapOpen) {
    drawTransitMap(ctx, state);
    return;
  }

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
  ctx.fillText(
    `Photos:${state.collect.photos.length}  Tickets:${state.collect.tickets}  Signs:${state.collect.signs.length}`,
    90,
    VIEW_H + 34,
  );

  const tod = formatTod(state.timeOfDay);
  ctx.fillText(`Time:${tod}`, 400, VIEW_H + 18);
  ctx.fillText(state.missionDone ? 'Mission: DONE' : 'Mission: 24th mural photo', 400, VIEW_H + 34);

  if (state.messageUntil > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(MESSAGE_BAR_X, MESSAGE_BAR_Y, MESSAGE_BAR_W, MESSAGE_BAR_H);
    ctx.fillStyle = '#ff6';
    ctx.font = hudMessageFont();
    const { lines } = layoutMessageLines((t) => ctx.measureText(t).width, state.message, MESSAGE_BAR_W);
    ctx.save();
    ctx.beginPath();
    ctx.rect(MESSAGE_BAR_X, MESSAGE_BAR_Y, MESSAGE_BAR_W, MESSAGE_BAR_H);
    ctx.clip();
    const lh = messageLineHeight();
    const baseY = MESSAGE_BAR_Y + lh + 2;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], MESSAGE_BAR_X + 6, baseY + i * lh);
    }
    ctx.restore();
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
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, VIEW_W, FRAME_H);

  ctx.strokeStyle = '#888';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, 218);
  ctx.lineTo(VIEW_W - 60, 218);
  ctx.stroke();

  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = state.mapId === '16th-plaza' ? '#6f6' : '#aaa';
  ctx.fillText('16TH', 50, 206);
  ctx.fillStyle = state.mapId === '24th-plaza' || state.mapId === 'bart-car' ? '#6f6' : '#aaa';
  ctx.fillText('24TH', VIEW_W - 90, 206);

  ctx.font = '11px "Courier New", monospace';
  const future = [
    { name: 'CIVIC', x: 170 },
    { name: 'POWELL', x: 290 },
    { name: 'CASTRO', x: 410 },
  ];
  for (const f of future) {
    ctx.fillStyle = '#9a9a9a';
    ctx.fillText(f.name, f.x, 272);
  }

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px "Courier New", monospace';
  const title = 'BART Mission Line';
  ctx.fillText(title, (VIEW_W - ctx.measureText(title).width) / 2, 72);
  ctx.fillStyle = '#999';
  ctx.font = '11px "Courier New", monospace';
  const sub = '(M to close)';
  ctx.fillText(sub, (VIEW_W - ctx.measureText(sub).width) / 2, 92);

  const sky = skyForTime(state.timeOfDay);
  ctx.fillStyle = `rgb(${sky.top[0]},${sky.top[1]},${sky.top[2]})`;
  ctx.fillRect(48, FRAME_H - 72, 48, 36);
  ctx.fillStyle = '#bbb';
  ctx.font = '10px monospace';
  ctx.fillText('Time shifts as you play', 108, FRAME_H - 48);
}