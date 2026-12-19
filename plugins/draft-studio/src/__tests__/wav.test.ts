// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  CONVERSION_FAILED_MESSAGE,
  convertRecordingToWav,
  downmixToMono,
  encodeWav,
  prepareAudioForUpload,
  resampleFallback,
  resampleMono,
  WHISPER_SAMPLE_RATE,
  type AudioDecoder
} from '../app/wav.ts';

const RECORDED = { base64: Buffer.from('webm-bytes').toString('base64'), mimeType: 'audio/webm;codecs=opus' };

describe('encodeWav', () => {
  it('writes a 16-bit mono PCM header for the given rate', () => {
    const wav = encodeWav(new Float32Array(3), 16000);
    const view = new DataView(wav.buffer);
    const text = (offset: number, length: number) => String.fromCharCode(...wav.subarray(offset, offset + length));
    expect(wav.length).toBe(44 + 6);
    expect(text(0, 4)).toBe('RIFF');
    expect(view.getUint32(4, true)).toBe(36 + 6);
    expect(text(8, 8)).toBe('WAVEfmt ');
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(16000);
    expect(view.getUint32(28, true)).toBe(32000);
    expect(view.getUint16(32, true)).toBe(2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(text(36, 4)).toBe('data');
    expect(view.getUint32(40, true)).toBe(6);
  });

  it('scales samples to int16 and clips out-of-range values', () => {
    const wav = encodeWav(Float32Array.from([0, 1, -1, 2, -2, 0.5]), 16000);
    const view = new DataView(wav.buffer);
    const samples = Array.from({ length: 6 }, (_, i) => view.getInt16(44 + i * 2, true));
    expect(samples).toEqual([0, 32767, -32768, 32767, -32768, 16383]);
  });

  it('produces a header-only file for empty input', () => {
    expect(encodeWav(new Float32Array(0), 16000).length).toBe(44);
  });
});

describe('downmixToMono', () => {
  it('averages channels and stops at the shortest one', () => {
    expect(Array.from(downmixToMono([Float32Array.from([1, 0.5, 9]), Float32Array.from([0, 0.5])]))).toEqual([0.5, 0.5]);
  });

  it('returns a single channel unchanged and handles no channels', () => {
    const only = Float32Array.from([0.25]);
    expect(downmixToMono([only])).toBe(only);
    expect(downmixToMono([]).length).toBe(0);
  });
});

describe('resampleFallback & resampleMono', () => {
  it('downsamples 48 kHz to 16 kHz while preserving DC and attenuating above-Nyquist energy', () => {
    const constant = new Float32Array(48).fill(0.5);
    const downConstant = resampleFallback(constant, 48000, 16000);
    expect(downConstant.length).toBe(16);
    for (const sample of downConstant) {
      expect(sample).toBeCloseTo(0.5, 4);
    }

    // 24 kHz alternating +1/-1 is well above the 8 kHz Nyquist of 16 kHz output and must not alias.
    const nyquistTone = Float32Array.from({ length: 96 }, (_, i) => (i % 2 === 0 ? 1 : -1));
    const filtered = resampleFallback(nyquistTone, 48000, 16000);
    expect(filtered.length).toBe(32);
    for (let i = 4; i < filtered.length - 4; i += 1) {
      expect(Math.abs(filtered[i])).toBeLessThan(0.05);
    }
  });

  it('downsamples non-integer 44.1 kHz to 16 kHz via polyphase kernels while preserving DC and attenuating Nyquist', () => {
    const constant = new Float32Array(441).fill(0.25);
    const downConstant = resampleFallback(constant, 44100, 16000);
    expect(downConstant.length).toBe(160);
    for (const sample of downConstant) {
      expect(sample).toBeCloseTo(0.25, 4);
    }

    const nyquistTone = Float32Array.from({ length: 441 }, (_, i) => (i % 2 === 0 ? 1 : -1));
    const filtered = resampleFallback(nyquistTone, 44100, 16000);
    expect(filtered.length).toBe(160);
    for (let i = 6; i < filtered.length - 6; i += 1) {
      expect(Math.abs(filtered[i])).toBeLessThan(0.05);
    }
  });

  it('upsamples 8 kHz to 16 kHz with linear interpolation', () => {
    const out = resampleFallback(Float32Array.from([0, 1]), 8000, 16000);
    expect(out.length).toBe(4);
    expect(out[0]).toBeCloseTo(0);
    expect(out[1]).toBeCloseTo(0.5);
    expect(out[2]).toBeCloseTo(1);
  });

  it('returns input unchanged when sample rate already matches or input is empty', async () => {
    const input = Float32Array.from([0.2, -0.2]);
    expect(resampleFallback(input, 16000, 16000)).toBe(input);
    expect(await resampleMono(input, 16000, 16000)).toBe(input);
    expect((await resampleMono(new Float32Array(0), 48000, 16000)).length).toBe(0);
  });

  it('rejects non-positive sample rates', async () => {
    expect(() => resampleFallback(Float32Array.from([0.1]), 0, 16000)).toThrow('invalid sample rate');
    await expect(resampleMono(Float32Array.from([0.1]), -1, 16000)).rejects.toThrow('invalid sample rate');
  });
});

describe('convertRecordingToWav', () => {
  it('decodes the original bytes at 16 kHz and returns base64 WAV', async () => {
    const decode = vi.fn<AudioDecoder>(async () => ({ sampleRate: WHISPER_SAMPLE_RATE, channels: [Float32Array.from([0, 0.5]), Float32Array.from([0, 0.5])] }));
    const result = await convertRecordingToWav(RECORDED, decode);
    const [bytes, rate] = decode.mock.calls[0];
    expect(Buffer.from(bytes).toString()).toBe('webm-bytes');
    expect(rate).toBe(16000);
    expect(result.mimeType).toBe('audio/wav');
    const wav = Buffer.from(result.base64, 'base64');
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    expect(wav.length).toBe(44 + 4);
    expect(wav.readInt16LE(46)).toBe(16383);
  });

  it('resamples audio when the browser decoder returns 48 kHz (WebKit/macOS)', async () => {
    const decode = vi.fn<AudioDecoder>(async () => ({ sampleRate: 48000, channels: [new Float32Array(6).fill(0.5)] }));
    const result = await convertRecordingToWav(RECORDED, decode);
    expect(result.mimeType).toBe('audio/wav');
    const wav = Buffer.from(result.base64, 'base64');
    expect(wav.readUInt32LE(24)).toBe(16000);
    expect(wav.length).toBe(44 + 4);
    expect(wav.readInt16LE(46)).toBe(16383);
  });

  it('fails with a clear recording error when decoding fails or sample rate is invalid', async () => {
    const decodeFail = vi.fn<AudioDecoder>(async () => {
      throw new DOMException('Unable to decode audio data', 'EncodingError');
    });
    await expect(convertRecordingToWav(RECORDED, decodeFail)).rejects.toMatchObject({ code: 'RECORDING_FAILED', message: CONVERSION_FAILED_MESSAGE });

    const invalidRate = vi.fn<AudioDecoder>(async () => ({ sampleRate: 0, channels: [new Float32Array(4)] }));
    await expect(convertRecordingToWav(RECORDED, invalidRate)).rejects.toMatchObject({ code: 'RECORDING_FAILED' });
  });
});

describe('prepareAudioForUpload', () => {
  const converted = { base64: 'UklGRg==', mimeType: 'audio/wav' };

  it('converts when the server asks for WAV', async () => {
    const convert = vi.fn(async () => converted);
    const rpc = { call: vi.fn(async () => ({ audioFormat: 'wav' })) };
    await expect(prepareAudioForUpload(rpc, RECORDED, convert)).resolves.toBe(converted);
    expect(rpc.call).toHaveBeenCalledWith('draftStudio.status');
  });

  it.each([
    ['the recorded format', async () => ({ audioFormat: 'recorded' })],
    ['an older server without audioFormat', async () => ({ sttProvider: 'system' })],
    ['an unreadable status', async () => Promise.reject(new Error('rpc down'))]
  ])('sends the recording as captured for %s', async (_label, call) => {
    const convert = vi.fn();
    await expect(prepareAudioForUpload({ call }, RECORDED, convert)).resolves.toBe(RECORDED);
    expect(convert).not.toHaveBeenCalled();
  });
});
