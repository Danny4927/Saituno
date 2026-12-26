import { afterEach, describe, expect, it, vi } from 'vitest';
import { Injector, runInInjectionContext } from '@angular/core';
import { DEFAULT_SETTINGS, SettingsService } from '../settings/settings.service';
import { AudioService } from './audio.service';

function createService(referenceFrequency = 440): AudioService {
  const settings = { settings: () => ({ ...DEFAULT_SETTINGS, referenceFrequency }) };
  const injector = Injector.create({
    providers: [{ provide: SettingsService, useValue: settings }]
  });
  return runInInjectionContext(injector, () => new AudioService());
}

class FakeAudioContext {
  static latest: FakeAudioContext | null = null;
  state = 'suspended';
  onstatechange: (() => void) | null = null;
  readonly destination = {};
  readonly audioWorklet = { addModule: vi.fn().mockResolvedValue(undefined) };
  readonly source = { connect: vi.fn(), disconnect: vi.fn() };
  readonly gainNode = { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() };
  readonly resume = vi.fn().mockImplementation(async () => {
    this.state = 'running';
  });
  readonly close = vi.fn().mockImplementation(async () => {
    this.state = 'closed';
  });
  readonly createMediaStreamSource = vi.fn(() => this.source);
  readonly createGain = vi.fn(() => this.gainNode);

  constructor() {
    FakeAudioContext.latest = this;
  }
}

class FakeAudioWorkletNode {
  static latest: FakeAudioWorkletNode | null = null;
  readonly port = { onmessage: null as ((event: MessageEvent) => void) | null };
  onprocessorerror: (() => void) | null = null;
  readonly connect = vi.fn();
  readonly disconnect = vi.fn();

  constructor() {
    FakeAudioWorkletNode.latest = this;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AudioService', () => {
  it('reports unsupported when browser audio APIs are unavailable', async () => {
    vi.stubGlobal('navigator', { mediaDevices: undefined });
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('AudioWorkletNode', undefined);

    const service = createService();
    await service.start();

    expect(service.status()).toBe('unsupported');
    expect(service.errorKey()).toBe('unsupported');
  });

  it('maps microphone permission denial to a dedicated state', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', class {});

    const service = createService();
    await service.start();

    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(service.status()).toBe('permission-denied');
    expect(service.errorKey()).toBe('permission-denied');
  });

  it('releases microphone tracks and audio nodes when stopped', async () => {
    const stopTrack = vi.fn();
    const audioTrack = { readyState: 'live' as MediaStreamTrackState, stop: stopTrack };
    const getUserMedia = vi.fn().mockResolvedValue({
      active: true,
      getAudioTracks: () => [audioTrack],
      getTracks: () => [audioTrack]
    });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('document', {
      baseURI: 'https://saituno.test/',
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    });
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);

    const service = createService();
    await service.start();

    expect(service.status()).toBe('listening');
    await service.stop();

    expect(stopTrack).toHaveBeenCalledOnce();
    expect(service.status()).toBe('idle');
    expect(service.measurement()).toBeNull();
  });

  it('maps a missing microphone to a dedicated state', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('Missing', 'NotFoundError'));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', class {});

    const service = createService();
    await service.start();

    expect(service.status()).toBe('no-input');
    expect(service.errorKey()).toBe('no-microphone');
  });

  it('resumes the AudioContext again after the microphone permission prompt', async () => {
    const audioTrack = { readyState: 'live' as MediaStreamTrackState, stop: vi.fn() };
    const getUserMedia = vi.fn().mockImplementation(async () => {
      // Simulate browsers suspending audio while their permission UI is open.
      FakeAudioContext.latest!.state = 'suspended';
      return { active: true, getAudioTracks: () => [audioTrack], getTracks: () => [audioTrack] };
    });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('document', {
      baseURI: 'https://saituno.test/',
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    });
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);

    const service = createService();
    await service.start();

    expect(FakeAudioContext.latest!.resume).toHaveBeenCalledTimes(2);
    expect(service.status()).toBe('listening');
    await service.stop();
  });
  it('stops the microphone when the document enters the background', async () => {
    const stopTrack = vi.fn();
    const audioTrack = { readyState: 'live' as MediaStreamTrackState, stop: stopTrack };
    const getUserMedia = vi.fn().mockResolvedValue({
      active: true,
      getAudioTracks: () => [audioTrack],
      getTracks: () => [audioTrack]
    });
    let visibilityHandler: (() => void) | undefined;
    const fakeDocument = {
      baseURI: 'https://saituno.test/',
      visibilityState: 'visible',
      addEventListener: vi.fn((event: string, handler: () => void) => {
        if (event === 'visibilitychange') visibilityHandler = handler;
      }),
      removeEventListener: vi.fn()
    };
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('document', fakeDocument);
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);

    const service = createService();
    await service.start();
    expect(service.status()).toBe('listening');

    fakeDocument.visibilityState = 'hidden';
    visibilityHandler?.();
    await vi.waitFor(() => expect(service.status()).toBe('paused'));

    expect(stopTrack).toHaveBeenCalledOnce();
    expect(service.errorKey()).toBe('background');
    expect(FakeAudioContext.latest!.state).toBe('closed');
  });

  it('does not keep the microphone on when the user left during the permission prompt', async () => {
    const stopTrack = vi.fn();
    const audioTrack = { readyState: 'live' as MediaStreamTrackState, stop: stopTrack };
    const fakeDocument = {
      baseURI: 'https://saituno.test/',
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    };
    const getUserMedia = vi.fn().mockImplementation(async () => {
      fakeDocument.visibilityState = 'hidden';
      return { active: true, getAudioTracks: () => [audioTrack], getTracks: () => [audioTrack] };
    });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('document', fakeDocument);
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);

    const service = createService();
    await service.start();

    expect(service.status()).toBe('paused');
    expect(stopTrack).toHaveBeenCalledOnce();
  });

  it('names measured notes relative to the chosen reference pitch', async () => {
    const audioTrack = { readyState: 'live' as MediaStreamTrackState, stop: vi.fn() };
    const getUserMedia = vi.fn().mockResolvedValue({
      active: true,
      getAudioTracks: () => [audioTrack],
      getTracks: () => [audioTrack]
    });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('document', {
      baseURI: 'https://saituno.test/',
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    });
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);

    const service = createService(432);
    await service.start();
    FakeAudioWorkletNode.latest!.port.onmessage!({
      data: { type: 'measurement', frequency: 432, confidence: 0.9, rms: 0.1 }
    } as MessageEvent);

    expect(service.measurement()).toMatchObject({ note: 'A', octave: 4, targetFrequency: 432 });
    expect(service.measurement()!.cents).toBeCloseTo(0, 5);
    await service.stop();
  });
});
