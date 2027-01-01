import type { Page } from '@playwright/test';

export interface LayoutAssertResult {
  ok: boolean;
  errors: string[];
}

export async function assertViewportLayout(page: Page): Promise<LayoutAssertResult> {
  const errors: string[] = [];
  const m = await page.evaluate(() => window.__sfdoom.getLayoutMetrics());

  if (!m.gameHidden) errors.push('offscreen #game buffer is visible');
  if (m.overflowsViewport) errors.push('frame overflows viewport');
  const minFill = m.viewportW >= 800 ? 0.9 : 0.88;
  if (m.fillRatio < minFill) {
    errors.push(`frame fill ${m.fillRatio.toFixed(2)} < ${minFill} of limiting dimension`);
  }
  if (Math.abs(m.frameW - m.hudW) > 2 || Math.abs(m.frameH - m.hudH) > 2) {
    errors.push('hud canvas CSS size does not match frame');
  }
  if (!m.startHidden) errors.push('start overlay still visible after dismissStart');
  const [r, g, b, a] = m.statusBarSample;
  if (!(g > 100 && r < 120 && a === 255)) {
    errors.push(`status bar pixel not visible (sample rgba=${r},${g},${b},${a})`);
  }

  const canvases = await page.locator('#game-frame canvas:not([aria-hidden])').count();
  if (canvases !== 1) errors.push(`expected 1 visible canvas, got ${canvases}`);

  return { ok: errors.length === 0, errors };
}

const TRAIN_BOARDING_MESSAGE = 'On BART to 24th St. Walk the car or wait for arrival.';

export async function assertMessageFitsBar(page: Page): Promise<LayoutAssertResult> {
  const errors: string[] = [];
  await page.evaluate((msg) => {
    window.__sfdoom.teleport('bart-car', 7, 2, 0);
    window.__sfdoom.setMessage(msg, 6);
  }, TRAIN_BOARDING_MESSAGE);
  const layout = await page.evaluate(() => window.__sfdoom.getMessageLayout());
  if (!layout.fits) {
    errors.push(
      `message does not fit bar (${JSON.stringify(layout.lines)} vs "${layout.message}")`,
    );
  }
  return { ok: errors.length === 0, errors };
}

export async function assertMessagePhoneNoOverlap(page: Page): Promise<LayoutAssertResult> {
  const errors: string[] = [];
  await page.evaluate(() => {
    window.__sfdoom.teleport('bart-car', 7, 2, 0);
    window.__sfdoom.setInput({ moveF: 0 });
    window.__sfdoom.tick(0.05);
  });
  const layout = await page.evaluate(() => window.__sfdoom.getOverlayLayout());
  if (layout.intersects) {
    errors.push(
      `message bar intersects phone (message=${JSON.stringify(layout.message)} phone=${JSON.stringify(layout.phone)})`,
    );
  }
  return { ok: errors.length === 0, errors };
}

export async function assertTransitMapOpaque(page: Page): Promise<LayoutAssertResult> {
  const errors: string[] = [];
  await page.evaluate(() => {
    window.__sfdoom.teleport('16th-plaza', 8, 14, 0);
    window.__sfdoom.tick(0.05);
    window.__sfdoom.action('toggleMap');
  });
  await page.waitForTimeout(100);

  const px = await page.evaluate(() => {
    const center = window.__sfdoom.sampleHudPixel(320, 200);
    const label = window.__sfdoom.sampleHudPixel(80, 210);
    return { center, label };
  });

  for (const [name, [r, g, b, a]] of [
    ['center', px.center],
    ['label', px.label],
  ] as const) {
    if (a < 255) errors.push(`${name} alpha ${a} < 255`);
    const lum = (r + g + b) / 3;
    if (name === 'center' && lum > 40) {
      errors.push(`center pixel too bright (${r},${g},${b}) — world bleeding through`);
    }
  }

  const [lr, lg, lb] = px.label;
  const zombiePurple = lb > 140 && lg < 90 && lr > 70 && lr < 200;
  if (zombiePurple) errors.push('map label region looks like sprite bleed');

  await page.evaluate(() => window.__sfdoom.action('toggleMap'));

  return { ok: errors.length === 0, errors };
}