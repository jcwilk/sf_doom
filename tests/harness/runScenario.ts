import type { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import type { GameEventName, ScenarioDef, ScenarioRunResult } from './types.ts';
import { playtestArtifactRoot } from './paths.ts';
import {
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
          await page.evaluate((name) => window.__sfdoom.action(name), step.name);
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
          await page.screenshot({ path: file });
          shots.push({ name: step.name, path: file });
          break;
        }
        case 'waitForEvent': {
          const ok = await page.evaluate(
            ({ event, timeoutMs }) => window.__sfdoom.waitForEvent(event, timeoutMs),
            { event: step.event, timeoutMs: step.timeoutMs ?? 5000 },
          );
          if (!ok) throw new Error(`Timed out waiting for ${step.event}`);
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
          await page.evaluate(
            async ({ cx, cy, endX, endY }) => {
              const el = document.getElementById('hud');
              if (!el) throw new Error('no hud');
              const mk = (x: number, y: number) => {
                const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
                return t;
              };
              el.dispatchEvent(
                new TouchEvent('touchstart', {
                  bubbles: true,
                  cancelable: true,
                  touches: [mk(cx, cy)],
                }),
              );
              for (let i = 1; i <= 12; i++) {
                const f = i / 12;
                const x = cx + (endX - cx) * f;
                const y = cy + (endY - cy) * f;
                el.dispatchEvent(
                  new TouchEvent('touchmove', {
                    bubbles: true,
                    cancelable: true,
                    touches: [mk(x, y)],
                  }),
                );
                for (let t = 0; t < 4; t++) window.__sfdoom.tick(0.05);
                await new Promise((r) => setTimeout(r, 8));
              }
              el.dispatchEvent(
                new TouchEvent('touchend', {
                  bubbles: true,
                  cancelable: true,
                  touches: [],
                }),
              );
            },
            { cx, cy, endX, endY },
          );
          break;
        }
        case 'approach': {
          const max = step.maxSteps ?? 120;
          const within = step.within ?? 1.75;
          for (let i = 0; i < max; i++) {
            const done = await page.evaluate(
              ({ x, y, within }) => {
                const s = window.__sfdoom.getState();
                const dx = x - s.px;
                const dy = y - s.py;
                const dist = Math.hypot(dx, dy);
                if (dist < within) return true;
                window.__sfdoom.setAngle(Math.atan2(dy, dx));
                window.__sfdoom.setInput({ moveF: 1, turn: 0 });
                window.__sfdoom.tick(0.05);
                return false;
              },
              { x: step.x, y: step.y, within },
            );
            if (done) break;
          }
          const dist = await page.evaluate(
            ({ x, y }) => {
              const s = window.__sfdoom.getState();
              return Math.hypot(s.px - x, s.py - y);
            },
            { x: step.x, y: step.y },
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