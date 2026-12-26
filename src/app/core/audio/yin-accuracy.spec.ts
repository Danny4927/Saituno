import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { estimatePitch } from '../../../../public/worklets/yin-processor.js';
import { centsFromTarget, INSTRUMENTS } from '../../domain/tuner/tuning-catalog';

// Synthetic plucked strings, processed like in the app: 48 kHz input, 4:1 box
// decimation, 2,048-sample window. This checks the algorithm only; it says
// nothing about real microphones, rooms or instruments.
const INPUT_RATE = 48_000;
const HARMONICS = [1, 0.7, 0.5, 0.35, 0.2, 0.1];

interface Pluck {
  /** Seconds since the pluck; later windows are quieter and purer. */
  readonly start?: number;
  readonly amplitude?: number;
  readonly noise?: number;
  readonly harmonics?: readonly number[];
  readonly inputRate?: number;
}

function pluckAt(frequency: number, index: number, options: Pluck): number {
  const time = (options.start ?? 0) + index / (options.inputRate ?? INPUT_RATE);
  return (options.harmonics ?? HARMONICS).reduce((sum, level, order) => {
    const decay = Math.exp((-time * (order + 1)) / 1.2);
    return sum + level * decay * Math.sin(2 * Math.PI * frequency * (order + 1) * time + order);
  }, 0);
}

function pluck(frequency: number, options: Pluck = {}): Float32Array {
  let seed = 1;
  const noise = (): number => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (options.noise ?? 0) * ((seed / 2_147_483_647) * 2 - 1);
  };
  return Float32Array.from({ length: 2048 }, (_, index) => {
    let sum = 0;
    for (let offset = 0; offset < 4; offset += 1) {
      sum += (options.amplitude ?? 0.3) * pluckAt(frequency, index * 4 + offset, options) + noise();
    }
    return sum / 4;
  });
}

function measuredCents(frequency: number, options: Pluck = {}): number {
  const result = estimatePitch(pluck(frequency, options), (options.inputRate ?? INPUT_RATE) / 4);
  expect(result, `${frequency} Hz`).not.toBeNull();
  return centsFromTarget(result!.frequency, frequency)!;
}

const strings = [
  ...new Map(
    INSTRUMENTS.flatMap(({ tunings }) => tunings.flatMap((tuning) => tuning.strings)).map(
      (string) => [string.midi, string] as const
    )
  ).values()
];

describe('YIN accuracy with synthetic strings', () => {
  it.each(strings.map(({ id, frequency }) => [id, frequency] as const))(
    'measures %s within 1 cent, fresh, decaying, noisy and detuned',
    (_, frequency) => {
      const conditions: Pluck[] = [
        {},
        { inputRate: 44_100 },
        { start: 0.8 },
        { start: 2 },
        { noise: 0.01 },
        // Small speakers and microphones often lose most of the fundamental.
        { harmonics: [0.12, 0.65, 0.2] }
      ];
      for (const condition of conditions) {
        expect(
          Math.abs(measuredCents(frequency, condition)),
          JSON.stringify(condition)
        ).toBeLessThan(1);
      }
      for (const detune of [-50, -25, -10, -5, 5, 10, 25, 50]) {
        const error = measuredCents(frequency * 2 ** (detune / 1200));
        expect(Math.abs(error), `${detune} cents`).toBeLessThan(1);
      }
    }
  );

  it('measures quiet strings down to the level gate and rejects anything below', () => {
    expect(Math.abs(measuredCents(30.8677, { amplitude: 0.01 }))).toBeLessThan(1);
    expect(estimatePitch(pluck(30.8677, { amplitude: 0.001 }), 12_000)).toBeNull();
  });

  it('never reports a pitch outside the supported range for several strings at once', () => {
    const chord = pluck(82.4069);
    const [a, g] = [pluck(110), pluck(195.9977)];
    const result = estimatePitch(
      chord.map((sample, index) => sample + a[index]! + g[index]!),
      12_000
    );
    if (result) {
      expect(result.frequency).toBeGreaterThanOrEqual(25);
      expect(result.frequency).toBeLessThanOrEqual(1500);
    }
  });
});

describe('YIN worklet processor', () => {
  interface Processor {
    port: { postMessage: ReturnType<typeof vi.fn> };
    process(inputs: Float32Array[][]): boolean;
  }
  let createProcessor: () => Processor;

  beforeAll(async () => {
    vi.stubGlobal('sampleRate', INPUT_RATE);
    vi.stubGlobal(
      'AudioWorkletProcessor',
      class {
        port = { postMessage: vi.fn() };
      }
    );
    vi.stubGlobal('registerProcessor', (_: string, processor: new () => Processor) => {
      createProcessor = () => new processor();
    });
    vi.resetModules();
    await import('../../../../public/worklets/yin-processor.js');
  });
  afterAll(() => vi.unstubAllGlobals());

  it('settles on low B within 200 ms and then reports about 23 times per second', () => {
    const processor = createProcessor();
    let firstAccurate = Number.POSITIVE_INFINITY;
    for (let block = 0; block * 128 < INPUT_RATE; block += 1) {
      const samples = Float32Array.from(
        { length: 128 },
        (_, index) => 0.3 * pluckAt(30.8677, block * 128 + index, {})
      );
      expect(processor.process([[samples]])).toBe(true);
      const frequency = processor.port.postMessage.mock.lastCall?.[0].frequency as number | null;
      if (frequency && Math.abs(centsFromTarget(frequency, 30.8677)!) < 2) {
        firstAccurate = Math.min(firstAccurate, ((block + 1) * 128) / INPUT_RATE);
      }
    }
    expect(firstAccurate).toBeLessThan(0.2);
    expect(processor.port.postMessage.mock.calls.length).toBeGreaterThanOrEqual(20);
    expect(processor.port.postMessage.mock.calls.length).toBeLessThanOrEqual(30);
  });

  it('keeps reporting the input level during silence', () => {
    const processor = createProcessor();
    for (let block = 0; block < 40; block += 1) processor.process([[new Float32Array(128)]]);
    expect(processor.port.postMessage).toHaveBeenCalledWith({
      type: 'measurement',
      frequency: null,
      confidence: 0,
      rms: 0
    });
  });
});
