import { expect, test, type Page } from '@playwright/test';
import { fakeMicrophone, installApp, lowE, playPitch } from './fake-tuner';

const DESKTOP = { width: 1280, height: 1000 };
const TABLET = { width: 820, height: 1180 };
const PHONE = { width: 390, height: 844 };

// One browser is enough to notice layout and color changes.
test.skip(({ browserName }) => browserName !== 'chromium', 'Baselines exist for Chromium only');

async function open(page: Page, surface: 'web' | 'app'): Promise<void> {
  if (surface === 'app') await installApp(page);
  // The website footer shows the current year. The app has no date, and a
  // frozen clock would stop its sheet animations.
  else await page.clock.setFixedTime(new Date('2026-06-01T12:00:00Z'));
  await page.goto('/');
  await expect(page.getByTestId(surface === 'app' ? 'app-screen' : 'tuner-panel')).toBeVisible();
}

async function compare(
  page: Page,
  name: string,
  animations: 'disabled' | 'allow' = 'disabled'
): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`, { animations });
}

async function startTuner(page: Page): Promise<void> {
  await page.getByTestId('tuner-toggle').click();
  await expect(page.getByTestId('tuner-toggle')).toContainText('Stimmgerät stoppen');
}

for (const surface of ['web', 'app'] as const) {
  test.describe(surface, () => {
    test.use({ viewport: surface === 'web' ? DESKTOP : PHONE });

    test('idle, dark and light', async ({ page }) => {
      await open(page, surface);
      await compare(page, `${surface}-idle-dark`);
      await page.emulateMedia({ colorScheme: 'light' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await compare(page, `${surface}-idle-light`);
    });

    for (const [state, cents] of [
      ['flat', -22],
      ['tuned', 0],
      ['sharp', 22]
    ] as const) {
      test(`string is ${state}`, async ({ page }) => {
        await fakeMicrophone(page);
        await open(page, surface);
        await startTuner(page);
        await playPitch(page, lowE(cents));
        await expect(page.getByTestId('string-E2')).toHaveAttribute('aria-pressed', 'true');
        await compare(page, `${surface}-${state}`);
      });
    }

    test('tuned in light theme', async ({ page }) => {
      await fakeMicrophone(page);
      await page.emulateMedia({ colorScheme: 'light' });
      await open(page, surface);
      await startTuner(page);
      await playPitch(page, lowE());
      await expect(page.getByTestId('string-E2')).toHaveAttribute('aria-pressed', 'true');
      await compare(page, `${surface}-tuned-light`);
    });

    test('microphone denied', async ({ page }) => {
      await fakeMicrophone(page, { denied: true });
      await open(page, surface);
      await page.getByTestId('tuner-toggle').click();
      await expect(page.getByTestId('tuner-status')).toContainText('verweigert');
      await compare(page, `${surface}-denied`);
    });

    test('tablet', async ({ page }) => {
      await page.setViewportSize(TABLET);
      await open(page, surface);
      await compare(page, `${surface}-tablet`);
    });
  });
}

test('web on a phone, in English', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, 'web');
  await page.getByTestId('settings').locator('> summary').click();
  await page.getByTestId('language-select').selectOption('en');
  await page.getByTestId('settings').locator('> summary').click();
  await page.getByTestId('tuner-toggle').scrollIntoViewIfNeeded();
  await compare(page, 'web-phone-en');
});

test('web settings', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await open(page, 'web');
  await page.getByTestId('settings').locator('> summary').click();
  await page.getByTestId('licenses').scrollIntoViewIfNeeded();
  await compare(page, 'web-settings');
});

for (const colorScheme of ['dark', 'light'] as const) {
  test(`app sheets, ${colorScheme}`, async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.emulateMedia({ colorScheme });
    await open(page, 'app');
    for (const [button, sheet, close] of [
      ['open-sheet', 'selection-sheet', 'close-sheet'],
      ['open-settings', 'settings-sheet', 'close-settings']
    ] as const) {
      await page.getByTestId(button).click();
      await expect(page.getByTestId(close)).toBeInViewport({ ratio: 1 });
      // Playwright cannot finish Ionic's paused sheet animation; it waits for
      // two identical screenshots instead.
      await compare(page, `app-${sheet}-${colorScheme}`, 'allow');
      await page.getByTestId(close).click();
      await expect(page.getByTestId(sheet)).toBeHidden();
    }
  });
}
