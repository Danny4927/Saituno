# Saituno

**A simple, free tuner for guitar, bass and ukulele.**

Website: [saituno.de](https://saituno.de), hosted on GitHub Pages. The custom domain is set in the repository settings under Pages.

Saituno is an open-source, privacy-first instrument tuner. The application is designed to run locally in the browser or as a native Android/iOS app. There is no backend, account system, analytics, advertising or audio upload.

> **Project status (26 December 2026):** All planned MVP features are implemented and tested automatically. Tests on real devices, calibrated pitch/latency measurements, a manual screen-reader review and release signing remain open. They are tracked as Phase 7 in [the project plan](docs/PROJECT_PLAN.md) and [the release checklist](docs/PHASE_6_RELEASE_CHECKLIST.md). Saituno is not yet declared production-release-ready.

## Technology

- Angular 22 with standalone components, external HTML templates, Angular Signals and zoneless change detection
- Ionic 9
- Capacitor 8
- TypeScript 6.0.x
- Angular Service Worker for offline app assets, including the AudioWorklet processor
- Vitest for unit tests
- Playwright for browser end-to-end, visual regression and accessibility (axe) tests
- GitHub Actions for continuous integration

Node.js 26 LTS is required. The exact framework versions are pinned in `package.json`; `.nvmrc` selects Node 26.

## Development

```bash
nvm use
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200).

Useful commands:

| Command | Description |
| --- | --- |
| `npm run build` | Development/default Angular build |
| `npm run build:production` | Production web build |
| `npm run build:pages` | Production build for the website, https://saituno.de |
| `npm run build:native` | Production build with a root base path for Capacitor |
| `npm run build:native:android` | Build web assets and synchronize Capacitor Android |
| `npm run build:native:ios` | Build web assets and synchronize Capacitor iOS |
| `npm run lint` | Check source formatting |
| `npm test` | Run unit tests with Vitest |
| `npm run test:e2e` | Run Playwright browser, accessibility and visual tests |
| `npm run test:pwa` | Test the `build:pages` output offline |
| `npm run store-assets` | Render the pictures for the store listings |
| `npm run release:version 0.2.0` | Set a new version |
| `npm run release:check` | Check versions and store texts |
| `npm run licenses` | Update the third-party license notices |

## Native projects

The Capacitor Android and iOS projects are included in `android/` and `ios/`. Capacitor is configured in `capacitor.config.ts`.

After changing web assets or dependencies, synchronize the native projects:

```bash
npm run build:native
npm run native:sync
```

Open the Android project in Android Studio with `npx cap open android`. On macOS with Xcode installed, open the iOS project with `npx cap open ios`.

Android builds require the Android SDK and JDK 21. iOS builds require macOS and Xcode. Native signing credentials must never be committed to this repository. The `Native platform builds` workflow compiles an Android debug APK and an iOS Simulator build for pull requests and pushes to `main`.

## Releases

Version tags use the `vMAJOR.MINOR.PATCH` format and must match `package.json`. `npm run release:version 0.2.0` sets a new version in every file that stores it, and `npm run release:check` finds mismatches. Pushing a matching tag starts the Android release workflow. Before creating a public release, configure these repository or environment secrets:

- `ANDROID_KEYSTORE_BASE64`: base64-encoded release keystore (`base64 -w 0 release.jks`)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The workflow signs and verifies the APK, generates a SHA-256 checksum and attaches both files to the GitHub Release. It can also upload an App Bundle to Google Play. [docs/store-release.md](docs/store-release.md) (German) explains the setup for Google Play and F-Droid. Never use a debug keystore for public releases. Without these secrets the release job intentionally fails instead of publishing an unsigned APK. iOS is compiled for the Simulator in CI; App Store/TestFlight distribution still requires Apple signing certificates, provisioning and account credentials, which are not stored in this repository.

## PWA

The web app includes a web manifest and Angular service-worker configuration. The production build registers the service worker; development mode does not. The manifest uses relative start and scope URLs so it can be hosted below a repository path.

When Saituno runs as an installed app (`display-mode: standalone`, iOS home screen or Capacitor), `DisplayModeService` switches from the website (`features/home`) to a dedicated app screen (`features/tuner-app`). Both share their state logic in `features/tuner/tuner-page.base.ts`. All PNG icons and splash screens are generated from `public/icons/saituno.svg` with `npm run icons`.

## Instruments and tunings

The tuner includes data-driven presets for:
- Guitar: E Standard, Drop D, Eb Standard and D Standard
- Ukulele: Standard High G and Low G
- Bass: 4-, 5- and 6-string Standard, BEAD and Drop D

Instrument and tuning selection share the same pitch-detection engine. New presets can be added to `src/app/domain/tuner/tuning-catalog.ts` without changing the audio processor.

## Settings

Reference pitch A4 (415–466 Hz), appearance (system, light, dark), language (system, German, English) and note names (by language, German, International) are stored on the device only.

## Audio engine

The microphone is accessed only after the user presses the start button. Audio is processed locally with Web Audio API, AudioWorklet and YIN pitch estimation. It targets approximately 25–1,500 Hz, including the low B string of a six-string bass.

No microphone audio is recorded, stored or transmitted. See [docs/audio-engine.md](docs/audio-engine.md) for the processing pipeline and known limitations, and [docs/PHASE_2_TEST_MATRIX.md](docs/PHASE_2_TEST_MATRIX.md) for the outstanding real-device validation.

## Architecture principles

- Keep domain logic independent from Angular, Ionic and Capacitor.
- Use Angular Signals for application and UI state; keep change detection zoneless.
- Keep component HTML in dedicated `.html` template files (`templateUrl`); do not add inline component templates.
- In zoneless components, async callbacks that change UI state must update Signals or use another Angular-supported notification mechanism.
- Keep audio processing outside Angular's UI update loop.
- Do not transmit or persist microphone audio.
- Keep core tuning functionality available offline.
- Do not add tracking, advertising, monetization or account requirements.

See [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) for the product scope, architecture, phases and acceptance criteria. User-visible changes are tracked in [CHANGELOG.md](CHANGELOG.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE). Notices of bundled packages are in [public/third-party-licenses.txt](public/third-party-licenses.txt).
