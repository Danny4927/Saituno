# Contributing to Saituno

Bug reports, tuning presets, translations and code are welcome.

## Before you start

- Open an issue first for larger changes, so nobody builds something that does not fit the scope in [the project plan](docs/PROJECT_PLAN.md).
- Saituno stays free of accounts, tracking, advertising, audio upload and paid features.
- Read [docs/architecture.md](docs/architecture.md) for the structure and rules of the code.

## Set up

You need the Node.js version from `.nvmrc`.

```bash
npm ci
npx playwright install chromium firefox
npm start
```

## Check your change

CI runs the same commands:

```bash
npm run lint
npm run licenses:check
npm test
npm run build:pages && npm run test:pwa
npm run test:e2e
```

- `npm run format` fixes formatting.
- After changing production dependencies, run `npm run licenses` and commit `public/third-party-licenses.txt`.
- After changing Capacitor packages, run `npm run build:native && npm run native:sync` and commit the native project changes.

## Common changes

**Tuning preset:** add it to `src/app/domain/tuner/tuning-catalog.ts`. If its name differs in English, add the name to `tunings` in `src/app/core/i18n/messages.ts`.

**Interface text:** all texts are in `src/app/core/i18n/messages.ts`. TypeScript reports a text that is missing in one language.

**Colors:** use the tokens in `src/styles.scss`, never fixed colors in components. `theme-contrast.spec.ts` checks text contrast in both themes.

## Visual baselines

The reference screenshots in `e2e/visual.spec.ts-snapshots` are rendered by the CI runner. Fonts differ between machines, so these tests can fail locally although nothing is wrong. After an intended visual change:

1. Commit an empty file `e2e/UPDATE_VISUAL_BASELINES` and push to your pull request.
2. The CI run renders new screenshots, uploads them as the `visual-baselines` artifact and then fails on purpose.
3. Look at every changed screenshot, copy the files to `e2e/visual.spec.ts-snapshots` and delete the marker file in the same commit.

## Audio changes

Automated tests use synthetic signals. State in the pull request which real instruments and devices you tried, and never claim an accuracy or latency that was not measured.

## License

By contributing you agree that your contribution is released under the [MIT License](LICENSE).
