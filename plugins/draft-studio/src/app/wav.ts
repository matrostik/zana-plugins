import { STATUS_METHOD, type StatusResponse } from '../shared/protocol.ts';
import { blobToBase64, RecordingError, type RecordedAudio } from './recorder.ts';

/** whisper.cpp expects 16 kHz mono 16-bit PCM. */
export const WHISPER_SAMPLE_RATE = 16_000;
const WAV_HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;
/** Polyphase fractional-delay resolution for non-integer downsampling ratios (e.g. 44.1 kHz → 16 kHz). */
const POLYPHASE_STEPS = 256;

export const CONVERSION_FAILED_MESSAGE = "This recording couldn't be prepared for Local Whisper. Try again.";

/** The decoded audio this module needs: per-channel samples at a known rate. */
export interface DecodedAudio {
  sampleRate: number;
  channels: Float32Array[];
}

/** Decodes compressed audio, resampled to `sampleRate`. Injected in tests. */
export type AudioDecoder = (bytes: ArrayBuffer, sampleRate: number) => Promise<DecodedAudio>;

/**
 * Browser decoder. An OfflineAudioContext at 16 kHz makes Chromium resample as it decodes
 * without needing a user gesture or audio output device. WebKit/WKWebView may ignore the
 * requested rate and return the source rate (44.1/48 kHz), which `convertRecordingToWav`
 * resamples afterwards.
 */
export const browserAudioDecoder: AudioDecoder = async (bytes, sampleRate) => {
  const context = new OfflineAudioContext(1, 1, sampleRate);
  const buffer = await context.decodeAudioData(bytes);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  return { sampleRate: buffer.sampleRate, channels };
};

/** Averages channels into one. Returns the single channel unchanged. */
export function downmixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 0) return new Float32Array(0);
  if (channels.length === 1) return channels[0];
  const length = Math.min(...channels.map((channel) => channel.length));
  const mono = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    let sum = 0;
    for (const channel of channels) sum += channel[i];
    mono[i] = sum / channels.length;
  }
  return mono;
}

/** Precomputes normalized Hann-windowed sinc filter kernels per fractional phase. */
function buildPolyphaseKernels(ratio: number, radius: number, phaseSteps: number): Float32Array {
  const tapCount = 2 * radius + 2;
  const phaseCount = phaseSteps === 0 ? 1 : phaseSteps + 1;
  const kernels = new Float32Array(phaseCount * tapCount);
  const twoPiCutoff = (2 * Math.PI * 0.45) / ratio;
  const windowScale = Math.PI / (radius + 1);

  for (let p = 0; p < phaseCount; p += 1) {
    const frac = phaseSteps === 0 ? 0 : p / phaseSteps;
    const offset = p * tapCount;
    let weightSum = 0;
    for (let t = 0; t < tapCount; t += 1) {
      const dx = t - radius - frac;
      const angle = twoPiCutoff * dx;
      const sinc = angle === 0 ? 1 : Math.sin(angle) / angle;
      const hann = 0.5 * (1 + Math.cos(windowScale * dx));
      const weight = sinc * hann;
      kernels[offset + t] = weight;
      weightSum += weight;
    }
    if (weightSum !== 0) {
      for (let t = 0; t < tapCount; t += 1) kernels[offset + t] /= weightSum;
    }
  }
  return kernels;
}

function downsampleHannSinc(samples: Float32Array, ratio: number, outputLength: number): Float32Array {
  const output = new Float32Array(outputLength);
  const last = samples.length - 1;
  const radius = Math.max(4, Math.ceil(3 * ratio));
  const tapCount = 2 * radius + 2;
  const phaseSteps = Number.isInteger(ratio) ? 0 : POLYPHASE_STEPS;
  const kernels = buildPolyphaseKernels(ratio, radius, phaseSteps);

  for (let i = 0; i < outputLength; i += 1) {
    const center = i * ratio;
    const base = Math.floor(center);
    const phase = phaseSteps === 0 ? 0 : Math.round((center - base) * phaseSteps);
    const offset = phase * tapCount;
    const firstIndex = base - radius;

    if (firstIndex >= 0 && firstIndex + tapCount - 1 <= last) {
      let sum = 0;
      for (let t = 0; t < tapCount; t += 1) sum += samples[firstIndex + t] * kernels[offset + t];
      output[i] = sum;
    } else {
      const tStart = Math.max(0, -firstIndex);
      const tEnd = Math.min(tapCount - 1, last - firstIndex);
      let sum = 0;
      let weightSum = 0;
      for (let t = tStart; t <= tEnd; t += 1) {
        const weight = kernels[offset + t];
        sum += samples[firstIndex + t] * weight;
        weightSum += weight;
      }
      output[i] = weightSum !== 0 ? sum / weightSum : 0;
    }
  }
  return output;
}

