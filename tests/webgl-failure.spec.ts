import { test, expect } from '@playwright/test';

test('shows graphics error when WebGL context cannot be created', async ({ page }) => {
  await page.addInitScript(() => {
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
  });

  await page.goto('?seed=42');
  await page.waitForFunction(() => window.__sfdoom && window.__sfdoom.ready === false);

  const gfx = page.locator('#gfx-error');
  await expect(gfx).toBeVisible();
  await expect(page.locator('#gfx-error-detail')).toContainText(/WebGL/i);
  await expect(page.locator('#click-lock-hint')).toHaveClass(/hidden/);
});