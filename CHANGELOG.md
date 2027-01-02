# Changelog

All notable user-facing changes to Saituno are documented here.

The format follows Keep a Changelog. Versions follow Semantic Versioning.

## [Unreleased]

### Added
- Note names can be German (H, B, Es) or international (B, Bb, Eb). They follow the language unless chosen otherwise, so the German interface now says H instead of B.

### Fixed
- A string that is far out of tune is no longer mistaken for its neighbor, which could show the wrong tuning direction. The app now asks which string you are tuning.
- The last reading stays visible in grey for a moment when a string fades.

## [0.1.3] - 2027-01-01

### Improved
- New screenshots, pictures and extended descriptions for Google Play and F-Droid. The app itself is unchanged.

## [0.1.2] - 2026-12-28

### Improved
- The website moves to https://saituno.de. Reinstall the web app from there; its settings are not carried over.

### Fixed
- The screen stays on while the microphone is active.

## [0.1.1] - 2026-12-27

### Added
- Legal notice and privacy policy, linked in the settings and on the website.
- Texts and pictures for Google Play and F-Droid; tags can upload releases to Google Play.

### Improved
- The Android app no longer contains the unused Google Services build plugin, and builds of the same commit are meant to be identical.

## [0.1.0] - 2026-12-27

Phase 6 release preparation is implemented. Public release is pending Phase 7 device validation, calibrated audio measurements, manual accessibility/license review and signing setup.

### Added
- Adjustable reference pitch A4 from 415 to 466 Hz.
- Light theme; the appearance follows the system unless chosen otherwise.
- English interface; the language follows the system unless chosen otherwise.
- Open-source license notices in the settings.
- Browser-based instrument tuner for guitar, ukulele and bass.
- Local microphone processing with Web Audio API, AudioWorklet and YIN pitch detection.
- Local persistence for instrument, tuning and string-selection preferences.
- Offline-capable web app shell and Capacitor Android/iOS projects.
- Automated browser tests and native Android/iOS build validation.
- Tag-triggered Android APK release workflow with protected signing and SHA-256 checksum.

### Improved
- The microphone no longer stays on when you leave the app while the permission prompt is open.
- Screen readers get correct page landmarks, dialog names and button labels.
- Installed app (PWA, Android, iOS) now opens a dedicated full-screen tuner instead of the website: no hero, footer or page scrolling, thumb-reachable controls, a gauge display and a bottom sheet for instrument and tuning. The browser version is unchanged.
- Saituno icons and dark splash screens replace the Capacitor placeholders; PNG icons for home screens, including iOS.
- Moved component HTML into dedicated external template files and enabled Angular zoneless change detection.
- Keyboard navigation, visible focus, tuner labels and screen-reader announcements.
- App metadata, PWA icon declaration and native app version consistency.

### Known limitations
- Physical Android/iOS microphone and lifecycle acceptance is still pending.
- Pitch accuracy and end-to-end latency have not yet been measured against calibrated equipment.
- Full manual WCAG/screen-reader review is pending.
- Android public release requires configuring the documented keystore secrets.
- iOS App Store/TestFlight distribution requires Apple signing credentials and provisioning.
