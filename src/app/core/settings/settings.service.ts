import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { NoteNames } from '../../domain/tuner/note-names';
import { getInstrument, getTuning } from '../../domain/tuner/tuning-catalog';

export interface AppSettings {
  readonly instrumentId: string;
  readonly tuningId: string;
  readonly selectionMode: 'auto' | 'manual';
  readonly manualStringId: string | null;
  /** Reference pitch A4 in Hz. */
  readonly referenceFrequency: number;
  readonly theme: 'system' | 'light' | 'dark';
  readonly language: 'system' | 'de' | 'en';
  /** "system" follows the language. */
  readonly noteNames: 'system' | NoteNames;
}

const STORAGE_KEY = 'saituno.settings.v1';

export const DEFAULT_REFERENCE_FREQUENCY = 440;
export const MIN_REFERENCE_FREQUENCY = 415;
export const MAX_REFERENCE_FREQUENCY = 466;

export const DEFAULT_SETTINGS: AppSettings = {
  instrumentId: 'guitar',
  tuningId: 'guitar-standard',
  selectionMode: 'auto',
  manualStringId: 'E2',
  referenceFrequency: DEFAULT_REFERENCE_FREQUENCY,
  theme: 'system',
  language: 'system',
  noteNames: 'system'
};

/** Rounds to 0.1 Hz and limits to the supported range; invalid input becomes 440 Hz. */
export function normalizeReferenceFrequency(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_REFERENCE_FREQUENCY;
  const rounded = Math.round(value * 10) / 10;
  return Math.min(MAX_REFERENCE_FREQUENCY, Math.max(MIN_REFERENCE_FREQUENCY, rounded));
}

/**
 * Validates every field on its own, so one outdated value does not discard the
 * others and settings saved by earlier versions keep working.
 */
function validate(candidate: Partial<AppSettings>): AppSettings {
  const savedInstrument = getInstrument(candidate.instrumentId ?? '');
  const savedTuning = savedInstrument && getTuning(savedInstrument.id, candidate.tuningId ?? '');
  const base = savedTuning ? candidate : DEFAULT_SETTINGS;
  const tuning =
    savedTuning ?? getTuning(DEFAULT_SETTINGS.instrumentId, DEFAULT_SETTINGS.tuningId)!;

  return {
    instrumentId: base.instrumentId!,
    tuningId: tuning.id,
    selectionMode: base.selectionMode === 'manual' ? 'manual' : 'auto',
    manualStringId: tuning.strings.some((string) => string.id === base.manualStringId)
      ? base.manualStringId!
      : (tuning.strings[0]?.id ?? null),
    referenceFrequency: normalizeReferenceFrequency(candidate.referenceFrequency),
    theme: candidate.theme === 'light' || candidate.theme === 'dark' ? candidate.theme : 'system',
    language:
      candidate.language === 'de' || candidate.language === 'en' ? candidate.language : 'system',
    noteNames:
      candidate.noteNames === 'german' || candidate.noteNames === 'international'
        ? candidate.noteNames
        : 'system'
  };
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly _settings = signal<AppSettings>(DEFAULT_SETTINGS);
  readonly settings = this._settings.asReadonly();

  constructor() {
    if (typeof window === 'undefined') return;
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      if (value) this.restore(value);
    } catch {
      // The app can still run with in-memory defaults when storage is blocked.
    }
  }

  async load(): Promise<void> {
    // Browser settings are restored synchronously in the constructor. Only
    // native platforms need the asynchronous Preferences bridge.
    if (!Capacitor.isNativePlatform()) return;

    let value: string | null = null;
    try {
      value = (await Preferences.get({ key: STORAGE_KEY })).value;
    } catch {
      // Fall back to WebView localStorage when the native bridge is unavailable.
    }

    if (!value && typeof window !== 'undefined') {
      try {
        value = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        // Keep the in-memory defaults when both storage backends are unavailable.
      }
    }

    if (value) this.restore(value);
  }

  private restore(value: string): void {
    try {
      const parsed: unknown = JSON.parse(value);
      if (!parsed || typeof parsed !== 'object') return;
      this._settings.set(validate(parsed as Partial<AppSettings>));
    } catch {
      // Ignore corrupt values and keep the safe defaults.
      this._settings.set(DEFAULT_SETTINGS);
    }
  }

  async update(partial: Partial<AppSettings>): Promise<void> {
    const next = { ...this._settings(), ...partial };
    if (!getTuning(next.instrumentId, next.tuningId)) return;
    const validated = validate(next);

    this._settings.set(validated);
    try {
      const value = JSON.stringify(validated);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, value);
      }
      if (Capacitor.isNativePlatform()) {
        await Preferences.set({ key: STORAGE_KEY, value });
      }
    } catch {
      // Persistence is best-effort; current-session settings still work.
    }
  }
}
