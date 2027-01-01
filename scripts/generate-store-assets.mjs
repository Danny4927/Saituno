// Renders the pictures for the Google Play and F-Droid listings.
// Usage: npm run store-assets (needs a Playwright Chromium)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  'de-DE': {
    feature: ['Stimmgerät für Gitarre,', 'Bass und Ukulele'],
    tuned: ['Saite anschlagen,', 'ablesen, stimmen'],
    flat: ['Sieh sofort, ob die Saite', 'zu hoch oder zu tief ist'],
    selection: ['Für Gitarre, Bass', 'und Ukulele'],
    bass: ['Auch für Bässe mit', 'fünf und sechs Saiten'],
    ukulele: ['Helles und dunkles', 'Design'],
    settings: ['Kammerton einstellbar', 'von 415 bis 466 Hz'],
    idle: ['Der Ton bleibt', 'auf deinem Gerät']
  },
  'en-US': {
    feature: ['Tuner for guitar,', 'bass and ukulele'],
    tuned: ['Pluck a string,', 'read the dial, tune'],
    flat: ['See at a glance whether', 'to tune up or down'],
    selection: ['For guitar, bass', 'and ukulele'],
    bass: ['Ready for five- and', 'six-string basses'],
    ukulele: ['Light and dark', 'theme'],
    settings: ['Reference pitch from', '415 to 466 Hz'],
    idle: ['Sound stays', 'on your device']
  }
};
const DARK = { background: '#0d1118', text: '#f4f6f8', border: '#2b3543' };
const LIGHT = { background: '#e6ebe0', text: '#172014', border: '#c3cbbb' };
/** What each picture shows. The first ones matter most: search results show only those. */
const SCENES = {
  tuned: { pitch: lowE() },
  flat: { pitch: lowE(-22) },
  selection: { sheet: 'open-sheet' },
  bass: { tuning: ['bass', 'bass-5-standard'], pitch: 30.8677 },
  ukulele: { tuning: ['ukulele', 'ukulele-high-g'], pitch: 440, light: true },
  settings: { sheet: 'open-settings' },
  idle: {}
};
// Google Play recommends only apps with pictures in 9:16. Captions may fill a fifth of a picture.
const DEVICES = {
  phoneScreenshots: { width: 1080, app: 412, scenes: Object.keys(SCENES) },
  sevenInchScreenshots: {
    width: 1080,
    app: 600,
    scenes: ['tuned', 'flat', 'selection', 'ukulele']
  },
  tenInchScreenshots: { width: 1440, app: 800, scenes: ['tuned', 'flat', 'selection', 'ukulele'] }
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

const FONT = `font-family="Inter, Roboto, 'Liberation Sans', Arial, sans-serif"`;

async function renderSvg(path, width, height, svg) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<body style="margin:0">${svg}</body>`);
  await page.screenshot({ path });
  await page.close();
}

/** Google Play asks for an icon with an alpha channel. Screenshots drop it, a canvas keeps it. */
async function renderIcon(path) {
  const page = await browser.newPage();
  const data = await page.evaluate(
    async (svg) => {
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL('image/png').split(',')[1];
    },
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${icon(0.84, 0)}</svg>`
  );
  writeFileSync(path, Buffer.from(data, 'base64'));
  await page.close();
}

/** Renders the real app in the given state. */
async function renderApp(locale, { tuning, pitch, sheet, light }, viewport, deviceScaleFactor) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor,
    colorScheme: light ? 'light' : 'dark',
    locale,
    serviceWorkers: 'block'
  });
  await installApp(page);
  await fakeMicrophone(page);
  await page.goto(url);
  await page.getByTestId('app-screen').waitFor();
  if (tuning) {
    await page.getByTestId('open-sheet').click();
    await page.getByTestId(`instrument-${tuning[0]}`).click();
    await page.getByTestId(`tuning-${tuning[1]}`).click();
    await page.getByTestId('close-sheet').click();
    await page.getByTestId('selection-sheet').waitFor({ state: 'hidden' });
  }
  if (pitch) {
    await page.getByTestId('tuner-toggle').click();
    await page.waitForTimeout(300);
    await playPitch(page, pitch);
  }
  if (sheet) await page.getByTestId(sheet).click();
  // Sheets and the needle are animated.
  await page.waitForTimeout(1000);
  const picture = await page.screenshot();
  await page.close();
  return picture.toString('base64');
}