/**
 * Pure-JS resampler fallback when OfflineAudioContext cannot render at `toRate`.
 * Applies a precomputed polyphase Hann-windowed sinc low-pass filter when downsampling so energy
 * above `toRate / 2` does not fold into the speech band; uses linear interpolation when upsampling.
 */
export function resampleFallback(samples: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (!Number.isFinite(fromRate) || !Number.isFinite(toRate) || fromRate <= 0 || toRate <= 0) {
    throw new Error('invalid sample rate');
  }
  if (fromRate === toRate || samples.length === 0) return samples;
  const ratio = fromRate / toRate;
  const outputLength = Math.max(1, Math.round(samples.length / ratio));
  if (ratio > 1) return downsampleHannSinc(samples, ratio, outputLength);

  const output = new Float32Array(outputLength);
  const last = samples.length - 1;
  for (let i = 0; i < outputLength; i += 1) {
    const position = i * ratio;
    const index = Math.min(Math.floor(position), last);
    const next = Math.min(index + 1, last);
    const weight = position - index;
    output[i] = samples[index] + (samples[next] - samples[index]) * weight;
  }
  return output;
}

/**
 * Resamples mono samples to `toRate`. Uses Web Audio's OfflineAudioContext when available
 * and falls back to `resampleFallback` on engines that ignore the requested rate or lack the API.
 */
export async function resampleMono(samples: Float32Array, fromRate: number, toRate: number): Promise<Float32Array> {
  if (!Number.isFinite(fromRate) || !Number.isFinite(toRate) || fromRate <= 0 || toRate <= 0) {
    throw new Error('invalid sample rate');
  }
  if (fromRate === toRate || samples.length === 0) return samples;
  if (typeof OfflineAudioContext === 'function') {
    try {
      const targetLength = Math.max(1, Math.round((samples.length * toRate) / fromRate));
      const context = new OfflineAudioContext(1, targetLength, toRate);
      const sourceBuffer = context.createBuffer(1, samples.length, fromRate);
      sourceBuffer.getChannelData(0).set(samples);
      const source = context.createBufferSource();
      source.buffer = sourceBuffer;
      source.connect(context.destination);
      source.start(0);
      const rendered = await context.startRendering();
      if (rendered.sampleRate === toRate && rendered.length > 0) {
        return rendered.getChannelData(0);
      }
    } catch {
      // Fall through to deterministic JS resampling below.
    }
  }
  return resampleFallback(samples, fromRate, toRate);
}

/** Encodes mono float samples in [-1, 1] as a 16-bit PCM WAV file. Out-of-range samples are clipped. */
export function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array<ArrayBuffer> {
  const dataBytes = samples.length * BYTES_PER_SAMPLE;
  const bytes = new Uint8Array(WAV_HEADER_BYTES + dataBytes);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM format chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * BYTES_PER_SAMPLE, true); // byte rate
  view.setUint16(32, BYTES_PER_SAMPLE, true); // block align
  view.setUint16(34, 8 * BYTES_PER_SAMPLE, true); // bits per sample
  ascii(36, 'data');
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i += 1) {
    const clipped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(WAV_HEADER_BYTES + i * BYTES_PER_SAMPLE, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
  }
  return bytes;
}

function base64ToBytes(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Converts a captured recording (WebM, Ogg, or MP4) to 16 kHz mono WAV. */
export async function convertRecordingToWav(audio: RecordedAudio, decode: AudioDecoder = browserAudioDecoder): Promise<RecordedAudio> {
  let wav: Uint8Array<ArrayBuffer>;
  try {
    const decoded = await decode(base64ToBytes(audio.base64), WHISPER_SAMPLE_RATE);
    if (!Number.isFinite(decoded.sampleRate) || decoded.sampleRate <= 0) {
      throw new Error('decoder returned an invalid sample rate');
    }
    const mono = downmixToMono(decoded.channels);
    const resampled = decoded.sampleRate === WHISPER_SAMPLE_RATE ? mono : await resampleMono(mono, decoded.sampleRate, WHISPER_SAMPLE_RATE);
    wav = encodeWav(resampled, WHISPER_SAMPLE_RATE);
  } catch {
    throw new RecordingError('RECORDING_FAILED', CONVERSION_FAILED_MESSAGE);
  }
  return { base64: await blobToBase64(new Blob([wav], { type: 'audio/wav' })), mimeType: 'audio/wav' };
}

type StatusRpc = { call(method: string, input?: unknown): Promise<unknown> };

/**
 * Returns the recording in the format the active speech provider needs. If status can't be
 * read, the recording is sent as captured and the server reports any format problem.
 */
export async function prepareAudioForUpload(
  rpc: StatusRpc,
  audio: RecordedAudio,
  convert: (audio: RecordedAudio) => Promise<RecordedAudio> = convertRecordingToWav
): Promise<RecordedAudio> {
  const status = (await rpc.call(STATUS_METHOD).catch(() => null)) as Partial<StatusResponse> | null;
  return status?.audioFormat === 'wav' ? convert(audio) : audio;
}
