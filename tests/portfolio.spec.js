import { test, expect } from '@playwright/test';
for (const viewport of [{ width: 390, height: 844 }, { width: 430, height: 932 }, { width: 1440, height: 900 }]) {
  test('cinematic flow ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/is-animated/);
    for (let chapter = 0; chapter < 6; chapter++) {
      await page.locator('.chapter-track a').nth(chapter).click();
      await expect(page.locator('#chapter-current')).toHaveText(String(chapter + 1).padStart(2, '0'));
      await expect(page.locator('.scene[aria-hidden="false"]')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('#chapter-current')).toHaveText('06');
    for (const scene of ['intro', 'photography', 'content', 'ai', 'digital']) {
      await expect(page.locator('#' + scene)).toHaveCSS('visibility', 'hidden');
    }
    await expect(page.locator('#contact')).toBeVisible();
    await page.getByRole('button', { name: 'Contact', exact: false }).click();
    await expect(page.locator('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Close contact information' }).click();
    await expect(page.locator('dialog')).not.toBeVisible();
    await page.screenshot({ path: 'test-results/contact-' + viewport.width + '-' + test.info().project.name + '.png' });
    await page.locator('.chapter-track a').first().click();
    await expect(page.locator('#chapter-current')).toHaveText('01');
    await page.screenshot({ path: 'test-results/intro-' + viewport.width + '-' + test.info().project.name + '.png' });
    expect(errors).toEqual([]);
  });
}
test('reduced motion, resize and preference changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/is-animated/);
  await expect(page.locator('.scene[inert]')).toHaveCount(0);
  await page.locator('.contact-shortcut').click();
  await expect(page.locator('#contact-title')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('html')).toHaveClass(/is-animated/);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.chapter-track a').last().click();
  await expect(page.locator('#chapter-current')).toHaveText('06');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.scene[inert]')).toHaveCount(0);
  await expect(page.locator('.scene[aria-hidden]')).toHaveCount(0);
});
test('without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:5173/');
  await expect(page.locator('h1')).toBeVisible();
  await page.locator('.contact-shortcut').click();
  await expect(page.locator('#contact-title')).toBeInViewport();
  await context.close();
});
test('continuous scroll keeps text exclusive and final screen clean', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto('/');
  for (const fraction of [0.08, 0.17, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.8, 0.9, 1, 0.97]) {
    await page.evaluate(f => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), fraction);
    await page.waitForTimeout(70);
    const visibleCopy = await page.locator('.scene-copy').evaluateAll(nodes => nodes.filter(node => {
      const style = getComputedStyle(node);
      return style.visibility !== 'hidden' && Number(style.opacity) > 0;
    }).length);
    expect(visibleCopy).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(page.locator('#chapter-current')).toHaveText('06');
  await expect(page.locator('.scene[aria-hidden="false"]')).toHaveCount(1);
});
