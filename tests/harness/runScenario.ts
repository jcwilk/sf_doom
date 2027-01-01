import type { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import type { GameEventName, ScenarioDef, ScenarioRunResult } from './types.ts';
import { playtestArtifactRoot } from './paths.ts';
import { assertTransitMapOpaque, assertViewportLayout } from './layoutAssert.ts';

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
        case 'assertMapOpaque': {
          const map = await assertTransitMapOpaque(page);
          if (!map.ok) layoutErrors.push(...map.errors);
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