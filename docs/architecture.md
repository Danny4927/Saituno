# Architecture

Saituno is a single Angular application. It runs as a website, as an installed web app and inside Capacitor on Android and iOS.

```text
src/app/
  domain/tuner/        Instruments, tunings, string matching (plain TypeScript)
  core/audio/          Microphone lifecycle, pitch-to-note conversion
  core/settings/       Validated, locally stored preferences
  core/i18n/           German and English texts
  core/theme/          Dark, light or system appearance
  core/platform/       Website or installed app? Keeps the screen on while listening
  features/tuner/      State shared by both tuner screens
  features/home/       Website screen
  features/tuner-app/  Installed-app screen
  features/settings/   Settings panel used by both screens
public/worklets/       YIN pitch detection, runs in the AudioWorklet
```

## Data flow

```text
Microphone -> AudioWorklet (YIN) -> AudioService -> TunerPageBase -> screen
                                                        ^
                                    SettingsService ----+
```

- The worklet posts about 23 measurements per second. Audio samples never reach Angular.
- `AudioService` reports states and error keys, not texts. The screens translate them.
- `TunerPageBase` derives the target string, deviation and messages with `computed()`. Target frequencies follow from the MIDI note and the reference pitch.
- `SettingsService` validates each stored value separately. Settings from older versions therefore keep working when new fields are added.

## Rules

- Domain code does not import Angular, Ionic or Capacitor.
- State lives in Signals; change detection is zoneless. `effect()` is only for side effects such as setting `lang` or `data-theme` on the document.
- Component HTML lives in separate template files.
- The microphone starts only after a user action and stops when the app goes to the background.
- The theme colors exist three times: `src/styles.scss`, `theme.service.ts` and `src/index.html` (first paint). Change them together.

See [audio-engine.md](audio-engine.md) for the pitch detection.
