import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import {
  AudioErrorKey,
  AudioStatus,
  PitchMeasurement,
  WorkletMeasurementMessage
} from './audio.models';
import { SettingsService } from '../settings/settings.service';
import { frequencyToPitch } from './pitch-math';

/** How long the last reading stays visible after the sound has faded. */
export const HOLD_MS = 1500;

@Injectable({ providedIn: 'root' })
export class AudioService implements OnDestroy {
  private readonly settings = inject(SettingsService);
  private readonly _status = signal<AudioStatus>('idle');
  private readonly _measurement = signal<PitchMeasurement | null>(null);
  private readonly _isHeld = signal(false);
  private readonly _errorKey = signal<AudioErrorKey | null>(null);
  private readonly _inputLevel = signal(0);

  readonly status = this._status.asReadonly();
  readonly measurement = this._measurement.asReadonly();
  /** True while `measurement` is the last reading of a sound that has faded. */
  readonly isHeld = this._isHeld.asReadonly();
  readonly errorKey = this._errorKey.asReadonly();
  readonly inputLevel = this._inputLevel.asReadonly();

  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private worklet: AudioWorkletNode | null = null;
  private silentGain: GainNode | null = null;
  private recentFrequencies: number[] = [];
  private startInProgress = false;
  private receivedWorkletMessage = false;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private startupTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') void this.pauseForBackground();
  };
  private readonly handlePageHide = (): void => {
    void this.pauseForBackground();
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', this.handlePageHide);
    }
  }

  async start(): Promise<void> {
    if (this._status() === 'suspended' && this.audioContext) {
      try {
        await this.audioContext.resume();
        if (this.audioContext.state === 'running') {
          this._status.set('listening');
          this._errorKey.set(null);
          return;
        }
      } catch {
        // Fall through and rebuild the audio graph below.
      }
      await this.releaseAudioResources();
    }
    if (this._status() === 'listening' || this.startInProgress) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof AudioContext === 'undefined' ||
      typeof AudioWorkletNode === 'undefined'
    ) {
      this._status.set('unsupported');
      this._errorKey.set('unsupported');
      return;
    }

    this.startInProgress = true;
    this._status.set('requesting');
    this.clearMeasurement();
    this._inputLevel.set(0);
    this._errorKey.set(null);
    this.recentFrequencies = [];
    this.receivedWorkletMessage = false;

    try {
      // Start the context directly inside the user's click gesture. Some browsers
      // suspend it again while the microphone permission prompt is open.
      this.audioContext = new AudioContext({ latencyHint: 'interactive' });
      await this.audioContext.resume();

      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        },
        video: false
      });

      const audioTrack = this.stream.getAudioTracks()[0];
      if (!audioTrack || audioTrack.readyState !== 'live') {
        throw new Error('The microphone stream has no live audio track.');
      }

      // Re-check after the permission dialog. Mobile browsers may suspend the
      // AudioContext while the browser-owned permission UI has focus.
      await this.ensureAudioContextRunning();

      const workletUrl = new URL('worklets/yin-processor.js', document.baseURI);
      await this.audioContext.audioWorklet.addModule(workletUrl);

      // Loading the worklet can also outlast the original user activation.
      await this.ensureAudioContextRunning();

      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.worklet = new AudioWorkletNode(this.audioContext, 'saituno-yin', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        channelCount: 1,
        channelCountMode: 'explicit',
        channelInterpretation: 'speakers'
      });
      this.silentGain = this.audioContext.createGain();
      this.silentGain.gain.value = 0;

      this.worklet.port.onmessage = (event: MessageEvent<WorkletMeasurementMessage>) => {
        this.receivedWorkletMessage = true;
        this.clearStartupTimer();
        this.handleWorkletMessage(event.data);
      };
      this.worklet.onprocessorerror = () => {
        void this.handleProcessorError();
      };

      this.audioContext.onstatechange = () => {
        if (this.audioContext?.state === 'running' && this.stream?.active) {
          if (this._status() === 'suspended') {
            this._status.set('listening');
            this._errorKey.set(null);
          }
        } else if (
          (this.audioContext?.state === 'suspended' ||
            (this.audioContext?.state as string) === 'interrupted') &&
          this._status() === 'listening'
        ) {
          this._status.set('suspended');
          this._errorKey.set('system-paused');
        }
      };

      this.source.connect(this.worklet);
      this.worklet.connect(this.silentGain);
      this.silentGain.connect(this.audioContext.destination);

      await this.ensureAudioContextRunning();
      this._status.set('listening');

      // The user may have left while the permission prompt was open. No further
      // visibilitychange event follows, so stop the microphone here.
      if (document.visibilityState === 'hidden') {
        await this.pauseForBackground();
        return;
      }

      // Even a silent microphone produces worklet messages. If no message
      // arrives at all, the worklet graph is not processing the input stream.
      this.startupTimer = setTimeout(() => {
        if (!this.receivedWorkletMessage && this._status() === 'listening') {
          this._status.set('error');
          this._errorKey.set('no-data');
          void this.releaseAudioResources();
        }
      }, 2500);
    } catch (error) {
      await this.releaseAudioResources();
      const key = this.getErrorKey(error);
      this._status.set(this.getErrorStatus(key));
      this._errorKey.set(key);
    } finally {
      this.startInProgress = false;
    }
  }

  async stop(): Promise<void> {
    await this.releaseAudioResources();
    this.recentFrequencies = [];
    this.clearMeasurement();
    this._inputLevel.set(0);
    this._errorKey.set(null);
    this._status.set('idle');
  }

  ngOnDestroy(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this.handlePageHide);
    }
    this.endHold();
    void this.releaseAudioResources();
  }

  private async pauseForBackground(): Promise<void> {
    if (this._status() !== 'listening') return;
    this._status.set('paused');
    this._errorKey.set('background');
    this.clearMeasurement();
    this._inputLevel.set(0);
    this.recentFrequencies = [];
    await this.releaseAudioResources();
  }

  private async ensureAudioContextRunning(): Promise<void> {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      throw new Error('The AudioContext could not be opened.');
    }
    if (this.audioContext.state !== 'running') {
      await this.audioContext.resume();
    }
    if (this.audioContext.state !== 'running') {
      throw new Error('The AudioContext is not running.');
    }
  }

  /** Keeps the last reading for a moment, so a fading string can still be read. */
  private holdMeasurement(): void {
    if (!this._measurement() || this._isHeld()) return;
    this._isHeld.set(true);
    this.holdTimer = setTimeout(() => this.clearMeasurement(), HOLD_MS);
  }

  private endHold(): void {
    if (this.holdTimer !== null) clearTimeout(this.holdTimer);
    this.holdTimer = null;
    this._isHeld.set(false);
  }

  private clearMeasurement(): void {
    this.endHold();
    this._measurement.set(null);
  }

  private clearStartupTimer(): void {
    if (this.startupTimer !== null) {
      clearTimeout(this.startupTimer);
      this.startupTimer = null;
    }
  }

  private async handleProcessorError(): Promise<void> {
    this._errorKey.set('processor-stopped');
    await this.releaseAudioResources();
    this._status.set('error');
  }

  private handleWorkletMessage(message: WorkletMeasurementMessage): void {
    if (message.type !== 'measurement') return;
    this._inputLevel.set(message.rms);
    if (!message.frequency || message.confidence < 0.65) {
      this.holdMeasurement();
      this.recentFrequencies = [];
      return;
    }

    this.recentFrequencies.push(message.frequency);
    if (this.recentFrequencies.length > 5) this.recentFrequencies.shift();
    const sorted = [...this.recentFrequencies].sort((a, b) => a - b);
    const frequency = sorted[Math.floor(sorted.length / 2)];
    const pitch = frequencyToPitch(frequency, this.settings.settings().referenceFrequency);
    if (!pitch) {
      this.clearMeasurement();
      return;
    }

    this.endHold();
    this._measurement.set({
      ...pitch,
      confidence: message.confidence,
      rms: message.rms
    });
  }

  private async releaseAudioResources(): Promise<void> {
    this.clearStartupTimer();
    if (this.worklet) {
      this.worklet.port.onmessage = null;
      this.worklet.disconnect();
      this.worklet = null;
    }
    this.source?.disconnect();
    this.source = null;
    this.silentGain?.disconnect();
    this.silentGain = null;

    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;

    if (this.audioContext) {
      this.audioContext.onstatechange = null;
      if (this.audioContext.state !== 'closed') {
        await this.audioContext.close().catch(() => undefined);
      }
    }
    this.audioContext = null;
  }

  private getErrorStatus(key: AudioErrorKey): AudioStatus {
    if (key === 'permission-denied') return 'permission-denied';
    return key === 'no-microphone' ? 'no-input' : 'error';
  }

  private getErrorKey(error: unknown): AudioErrorKey {
    if (!(error instanceof DOMException)) return 'start-failed';
    switch (error.name) {
      case 'NotAllowedError':
        return 'permission-denied';
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return 'no-microphone';
      case 'NotReadableError':
        return 'microphone-busy';
      default:
        return 'start-failed';
    }
  }
}