async function renderScreenshot(path, locale, scene, device) {
  const { background, text, border } = SCENES[scene].light ? LIGHT : DARK;
  const { width } = device;
  const height = (width * 16) / 9;
  const unit = width / 1080;
  const top = 340 * unit;
  const appHeight = height - top - 60 * unit;
  const appWidth = Math.round(appHeight * (device.app < 500 ? 0.54 : 0.625));
  const left = (width - appWidth) / 2;
  const scale = appWidth / device.app;
  const picture = await renderApp(
    locale,
    SCENES[scene],
    { width: device.app, height: Math.round(appHeight / scale) },
    scale
  );
  const frame = `x="${left}" y="${top}" width="${appWidth}" height="${appHeight}" rx="${44 * unit}"`;
  await renderSvg(
    path,
    width,
    height,
    `<svg style="display:block" width="${width}" height="${height}" ${FONT}>
      <rect width="${width}" height="${height}" fill="${background}"/>
      <g font-size="${68 * unit}" font-weight="700" text-anchor="middle" fill="${text}">
        <text x="${width / 2}" y="${150 * unit}">${TEXTS[locale][scene][0]}</text>
        <text x="${width / 2}" y="${236 * unit}">${TEXTS[locale][scene][1]}</text>
      </g>
      <clipPath id="frame"><rect ${frame}/></clipPath>
      <image x="${left}" y="${top}" width="${appWidth}" height="${appHeight}" preserveAspectRatio="none"
        clip-path="url(#frame)" href="data:image/png;base64,${picture}"/>
      <rect ${frame} fill="none" stroke="${border}" stroke-width="${5 * unit}"/>
    </svg>`
  );
}

/** The dial of the app with the needle in the middle. */
const dial = () => {
  const ticks = Array.from({ length: 21 }, (_, index) => index - 10)
    .filter((step) => step !== 0)
    .map(
      (step) =>
        `<line x1="160" x2="160" y1="22" y2="${step % 5 ? 29 : 36}" transform="rotate(${step * 6} 160 160)"/>`
    )
    .join('');
  return `<g fill="none" stroke-linecap="round">
    <path d="M30.1 85 A150 150 0 0 1 289.9 85" stroke="#2b3543" stroke-width="6"/>
    <path d="M150.6 10.3 A150 150 0 0 1 169.4 10.3" stroke="#b8f36b" stroke-width="6"/>
    <g stroke="#9aa4b2" stroke-width="2" stroke-linecap="butt">${ticks}</g>
    <line x1="160" x2="160" y1="4" y2="48" stroke="#b8f36b" stroke-width="7"/>
  </g>
  <text x="160" y="160" font-size="112" font-weight="700" text-anchor="middle" fill="#b8f36b">E</text>`;
};

await Promise.all(
  Object.entries(TEXTS).map(async ([locale, { feature }]) => {
    const directory = `fastlane/metadata/android/${locale}/images`;
    mkdirSync(directory, { recursive: true });
    await renderIcon(`${directory}/icon.png`);
    await renderSvg(
      `${directory}/featureGraphic.png`,
      1024,
      500,
      `<svg style="display:block" width="1024" height="500" ${FONT}>
        <rect width="1024" height="500" fill="#0d1118"/>
        <svg x="72" y="92" width="112" height="112" viewBox="0 0 512 512">${icon(1, 132)}</svg>
        <text x="68" y="302" font-size="88" font-weight="700" fill="#f4f6f8">Saituno</text>
        <text x="72" y="362" font-size="36" fill="#c4ccd6">${feature[0]}</text>
        <text x="72" y="408" font-size="36" fill="#c4ccd6">${feature[1]}</text>
        <g transform="translate(508 120) scale(1.45)">${dial()}</g>
      </svg>`
    );
    for (const [name, device] of Object.entries(DEVICES)) {
      rmSync(`${directory}/${name}`, { recursive: true, force: true });
      mkdirSync(`${directory}/${name}`);
      for (const [index, scene] of device.scenes.entries()) {
        await renderScreenshot(`${directory}/${name}/${index + 1}.png`, locale, scene, device);
      }
    }
  })
);
await browser.close();
server.close();
console.log('Generated the store pictures.');
