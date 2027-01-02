import { expect, test } from '@playwright/test';

test('renders the Saituno tuner', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Saituno/);
  const brandLink = page.getByRole('link', { name: 'Saituno Startseite' });
  await expect(brandLink).toHaveAttribute('href', './');
  await brandLink.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /Stimm dein Instrument/i })).toBeVisible();
  await expect(page.getByTestId('tuner-panel')).toBeVisible();
  expect(await page.request.get('/worklets/yin-processor.js')).toBeOK();
  await expect(page.getByTestId('no-pitch')).toBeVisible();
  await expect(page.getByTestId('tuner-toggle')).toContainText('Mikrofon aktivieren');
  await expect(page.getByTestId('auto-mode')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('instrument-select')).toHaveValue('guitar');
  await expect(page.getByTestId('tuning-select')).toHaveValue('guitar-standard');
  await expect(page.getByTestId('string-E2')).toBeVisible();
});

test('allows switching between automatic and manual string selection', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('manual-mode').click();
  await expect(page.getByTestId('manual-mode')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('string-E2')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('string-A2').click();
  await expect(page.getByTestId('string-A2')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('tuner-status')).toContainText('Aktiviere das Mikrofon');
  await page.getByTestId('auto-mode').click();
  await expect(page.getByTestId('auto-mode')).toHaveAttribute('aria-pressed', 'true');
});

test('switches instruments and exposes their tuning presets', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('instrument-select').selectOption('ukulele');
  await expect(page.getByTestId('tuning-select')).toHaveValue('ukulele-high-g');
  await expect(page.getByTestId('string-G4')).toBeVisible();
  await page.getByTestId('tuning-select').selectOption('ukulele-low-g');
  await expect(page.getByTestId('string-G3')).toBeVisible();

  await page.getByTestId('instrument-select').selectOption('bass');
  await expect(page.getByTestId('tuning-select')).toHaveValue('bass-4-standard');
  await page.getByTestId('tuning-select').selectOption('bass-6-standard');
  await expect(page.getByTestId('string-B0')).toBeVisible();
  await expect(page.getByTestId('string-C3')).toBeVisible();
  await expect(page.getByTestId('tuning-select').locator('option')).toHaveCount(5);

  await page.getByTestId('instrument-select').selectOption('guitar');
  await page.getByTestId('tuning-select').selectOption('guitar-drop-d');
  await expect(page.getByTestId('tuning-select')).toHaveValue('guitar-drop-d');
  await expect(page.getByTestId('string-D2')).toBeVisible();
});

test('shows a helpful message when microphone permission is denied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      configurable: true,
      value: async () => { throw new DOMException('Denied', 'NotAllowedError'); }
    });
  });
  await page.goto('/');
  await page.getByTestId('tuner-toggle').click();
  await expect(page.getByRole('status')).toContainText('Mikrofonzugriff wurde verweigert');
});

test('receives microphone samples through the AudioWorklet', async ({ page, context, browserName }) => {
  // Firefox uses its native fake-device preferences; Playwright's
  // grantPermissions('microphone') is not supported by Firefox.
  if (browserName === 'chromium') {
    await context.grantPermissions(['microphone']);
  }
  await page.goto('/');
  const readout = page.locator('.pitch-readout');
  const initialReadoutHeight = (await readout.boundingBox())!.height;
  await page.getByTestId('tuner-toggle').click();
  await expect(page.getByTestId('pitch-readout')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.frequency-value')).toContainText(/44[0-9]\.\d Hz/);
  await expect.poll(async () => (await readout.boundingBox())!.height).toBeCloseTo(initialReadoutHeight, 1);
});


test('persists instrument, tuning and string selection after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('instrument-select').selectOption('bass');
  await page.getByTestId('tuning-select').selectOption('bass-5-standard');
  await page.getByTestId('manual-mode').click();
  await page.getByTestId('string-B0').click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('saituno.settings.v1')))
    .toBe(
      JSON.stringify({
        instrumentId: 'bass',
        tuningId: 'bass-5-standard',
        selectionMode: 'manual',
        manualStringId: 'B0',
        referenceFrequency: 440,
        theme: 'system',
        language: 'system',
        noteNames: 'system'
      })
    );

  await page.reload();

  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('saituno.settings.v1')))
    .toBe(
      JSON.stringify({
        instrumentId: 'bass',
        tuningId: 'bass-5-standard',
        selectionMode: 'manual',
        manualStringId: 'B0',
        referenceFrequency: 440,
        theme: 'system',
        language: 'system',
        noteNames: 'system'
      })
    );
  await expect(page.getByTestId('instrument-select')).toHaveValue('bass');
  await expect(page.getByTestId('tuning-select')).toHaveValue('bass-5-standard');
  await expect(page.getByTestId('manual-mode')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('string-B0')).toHaveAttribute('aria-pressed', 'true');
});
test('pauses microphone processing when the page enters the background', async ({ page, context }) => {
  if (test.info().project.name === 'chromium') {
    await context.grantPermissions(['microphone']);
  }
  await page.goto('/');
  await page.getByTestId('tuner-toggle').click();
  await expect(page.getByTestId('tuner-toggle')).toContainText('Stimmgerät stoppen');

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden'
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(page.getByRole('status')).toContainText('Hintergrund');
  await expect(page.getByTestId('tuner-toggle')).toContainText('Mikrofon erneut aktivieren');
});


test('exposes accessible names and selected string state', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('tuner-panel')).toHaveAttribute('aria-labelledby', 'tuner-heading');
  await expect(page.getByRole('group', { name: 'Saite auswählen' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Instrument auswählen' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Stimmung auswählen' })).toBeVisible();
  await page.getByTestId('manual-mode').click();
  await page.getByTestId('string-A2').click();
  await expect(page.getByTestId('string-A2')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('string-E2')).toHaveAttribute('aria-pressed', 'false');
});

test('supports keyboard navigation through tuner controls', async ({ page }) => {
  await page.goto('/');
  // Firefox on Linux can be configured to skip links in the default Tab order.
  // Start on the brand link explicitly, then verify keyboard traversal of tuner controls.
  await page.getByRole('link', { name: 'Saituno Startseite' }).focus();
  await expect(page.getByRole('link', { name: 'Saituno Startseite' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Instrument auswählen' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Stimmung auswählen' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('auto-mode')).toBeFocused();
});
