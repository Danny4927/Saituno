import type { Page } from '@playwright/test';

interface FakeWindow extends Window {
  playPitch(frequency: number | null, rms?: number): void;
}

/**
 * Replaces the microphone and the AudioWorklet, so a test decides which pitch
 * the app "hears". Real audio processing is covered by the other E2E tests.
 */
export async function fakeMicrophone(page: Page, options: { denied?: boolean } = {}): Promise<void> {
  await page.addInitScript(({ denied }) => {
    let port: { onmessage: ((event: { data: unknown }) => void) | null } | null = null;
    const node = { connect() {}, disconnect() {} };

    class FakeAudioContext {
      state = 'running';
      onstatechange = null;
      destination = {};
      audioWorklet = { addModule: async () => undefined };
      resume = async () => undefined;
      close = async () => undefined;
      createMediaStreamSource = () => node;
      createGain = () => ({ ...node, gain: { value: 1 } });
    }
    class FakeAudioWorkletNode {
      port = { onmessage: null };
      connect() {}
      disconnect() {}
      constructor() {
        port = this.port;
      }
    }
    const track = { readyState: 'live', stop() {} };
    Object.assign(window, {
      AudioContext: FakeAudioContext,
      AudioWorkletNode: FakeAudioWorkletNode,
      playPitch(frequency: number | null, rms = 0.2) {
        // Five equal readings fill the median filter.
        for (let i = 0; i < 5; i += 1) {
          port?.onmessage?.({
            data: { type: 'measurement', frequency, confidence: frequency ? 0.95 : 0, rms }
          });
        }
      }
    });
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      configurable: true,
      value: async () => {
        if (denied) throw new DOMException('Denied', 'NotAllowedError');
        return { active: true, getAudioTracks: () => [track], getTracks: () => [track] };
      }
    });
  }, options);
}

export async function playPitch(page: Page, frequency: number | null, rms?: number): Promise<void> {
  await page.evaluate(
    ([pitch, level]) =>
      (window as unknown as FakeWindow).playPitch(pitch ?? null, level ?? undefined),
    [frequency, rms] as const
  );
}

/** Makes the page believe it runs as an installed home-screen app. */
export async function installApp(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
  });
}

/** Frequency of the low E string (E2), shifted by the given cents. */
export function lowE(cents = 0): number {
  return 82.4069 * 2 ** (cents / 1200);
}
