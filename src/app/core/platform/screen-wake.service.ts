import { computed, effect, inject, Injectable } from '@angular/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { AudioService } from '../audio/audio.service';

/** Keeps the screen on while the microphone is in use. */
@Injectable({ providedIn: 'root' })
export class ScreenWakeService {
  private readonly audio = inject(AudioService);
  // "requesting" counts too: browsers may only grant the lock right after the user's tap,
  // which can be long over once the permission prompt is answered.
  private readonly keepAwake = computed(() =>
    ['requesting', 'listening'].includes(this.audio.status())
  );
  private pending: Promise<void> = Promise.resolve();

  constructor() {
    effect(() => {
      const keepAwake = this.keepAwake();
      // One call after the other, so a quick stop cannot overtake a lock still being requested.
      this.pending = this.pending
        .then(() => (keepAwake ? KeepAwake.keepAwake() : KeepAwake.allowSleep()))
        // Unsupported or refused (e.g. battery saver): the tuner works without it.
        .catch(() => undefined);
    });
  }
}
