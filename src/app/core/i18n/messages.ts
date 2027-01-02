import type { AudioErrorKey } from '../audio/audio.models';

export type Language = 'de' | 'en';

const de = {
  home: 'Startseite',
  privacyLabel: 'LOKAL & PRIVAT',
  eyebrow: 'DEIN INSTRUMENT. DEIN SOUND.',
  headlineStart: 'Stimm dein',
  headlineEnd: 'Instrument.',
  intro:
    'Präzise Rückmeldung in Echtzeit. Schlage eine Saite einzeln an und stimme sie ganz entspannt.',
  live: 'LIVE',
  ready: 'BEREIT',
  instrument: 'Instrument',
  tuning: 'Stimmung',
  chooseInstrument: 'Instrument auswählen',
  chooseTuning: 'Stimmung auswählen',
  stringSelection: 'Saitenauswahl',
  chooseString: 'Saite auswählen',
  string: 'Saite',
  auto: 'Automatisch',
  autoShort: 'AUTO',
  manual: 'Manuell',
  autoHint: 'Saite wird automatisch erkannt',
  manualHint: 'Saite manuell auswählen',
  waitingForSignal: 'Warte auf Signal',
  target: 'Soll',
  cents: 'Cent',
  startMicrophone: 'Mikrofon aktivieren',
  startingMicrophone: 'Mikrofon wird gestartet …',
  restartMicrophone: 'Mikrofon erneut aktivieren',
  stopTuner: 'Stimmgerät stoppen',
  privacyLong: 'Dein Audio bleibt auf diesem Gerät. Keine Aufnahme, kein Upload.',
  privacyShort: 'Dein Audio bleibt auf diesem Gerät.',
  appTitle: 'Saituno Stimmgerät',
  tunerDisplay: 'Stimmanzeige',
  controls: 'Bedienung',
  instrumentAndTuning: 'Instrument und Stimmung',
  done: 'Fertig',
  readoutIdle: 'STIMMGERÄT',
  readoutListening: 'HÖRE ZU',
  readoutDetected: 'ERKANNTE SAITE',
  readoutSelected: 'AUSGEWÄHLTE SAITE',
  readoutUnclear: 'SAITE UNKLAR',
  statusRequesting: 'Bitte erlaube den Mikrofonzugriff.',
  statusIdle: 'Aktiviere das Mikrofon, um mit dem Stimmen zu beginnen.',
  statusNoSignal:
    'Mikrofon aktiv, aber es kommt kaum Audiosignal an. Prüfe den Mikrofonpegel und die Eingangsquelle.',
  statusNoPitch:
    'Audiosignal erkannt, aber keine eindeutige Tonhöhe. Spiele eine einzelne Saite sauber an.',
  statusNoString: 'Saite unklar. Tippe die Saite an, die du gerade stimmst.',
  statusTuned: 'Perfekt – die Saite ist gestimmt.',
  statusFlat: 'Zu tief – stimme die Saite etwas höher.',
  statusSharp: 'Zu hoch – stimme die Saite etwas tiefer.',
  meterWaiting: 'Stimmungsanzeige wartet auf ein Tonsignal.',
  meterUnclear: 'Keine Abweichung, weil die Saite unklar ist.',
  meterTuned: 'Saite ist gestimmt.',
  meterFlat: (cents: number): string => `${cents} Cent zu tief`,
  meterSharp: (cents: number): string => `${cents} Cent zu hoch`,
  stringLabel: (label: string, note: string): string => `Saite ${label}, ${note}`,
  openSelection: 'Instrument und Stimmung wählen, aktuell',
  settings: 'Einstellungen',
  referencePitch: 'Kammerton A4',
  referencePitchInput: 'Kammerton A4 in Hertz',
  decreaseReference: 'Kammerton um 1 Hz senken',
  increaseReference: 'Kammerton um 1 Hz erhöhen',
  resetReference: 'Auf 440 Hz zurücksetzen',
  theme: 'Darstellung',
  themeSystem: 'Wie System',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  language: 'Sprache',
  languageSystem: 'Wie System',
  noteNames: 'Notennamen',
  noteNamesSystem: 'Wie Sprache',
  noteNamesGerman: 'Deutsch (H)',
  noteNamesInternational: 'International',
  legalNotice: 'Impressum',
  privacyPolicy: 'Datenschutzerklärung',
  licenses: 'Open-Source-Lizenzen',
  licensesLoading: 'Lizenzen werden geladen …',
  licensesFailed: 'Die Lizenzen konnten nicht geladen werden.',
  instruments: { guitar: 'Gitarre', ukulele: 'Ukulele', bass: 'Bass' } as Record<string, string>,
  /** Only tunings whose name differs from the catalog name. */
  tunings: {} as Record<string, string>,
  audioErrors: {
    unsupported: 'Dieses Gerät unterstützt die benötigte Audiofunktion nicht.',
    'system-paused':
      'Die Audioverarbeitung wurde vom System pausiert. Tippe erneut auf Mikrofon aktivieren.',
    background:
      'Das Mikrofon wurde beim Wechsel in den Hintergrund aus Datenschutz- und Energiespargründen deaktiviert. Tippe zum Fortsetzen erneut auf Mikrofon aktivieren.',
    'no-data':
      'Das Mikrofon wurde freigegeben, aber die Audioverarbeitung erhält keine Daten. Bitte starte Saituno neu und versuche es erneut.',
    'processor-stopped':
      'Die Audioverarbeitung wurde unerwartet beendet. Aktiviere das Mikrofon erneut.',
    'permission-denied':
      'Mikrofonzugriff wurde verweigert. Bitte erlaube den Zugriff in den Geräteeinstellungen.',
    'no-microphone': 'Es wurde kein Mikrofon gefunden. Schließe eines an und versuche es erneut.',
    'microphone-busy':
      'Das Mikrofon kann gerade nicht verwendet werden. Prüfe, ob eine andere App darauf zugreift.',
    'start-failed': 'Die Audioverarbeitung konnte nicht gestartet werden. Bitte versuche es erneut.'
  } as Record<AudioErrorKey, string>
};

