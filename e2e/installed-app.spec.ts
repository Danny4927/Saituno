import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('installed app', () => {
  test.beforeEach(async ({ page }) => {
    // The iOS home-screen flag is the one installed-app signal a test tab can set.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
    });
    await page.goto('/');
    await expect(page.getByTestId('app-screen')).toBeVisible();
  });

  test('shows the app screen without any website elements', async ({ page }) => {
    await expect(page.locator('app-home-page, footer, a, select')).toHaveCount(0);
    await expect(page.getByText('Präzise Rückmeldung in Echtzeit')).toHaveCount(0);
    await expect(page.locator('body')).toHaveCSS('overscroll-behavior-y', 'none');
  });

  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [844, 390],
    [1024, 768]
  ] as const) {
    test(`fits ${width}x${height} without scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const id of ['open-sheet', 'app-note', 'app-mode', 'string-E2', 'tuner-toggle']) {
        await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
      }
      const overflow = await page.locator('ion-content').evaluate(async (element) => {
        const content = element as HTMLElement & { getScrollElement(): Promise<HTMLElement> };
        const scroller = await content.getScrollElement();
        return [
          scroller.scrollHeight - scroller.clientHeight,
          scroller.scrollWidth - scroller.clientWidth
        ];
      });
      expect(overflow).toEqual([0, 0]);
    });
  }

  for (const width of [320, 360, 390]) {
    test(`shows long German note names on one line at ${width} pixels`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.getByTestId('open-sheet').click();
      await page.getByTestId('tuning-guitar-eb-standard').click();
      await page.getByTestId('close-sheet').click();
      await expect(page.getByTestId('string-Db3')).toContainText('Des3');
      const overflow = await page
        .locator('.string')
        .evaluateAll((buttons) => buttons.map((b) => b.scrollWidth - b.clientWidth));
      expect(overflow).toEqual([0, 0, 0, 0, 0, 0]);
    });
  }

  test('selects instrument and tuning in the bottom sheet', async ({ page }) => {
    await page.getByTestId('open-sheet').click();
    await expect(page.getByTestId('selection-sheet')).toBeVisible();
    await page.getByTestId('instrument-bass').click();
    await page.getByTestId('tuning-bass-5-standard').click();
    await page.getByTestId('close-sheet').click();
    await expect(page.getByTestId('selection-sheet')).toBeHidden();
    await expect(page.getByTestId('open-sheet')).toContainText('Bass');
    await expect(page.getByTestId('open-sheet')).toContainText('5-Saiter Standard');
    await page.getByTestId('string-B0').click();
    await expect(page.getByTestId('string-B0')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('app-note')).toContainText('H0');
    // The sheet must open again after it was dismissed.
    await page.getByTestId('open-sheet').click();
    await expect(page.getByTestId('selection-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('selection-sheet')).toBeHidden();
  });

  test('measures a tone and stops again', async ({ page, context, browserName }) => {
    if (browserName === 'chromium') await context.grantPermissions(['microphone']);
    await page.getByTestId('tuner-toggle').click();
    await expect(page.getByText(/44[0-9]\.\d Hz/)).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('tuner-toggle').click();
    await expect(page.getByTestId('tuner-toggle')).toContainText('Mikrofon aktivieren');
  });
});

test('keeps the website in a normal browser tab', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Stimm dein Instrument/i })).toBeVisible();
  await expect(page.locator('app-tuner-app')).toHaveCount(0);
});
