import { expect, type Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import type { GameEventName, ScenarioDef, ScenarioRunResult } from './types.ts';
import { playtestArtifactRoot } from './paths.ts';
import {
  assertMessageFitsBar,
  assertMessagePhoneNoOverlap,
  assertTransitMapOpaque,
  assertViewportLayout,
} from './layoutAssert.ts';

export const ARTIFACT_ROOT = playtestArtifactRoot();

type SfDoom = {
  ready: boolean;
  reset: (seed?: number) => void;
  clearEvents: () => void;
  getEvents: () => GameEventName[];
  teleport: (map: string, x: number, y: number, angle?: number) => void;
  tick: (dt: number) => void;
  action: (name: 'interact' | 'photo' | 'toggleMap') => void;
  setInput: (partial: Record<string, unknown>) => void;
  setTimeScale: (n: number) => void;
  setTrainRideSeconds: (sec: number) => void;
  setTimeOfDay: (t: number) => void;
  waitForEvent: (e: GameEventName, timeoutMs?: number) => Promise<boolean>;
};

export async function runScenario(
  page: Page,
  scenario: ScenarioDef,
  viewportId: string,
): Promise<ScenarioRunResult> {
  const shots: { name: string; path: string }[] = [];
  const dir = path.join(ARTIFACT_ROOT, viewportId, scenario.id);
  fs.mkdirSync(dir, { recursive: true });

  let error: string | undefined;
  let eventsSeen: GameEventName[] = [];
  const layoutErrors: string[] = [];

  try {
    await page.goto(`/?seed=42&fasttime=1`);
    await page.waitForFunction(() => (window as unknown as { __sfdoom?: { ready?: boolean } }).__sfdoom?.ready);

    for (const step of scenario.steps) {
      switch (step.type) {
        case 'reset':
          await page.evaluate((seed) => {
            window.__sfdoom.reset(seed);
          }, step.seed ?? 42);
          break;
        case 'wait':
          await page.waitForTimeout(step.ms);
          break;
        case 'tick':
          await page.evaluate(
            ({ dt, times }) => {
              for (let i = 0; i < times; i++) window.__sfdoom.tick(dt);
            },
            { dt: step.dt, times: step.times },
          );
          break;
        case 'setInput':
          await page.evaluate((input) => window.__sfdoom.setInput(input), step.input);
          break;
        case 'action':
          await page.evaluate((name) => {
            window.__sfdoom.action(name);
            window.__sfdoom.tick(1 / 60);
          }, step.name);
          break;
        case 'teleport':
          await page.evaluate(
            (t) => window.__sfdoom.teleport(t.map, t.x, t.y, t.angle ?? 0),
            step,
          );
          break;
        case 'setTimeScale':
          await page.evaluate((n) => window.__sfdoom.setTimeScale(n), step.scale);
          break;
        case 'setTrainRideSeconds':
          await page.evaluate((n) => window.__sfdoom.setTrainRideSeconds(n), step.sec);
          break;
        case 'setTimeOfDay':
          await page.evaluate((t) => window.__sfdoom.setTimeOfDay(t), step.t);
          break;
        case 'screenshot': {
          const file = path.join(dir, `${step.name}.png`);
          const b64 = await page.evaluate(() => {
            const game = document.getElementById('game') as HTMLCanvasElement | null;
            const hud = document.getElementById('hud') as HTMLCanvasElement | null;
            if (!game || !hud) return null;
            const out = document.createElement('canvas');
            out.width = game.width;
            out.height = game.height + hud.height;
            const ctx = out.getContext('2d');
            if (!ctx) return null;
            ctx.drawImage(game, 0, 0);
            ctx.drawImage(hud, 0, game.height);
            return out.toDataURL('image/png').split(',')[1] ?? null;
          });
          if (!b64) throw new Error('screenshot export failed');
          fs.writeFileSync(file, Buffer.from(b64, 'base64'));
          shots.push({ name: step.name, path: file });
          break;
        }
        case 'waitForEvent': {
          const timeoutMs = step.timeoutMs ?? 5000;
          try {
            await expect
              .poll(() => page.evaluate((ev) => window.__sfdoom.getEvents().includes(ev), step.event), {
                timeout: timeoutMs,
              })
              .toBe(true);
          } catch {
            throw new Error(`Timed out waiting for ${step.event}`);
          }
          break;
        }
        case 'dismissStart':
          await page.evaluate(() => {
            window.__sfdoom.dismissStart();
            window.__sfdoom.tick(1 / 30);
          });
          await page.waitForTimeout(80);
          break;
        case 'assertLayout': {
          const layout = await assertViewportLayout(page);
          if (!layout.ok) layoutErrors.push(...layout.errors);
          break;
        }
        case 'assertMessagePhoneNoOverlap': {
          const overlap = await assertMessagePhoneNoOverlap(page);
          if (!overlap.ok) layoutErrors.push(...overlap.errors);
          break;
        }
        case 'assertMessageFitsBar': {
          const fit = await assertMessageFitsBar(page);
          if (!fit.ok) layoutErrors.push(...fit.errors);
          break;
        }
        case 'assertMapOpaque': {
          const map = await assertTransitMapOpaque(page);
          if (!map.ok) layoutErrors.push(...map.errors);
          break;
        }
        case 'setAngle':
          await page.evaluate((a) => window.__sfdoom.setAngle(a), step.angle);
          break;
        case 'assertEventAbsent': {
          const events = await page.evaluate(() => window.__sfdoom.getEvents());
          if (events.includes(step.event)) {
            throw new Error(`Unexpected event: ${step.event}`);
          }
          break;
        }
        case 'touchDrag': {
          const box = await page.locator('#hud').boundingBox();
          if (!box) throw new Error('no #hud bounding box');
          await page.evaluate(() => {
            const s = window.__sfdoom.getState();
            (window as unknown as { __touchStart?: { px: number; py: number } }).__touchStart = {
              px: s.px,
              py: s.py,
            };
          });
          const cx = box.x + box.width / 2;
          const cy = box.y + box.height * 0.55;
          const endX = cx + (step.dx ?? 0);
          const endY = cy + step.dy;
          const cdp = await page.context().newCDPSession(page);
          const pt = (x: number, y: number) => ({ x: Math.round(x), y: Math.round(y) });
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [pt(cx, cy)],
          });
          const frames = step.frames ?? 18;
          for (let i = 1; i <= frames; i++) {
            const f = i / frames;
            await cdp.send('Input.dispatchTouchEvent', {
              type: 'touchMove',
              touchPoints: [pt(cx + (endX - cx) * f, cy + (endY - cy) * f)],
            });
            await page.waitForTimeout(step.frameMs ?? 45);
          }
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchEnd',
            touchPoints: [],
          });
          await page.waitForTimeout(120);
          break;
        }
        case 'walkTo': {
          const maxTicks = step.maxTicks ?? 3000;
          await page.evaluate(
            ({ waypoint, maxTicks }) => {
              window.__sfdoom.walkTo(waypoint);
              for (let i = 0; i < maxTicks; i++) {
                window.__sfdoom.tick(1);
                const walking = (window.__sfdoom.host as { isWalkingActive: () => boolean }).isWalkingActive();
                if (!walking) break;
              }
            },
            { waypoint: step.waypoint, maxTicks },
          );
          break;
        }
        case 'approach': {
          const max = step.maxSteps ?? 120;
          const within = step.within ?? 1.75;
          for (let i = 0; i < max; i++) {
            const done = await page.evaluate(
              ({ x, z, within }) => {
                const s = window.__sfdoom.getState();
                const dx = x - s.px;
                const dz = z - s.pz;
                const dist = Math.hypot(dx, dz);
                if (dist < within) return true;
                window.__sfdoom.setAngle(Math.atan2(dz, dx));
                window.__sfdoom.setInput({ moveF: 1, turn: 0 });
                window.__sfdoom.tick(0.05);
                return false;
              },
              { x: step.x, z: step.y, within },
            );
            if (done) break;
          }
          const dist = await page.evaluate(
            ({ x, z }) => {
              const s = window.__sfdoom.getState();
              return Math.hypot(s.px - x, s.pz - z);
            },
            { x: step.x, z: step.y },
          );
          if (dist > within + 0.15) {
            throw new Error(`approach failed: still ${dist.toFixed(2)} from (${step.x},${step.y})`);
          }
          break;
        }
        case 'assertMoved': {
          const moved = await page.evaluate((minDist) => {
            const s = window.__sfdoom.getState() as { px: number; py: number };
            const start = (window as unknown as { __touchStart?: { px: number; py: number } }).__touchStart;
            if (!start) return false;
            const d = Math.hypot(s.px - start.px, s.py - start.py);
            return d >= minDist;
          }, step.minDist);
          if (!moved) {
            const pos = await page.evaluate(() => window.__sfdoom.getState());
            throw new Error(`player did not move enough (at ${JSON.stringify(pos)})`);
          }
          break;
        }
        default:
          break;
      }
    }

    eventsSeen = await page.evaluate(() => window.__sfdoom.getEvents() as GameEventName[]);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    eventsSeen = await page
      .evaluate(() => window.__sfdoom?.getEvents?.() ?? [])
      .catch(() => []);
  }

  const missingEvents = scenario.expectEvents.filter((e) => !eventsSeen.includes(e));
  return {
    scenarioId: scenario.id,
    viewportId,
    pass: !error && missingEvents.length === 0 && layoutErrors.length === 0,
    missingEvents,
    eventsSeen,
    screenshots: shots,
    layoutErrors: layoutErrors.length ? layoutErrors : undefined,
    error,
  };
}