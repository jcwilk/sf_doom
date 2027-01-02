import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { VIEWPORTS } from './scenarios/index.ts';
import { playtestArtifactRoot } from './harness/paths.ts';

const outDir = path.join(playtestArtifactRoot(), 'webgl-failure');

const webglStub = () => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    contextId: string,
    options?: CanvasRenderingContext2DSettings,
  ) {
    if (
      contextId === 'webgl' ||
      contextId === 'webgl2' ||
      contextId === 'experimental-webgl'
    ) {
      return null;
    }
    return orig.call(this, contextId, options);
  };
};

async function assertGfxErrorFitsFrame(page: import('@playwright/test').Page) {
  const fit = await page.evaluate(() => {
    const frame = document.getElementById('game-frame');
    const gfx = document.getElementById('gfx-error');
    if (!frame || !gfx || gfx.classList.contains('hidden')) return { ok: false, reason: 'missing' };
    const fr = frame.getBoundingClientRect();
    const vw = window.innerWidth;
    if (fr.width > vw + 1) {
      return { ok: false, reason: `frame wider than viewport (${fr.width} > ${vw})` };
    }
    const texts = gfx.querySelectorAll('strong, span, code');
    for (const el of texts) {
      const r = el.getBoundingClientRect();
      if (r.width < 1) continue;
      if (r.left < fr.left - 2 || r.right > fr.right + 2) {
        return {
          ok: false,
          reason: `text overflows frame: ${el.id || el.tagName} L${r.left} R${r.right} frame ${fr.left}-${fr.right}`,
        };
      }
    }
    const scrollW = gfx.scrollWidth;
    const clientW = gfx.clientWidth;
    if (scrollW > clientW + 2) {
      return { ok: false, reason: `gfx-error horizontal scroll ${scrollW} > ${clientW}` };
    }
    return { ok: true, frameW: fr.width, frameH: fr.height };
  });
  expect(fit.ok, fit.reason ?? 'layout check failed').toBe(true);
}

for (const vp of VIEWPORTS) {
  test(`WebGL unavailable: readable error at ${vp.id} (${vp.width}×${vp.height})`, async ({ browser }) => {
    fs.mkdirSync(outDir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.deviceScaleFactor,
    });
    const page = await context.newPage();
    await page.addInitScript(webglStub);

    await page.goto('?seed=42');
    await page.waitForFunction(() => window.__sfdoom && window.__sfdoom.ready === false);

    await expect(page.locator('#gfx-error')).toBeVisible();
    await expect(page.locator('#gfx-error-title')).toContainText(/couldn't start WebGL/i);
    await expect(page.locator('#gfx-error-detail')).toContainText(/WebGL/i);
    await expect(page.locator('#click-lock-hint')).toHaveClass(/hidden/);

    await assertGfxErrorFitsFrame(page);

    await page.screenshot({
      path: path.join(outDir, `webgl-failure-${vp.id}.png`),
      fullPage: false,
    });
    await context.close();
  });
}