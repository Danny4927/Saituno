export type AudioStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'suspended'
  | 'paused'
  | 'unsupported'
  | 'permission-denied'
  | 'no-input'
  | 'error';

/** Language-neutral reason; the UI translates it (see core/i18n/messages.ts). */
export type AudioErrorKey =
  | 'unsupported'
  | 'system-paused'
  | 'background'
  | 'no-data'
  | 'processor-stopped'
  | 'permission-denied'
  | 'no-microphone'
  | 'microphone-busy'
  | 'start-failed';

export interface PitchMeasurement {
  readonly frequency: number;
  readonly confidence: number;
  readonly rms: number;
  readonly note: string;
  readonly octave: number;
  readonly midiNote: number;
  readonly targetFrequency: number;
  readonly cents: number;
}

export interface WorkletMeasurementMessage {
  readonly type: 'measurement';
  readonly frequency: number | null;
  readonly confidence: number;
  readonly rms: number;
}
