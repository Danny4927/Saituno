import { computed, Directive, inject } from '@angular/core';
import { AudioService } from '../../core/audio/audio.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { SettingsService } from '../../core/settings/settings.service';
import { noteName } from '../../domain/tuner/note-names';
import {
  centsFromTarget,
  detectString,
  getInstrument,
  getTuning,
  INSTRUMENTS,
  midiToFrequency,
  type InstrumentDefinition,
  type TuningPreset,
  type TuningString
} from '../../domain/tuner/tuning-catalog';

/** Tuner state shared by the browser page and the installed-app screen. */
@Directive()
export abstract class TunerPageBase {
  private readonly audio = inject(AudioService);
  private readonly settings = inject(SettingsService);
  private readonly i18n = inject(I18nService);
  /** Interface texts in the active language. */
  readonly t = this.i18n.messages;
  readonly instruments = INSTRUMENTS;
  readonly meterTicks = Array.from({ length: 21 }, (_, index) => (index - 10) * 5);
  readonly status = this.audio.status;
  readonly measurement = this.audio.measurement;
  /** The sound has faded; the display still shows its last reading. */
  readonly isHeld = this.audio.isHeld;
  readonly inputLevel = this.audio.inputLevel;
  readonly selectionMode = computed(() => this.settings.settings().selectionMode);
  readonly selectedInstrumentId = computed(() => this.settings.settings().instrumentId);
  readonly selectedTuningId = computed(() => this.settings.settings().tuningId);
  readonly manualStringId = computed(() => this.settings.settings().manualStringId);

  readonly activeInstrument = computed<InstrumentDefinition>(
    () => getInstrument(this.selectedInstrumentId()) ?? INSTRUMENTS[0]!
  );
  readonly availableTunings = computed(() => this.activeInstrument().tunings);
  readonly activeTuning = computed<TuningPreset>(
    () =>
      getTuning(this.selectedInstrumentId(), this.selectedTuningId()) ?? this.availableTunings()[0]!
  );
  readonly referenceFrequency = computed(() => this.settings.settings().referenceFrequency);
  readonly strings = computed<readonly TuningString[]>(() =>
    this.activeTuning().strings.map((string) => ({
      ...string,
      note: noteName(string.note, this.i18n.noteNames()),
      frequency: midiToFrequency(string.midi, this.referenceFrequency())
    }))
  );
  readonly automaticString = computed(() => {
    const measurement = this.measurement();
    return measurement ? detectString(measurement.frequency, this.strings()) : null;
  });
  readonly activeString = computed<TuningString | null>(() => {
    if (this.selectionMode() === 'manual') {
      return this.strings().find((string) => string.id === this.manualStringId()) ?? null;
    }
    return this.automaticString();
  });
  readonly deviationCents = computed(() => {
    const measurement = this.measurement();
    const target = this.activeString();
    return measurement && target ? centsFromTarget(measurement.frequency, target.frequency) : null;
  });
  readonly tuningStatus = computed<'flat' | 'tuned' | 'sharp' | 'waiting'>(() => {
    const cents = this.deviationCents();
    if (cents === null) return 'waiting';
    if (Math.abs(cents) <= 3) return 'tuned';
    return cents < 0 ? 'flat' : 'sharp';
  });
  /** Rounded deviation with sign, e.g. "+4"; never "+0" or "-0". */
  readonly deviationLabel = computed(() => {
    const cents = this.deviationCents();
    if (cents === null) return null;
    const rounded = Math.round(cents);
    if (rounded === 0) return '0';
    return rounded > 0 ? `+${rounded}` : `−${-rounded}`;
  });
  readonly isInTune = computed(() => this.tuningStatus() === 'tuned');
  readonly isListening = computed(() => this.status() === 'listening');
  readonly needlePosition = computed(
    () => 50 + Math.max(-50, Math.min(50, this.deviationCents() ?? 0))
  );
  readonly readoutLabel = computed(() => {
    const t = this.t();
    if (!this.isListening()) return t.readoutIdle;
    if (!this.measurement()) return t.readoutListening;
    if (!this.activeString()) return t.readoutUnclear;
    return this.selectionMode() === 'auto' ? t.readoutDetected : t.readoutSelected;
  });
  readonly statusMessage = computed(() => {
    const t = this.t();
    if (this.status() === 'requesting') return t.statusRequesting;
    const errorKey = this.audio.errorKey();
    if (errorKey) return t.audioErrors[errorKey];
    if (!this.isListening()) return t.statusIdle;
    if (!this.measurement()) {
      return this.inputLevel() < 0.004 ? t.statusNoSignal : t.statusNoPitch;
    }
    if (!this.activeString()) return t.statusNoString;
    if (this.tuningStatus() === 'tuned') return t.statusTuned;
    return this.tuningStatus() === 'flat' ? t.statusFlat : t.statusSharp;
  });
  readonly meterDescription = computed(() => {
    const t = this.t();
    const cents = this.deviationCents();
    if (cents === null) return this.measurement() ? t.meterUnclear : t.meterWaiting;
    if (cents < -3) return t.meterFlat(Math.round(-cents));
    return cents > 3 ? t.meterSharp(Math.round(cents)) : t.meterTuned;
  });
  readonly toggleLabel = computed(() => {
    const t = this.t();
    if (this.status() === 'requesting') return t.startingMicrophone;
    if (this.isListening()) return t.stopTuner;
    return this.status() === 'paused' || this.status() === 'suspended'
      ? t.restartMicrophone
      : t.startMicrophone;
  });

  instrumentName(instrument: InstrumentDefinition): string {
    return this.t().instruments[instrument.id] ?? instrument.name;
  }

  tuningName(tuning: TuningPreset): string {
    return this.t().tunings[tuning.id] ?? tuning.name;
  }

  chooseInstrument(instrumentId: string): void {
    const instrument = getInstrument(instrumentId);
    if (!instrument) return;
    void this.settings.update({
      instrumentId: instrument.id,
      tuningId: instrument.defaultTuningId,
      manualStringId: instrument.tunings[0]?.strings[0]?.id ?? null
    });
  }

  chooseTuning(tuningId: string): void {
    const tuning = getTuning(this.selectedInstrumentId(), tuningId);
    if (!tuning) return;
    void this.settings.update({
      tuningId: tuning.id,
      manualStringId: tuning.strings[0]?.id ?? null
    });
  }

  setMode(mode: 'auto' | 'manual'): void {
    void this.settings.update({
      selectionMode: mode,
      manualStringId:
        mode === 'manual' && !this.manualStringId()
          ? (this.strings()[0]?.id ?? null)
          : this.manualStringId()
    });
  }

  selectString(id: string): void {
    void this.settings.update({ manualStringId: id, selectionMode: 'manual' });
  }

  toggleAudio(): void {
    if (this.isListening()) void this.audio.stop();
    else void this.audio.start();
  }
}