export type Messages = typeof de;

const en: Messages = {
  home: 'home',
  privacyLabel: 'LOCAL & PRIVATE',
  eyebrow: 'YOUR INSTRUMENT. YOUR SOUND.',
  headlineStart: 'Tune your',
  headlineEnd: 'instrument.',
  intro: 'Precise feedback in real time. Pluck one string at a time and tune it with ease.',
  live: 'LIVE',
  ready: 'READY',
  instrument: 'Instrument',
  tuning: 'Tuning',
  chooseInstrument: 'Choose instrument',
  chooseTuning: 'Choose tuning',
  stringSelection: 'String selection',
  chooseString: 'Choose string',
  string: 'String',
  auto: 'Automatic',
  autoShort: 'AUTO',
  manual: 'Manual',
  autoHint: 'String is detected automatically',
  manualHint: 'Choose a string yourself',
  waitingForSignal: 'Waiting for signal',
  target: 'Target',
  cents: 'cents',
  startMicrophone: 'Turn on microphone',
  startingMicrophone: 'Starting microphone …',
  restartMicrophone: 'Turn microphone back on',
  stopTuner: 'Stop tuner',
  privacyLong: 'Your audio stays on this device. No recording, no upload.',
  privacyShort: 'Your audio stays on this device.',
  appTitle: 'Saituno tuner',
  tunerDisplay: 'Tuner display',
  controls: 'Controls',
  instrumentAndTuning: 'Instrument and tuning',
  done: 'Done',
  readoutIdle: 'TUNER',
  readoutListening: 'LISTENING',
  readoutDetected: 'DETECTED STRING',
  readoutSelected: 'SELECTED STRING',
  readoutUnclear: 'STRING UNCLEAR',
  statusRequesting: 'Please allow microphone access.',
  statusIdle: 'Turn on the microphone to start tuning.',
  statusNoSignal:
    'The microphone is on, but hardly any sound is coming in. Check the microphone level and input source.',
  statusNoPitch: 'Sound detected, but no clear pitch. Pluck a single string cleanly.',
  statusNoString: 'Not sure which string this is. Tap the string you are tuning.',
  statusTuned: 'Perfect – the string is in tune.',
  statusFlat: 'Too low – tune the string up a little.',
  statusSharp: 'Too high – tune the string down a little.',
  meterWaiting: 'Tuning meter is waiting for a sound.',
  meterUnclear: 'No deviation, because the string is unclear.',
  meterTuned: 'String is in tune.',
  meterFlat: (cents) => `${cents} cents too low`,
  meterSharp: (cents) => `${cents} cents too high`,
  stringLabel: (label, note) => `String ${label}, ${note}`,
  openSelection: 'Choose instrument and tuning, currently',
  settings: 'Settings',
  referencePitch: 'Reference pitch A4',
  referencePitchInput: 'Reference pitch A4 in hertz',
  decreaseReference: 'Lower reference pitch by 1 Hz',
  increaseReference: 'Raise reference pitch by 1 Hz',
  resetReference: 'Reset to 440 Hz',
  theme: 'Appearance',
  themeSystem: 'Match system',
  themeLight: 'Light',
  themeDark: 'Dark',
  language: 'Language',
  languageSystem: 'Match system',
  noteNames: 'Note names',
  noteNamesSystem: 'Match language',
  noteNamesGerman: 'German (H)',
  noteNamesInternational: 'International',
  legalNotice: 'Legal notice',
  privacyPolicy: 'Privacy policy',
  licenses: 'Open-source licenses',
  licensesLoading: 'Loading licenses …',
  licensesFailed: 'The licenses could not be loaded.',
  instruments: { guitar: 'Guitar', ukulele: 'Ukulele', bass: 'Bass' },
  tunings: {
    'bass-4-standard': '4-string Standard',
    'bass-5-standard': '5-string Standard',
    'bass-6-standard': '6-string Standard'
  },
  audioErrors: {
    unsupported: 'This device does not support the required audio features.',
    'system-paused': 'The system paused audio processing. Turn the microphone back on to continue.',
    background:
      'The microphone was turned off when you left the app, to protect your privacy and save power. Turn it back on to continue.',
    'no-data':
      'Microphone access was granted, but no audio data is arriving. Please restart Saituno and try again.',
    'processor-stopped': 'Audio processing stopped unexpectedly. Turn the microphone back on.',
    'permission-denied':
      'Microphone access was denied. Please allow access in your device settings.',
    'no-microphone': 'No microphone was found. Connect one and try again.',
    'microphone-busy':
      'The microphone cannot be used right now. Check whether another app is using it.',
    'start-failed': 'Audio processing could not be started. Please try again.'
  }
};

export const MESSAGES: Record<Language, Messages> = { de, en };

/** Resolves the saved preference; "system" picks German only for German browsers. */
export function resolveLanguage(
  preference: Language | 'system',
  systemLanguage: string | undefined
): Language {
  if (preference !== 'system') return preference;
  return /^de\b/i.test(systemLanguage ?? '') ? 'de' : 'en';
}
