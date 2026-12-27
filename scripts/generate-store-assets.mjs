// Renders the pictures for the Google Play and F-Droid listings.
// Usage: npm run store-assets (needs a Playwright Chromium)
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';
import { fakeMicrophone, installApp, lowE, playPitch } from '../e2e/fake-tuner.ts';

const ROOT = 'dist/saituno/browser';
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml'
};
const TEXTS = {
  'de-DE': ['Stimmgerät für Gitarre,', 'Bass und Ukulele'],
  'en-US': ['Tuner for guitar,', 'bass and ukulele']
};
const glyph = readFileSync('public/icons/saituno.svg', 'utf8').match(/<path d="([^"]+)"/)[1];
const icon = (scale, radius) =>
  `<rect width="512" height="512" rx="${radius}" fill="#b8f36b"/><path transform="translate(256 256) scale(${scale}) translate(-261 -264)" d="${glyph}" fill="#172014"/>`;

const server = createServer((request, response) => {
  const path = normalize(new URL(request.url, 'http://localhost').pathname);
  try {
    const file = readFileSync(join(ROOT, path === '/' ? 'index.html' : path));
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(file);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
// CHROMIUM_PATH selects another installed browser than the one Playwright downloads.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

async function renderSvg(path, width, height, svg, omitBackground = false) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<body style="margin:0">${svg}</body>`);
  await page.screenshot({ path, omitBackground });
  await page.close();
}

async function renderApp(locale, directory) {
  let number = 0;
  // Google Play allows at most twice as high as wide: 1080 x 2160 pixels.
  const open = async (colorScheme) => {
    const page = await browser.newPage({
      viewport: { width: 432, height: 864 },
      deviceScaleFactor: 2.5,
      colorScheme,
      locale,
      serviceWorkers: 'block'
    });
    await installApp(page);
    await fakeMicrophone(page);
    await page.goto(url);
    await page.getByTestId('app-screen').waitFor();
    return page;
  };
  const shoot = async (page) => {
    // Sheets and the needle are animated.
    await page.waitForTimeout(800);
    number += 1;
    await page.screenshot({ path: `${directory}/phoneScreenshots/${number}.png` });
  };

  for (const [colorScheme, cents] of [
    ['dark', 0],
    ['dark', -22],
    ['light', 0]
  ]) {
    const page = await open(colorScheme);
    await page.getByTestId('tuner-toggle').click();
    await page.waitForTimeout(300);
    await playPitch(page, lowE(cents));
    await shoot(page);
    await page.close();
  }
  for (const button of ['open-sheet', 'open-settings']) {
    const page = await open('dark');
    await page.getByTestId(button).click();
    await shoot(page);
    await page.close();
  }
}

await Promise.all(
  Object.entries(TEXTS).map(async ([locale, [first, second]]) => {
    const directory = `fastlane/metadata/android/${locale}/images`;
    mkdirSync(`${directory}/phoneScreenshots`, { recursive: true });
    await renderSvg(
      `${directory}/icon.png`,
      512,
      512,
      `<svg style="display:block" width="512" height="512">${icon(0.84, 0)}</svg>`,
      // Google Play asks for a PNG with an alpha channel.
      true
    );
    await renderSvg(
      `${directory}/featureGraphic.png`,
      1024,
      500,
      `<svg style="display:block" width="1024" height="500" font-family="Inter, Roboto, 'Liberation Sans', Arial, sans-serif">
        <rect width="1024" height="500" fill="#0d1118"/>
        <svg x="96" y="140" width="220" height="220" viewBox="0 0 512 512">${icon(1, 132)}</svg>
        <text x="372" y="228" font-size="92" font-weight="700" fill="#f4f6f8">Saituno</text>
        <text x="376" y="292" font-size="38" fill="#c4ccd6">${first}</text>
        <text x="376" y="342" font-size="38" fill="#c4ccd6">${second}</text>
      </svg>`
    );
    await renderApp(locale, directory);
  })
);
await browser.close();
server.close();
console.log('Generated the store pictures.');
