import { expect, test } from '@playwright/test';
import { fakeMicrophone, installApp, lowE, playPitch } from './fake-tuner';

test.describe('website', () => {
  test.beforeEach(async ({ page }) => {
    await fakeMicrophone(page);
    await page.goto('/');
    await page.getByTestId('settings').locator('> summary').click();
  });

  test('measures against the chosen reference pitch', async ({ page }) => {
    await page.getByTestId('tuner-toggle').click();
    await playPitch(page, lowE());
    await expect(page.getByText('Soll 82.41 Hz')).toBeVisible();
    await expect(page.getByTestId('tuner-status')).toContainText('gestimmt');

    await page.getByTestId('reference-increase').click();
    await page.getByTestId('reference-increase').click();
    await expect(page.getByTestId('reference-input')).toHaveValue('442');
    await expect(page.getByText('Soll 82.78 Hz')).toBeVisible();
    await expect(page.getByRole('img', { name: '8 Cent zu tief' })).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('settings')).toContainText('A4 = 442 Hz');
    await page.getByTestId('settings').locator('> summary').click();
    await page.getByTestId('reference-reset').click();
    await expect(page.getByTestId('settings')).toContainText('A4 = 440 Hz');
    await expect(page.getByTestId('reference-reset')).toHaveCount(0);
  });

  test('corrects reference pitches outside the range', async ({ page }) => {
    const input = page.getByTestId('reference-input');
    for (const [typed, shown] of [
      ['1000', '466'],
      ['1200', '466'],
      ['12', '415'],
      ['', '415'],
      ['432.5', '432.5']
    ] as const) {
      await input.fill(typed);
      await input.blur();
      await expect(input).toHaveValue(shown);
    }
  });

  test('switches and remembers the theme', async ({ page }) => {
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('theme-select').selectOption('light');
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f3f5f8');
    await page.reload();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('settings').locator('> summary').click();
    await expect(page.getByTestId('theme-select')).toHaveValue('light');
    await page.getByTestId('theme-select').selectOption('system');
    await expect(root).toHaveAttribute('data-theme', 'dark');
  });

  test('switches and remembers the language', async ({ page }) => {
    await page.getByTestId('language-select').selectOption('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: /Tune your instrument/i })).toBeVisible();
    for (const place of ['legal-links', 'footer-legal-links']) {
      const links = page.getByTestId(place).getByRole('link');
      await expect(links.nth(0)).toHaveAttribute('href', /impressum\.html#en$/);
      await expect(links.nth(1)).toHaveAttribute('href', /privacy\.html#en$/);
    }
    await page.reload();
    await expect(page.getByTestId('tuner-toggle')).toContainText('Turn on microphone');
    await page.getByTestId('instrument-select').selectOption('bass');
    await expect(page.getByTestId('tuning-select')).toContainText('5-string Standard');
  });

  test('names notes in German or internationally', async ({ page }) => {
    const highString = page.getByTestId('string-B3').locator('strong');
    await expect(highString).toHaveText('H');
    await page.getByTestId('tuning-select').selectOption('guitar-eb-standard');
    await expect(page.locator('.string-button strong')).toHaveText([
      'Es',
      'As',
      'Des',
      'Ges',
      'B',
      'Es'
    ]);
    await page.getByTestId('tuning-select').selectOption('guitar-standard');
    await page.getByTestId('language-select').selectOption('en');
    await expect(highString).toHaveText('B');
    await page.getByTestId('note-names-select').selectOption('german');
    await expect(highString).toHaveText('H');
    await page.reload();
    await expect(highString).toHaveText('H');
  });
});

test.describe('English system', () => {
  test.use({ locale: 'en-US' });

  test('starts in English', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByTestId('tuner-status')).toContainText('Turn on the microphone');
  });
});

test('installed app offers the same settings', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await installApp(page);
  await page.goto('/');
  await page.getByTestId('open-settings').click();
  await page.getByTestId('reference-increase').click();
  await page.getByTestId('theme-select').selectOption('light');
  await page.getByTestId('language-select').selectOption('en');
  await page.getByTestId('close-settings').click();
  await expect(page.getByTestId('settings-sheet')).toBeHidden();
  await expect(page.getByTestId('tuner-toggle')).toContainText('Turn on microphone');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem('saituno.settings.v1') ?? '{}'))
    )
    .toMatchObject({ referenceFrequency: 441, theme: 'light', language: 'en' });
});
