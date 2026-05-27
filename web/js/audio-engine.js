const GAP_BETWEEN_SYMBOLS_MS = 250;
const GAP_BETWEEN_WORDS_MS = 300;

/**
 * Simple seeded PRNG (mulberry32) for reproducible clip choice per name.
 * @param {string} seed
 */
export function createSeededRandom(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function next() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/**
 * @param {AudioBuffer[]} buffers
 * @param {() => number} random
 */
function pickRandom(buffers, random) {
  if (!buffers.length) throw new Error('No audio buffers available');
  const index = Math.floor(random() * buffers.length);
  return buffers[index];
}

/**
 * @param {string} morseCode
 * @param {{ short: AudioBuffer[], long: AudioBuffer[] }} samples
 * @param {number} trailingSilenceSec
 * @param {() => number} random
 * @returns {{ segments: { buffer: AudioBuffer | null, durationMs: number }[], totalDurationMs: number }}
 */
export function buildSegmentPlan(morseCode, samples, trailingSilenceSec, random) {
  const segments = [];
  let totalDurationMs = 0;

  const addSilence = (ms) => {
    segments.push({ buffer: null, durationMs: ms });
    totalDurationMs += ms;
  };

  const addBuffer = (buffer) => {
    const durationMs = (buffer.duration * 1000);
    segments.push({ buffer, durationMs });
    totalDurationMs += durationMs;
  };

  for (const symbol of morseCode) {
    if (symbol === '.') {
      addBuffer(pickRandom(samples.short, random));
    } else if (symbol === '-') {
      addBuffer(pickRandom(samples.long, random));
    } else if (symbol === ' ') {
      addSilence(GAP_BETWEEN_WORDS_MS);
    }
    addSilence(GAP_BETWEEN_SYMBOLS_MS);
  }

  const trailingMs = trailingSilenceSec * 1000;
  addSilence(trailingMs);

  return { segments, totalDurationMs };
}

/**
 * @param {string[]} urls
 * @param {AudioContext} ctx
 */
export async function loadBuffers(urls, ctx) {
  const buffers = await Promise.all(
    urls.map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to load ${url}`);
      const arrayBuffer = await response.arrayBuffer();
      return ctx.decodeAudioData(arrayBuffer);
    }),
  );
  return buffers;
}

/**
 * @param {{ short: string[], long: string[] }} manifestEntry
 * @param {AudioContext} ctx
 * @param {Map<string, { short: AudioBuffer[], long: AudioBuffer[] }>} cache
 * @param {string} speciesId
 */
export async function loadSpeciesSamples(manifestEntry, ctx, cache, speciesId) {
  if (cache.has(speciesId)) return cache.get(speciesId);

  const [short, long] = await Promise.all([
    loadBuffers(manifestEntry.short, ctx),
    loadBuffers(manifestEntry.long, ctx),
  ]);

  const samples = { short, long };
  cache.set(speciesId, samples);
  return samples;
}

/**
 * @param {{ segments: { buffer: AudioBuffer | null, durationMs: number }[] }} plan
 * @param {number} sampleRate
 * @returns {AudioBuffer}
 */
export function renderPlanToBuffer(plan, sampleRate = 48000) {
  const { segments, totalDurationMs } = plan;
  const length = Math.ceil((totalDurationMs / 1000) * sampleRate);
  const offline = new OfflineAudioContext(2, length, sampleRate);
  let time = 0;

  for (const segment of segments) {
    const durationSec = segment.durationMs / 1000;
    if (segment.buffer) {
      const source = offline.createBufferSource();
      source.buffer = segment.buffer;
      source.connect(offline.destination);
      source.start(time);
      time += segment.buffer.duration;
    } else {
      time += durationSec;
    }
  }

  return offline.startRendering();
}

/**
 * @param {AudioBuffer} buffer
 * @returns {Blob}
 */
export function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const samples = interleaveChannels(buffer);
  const dataLength = samples.length * (bitDepth / 8);
  const bufferLength = 44 + dataLength;
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  view.setUint16(32, numChannels * (bitDepth / 8), true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataLength, true);

  floatTo16BitPCM(view, 44, samples);

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function interleaveChannels(buffer) {
  const numChannels = buffer.numberOfChannels;
  if (numChannels === 1) return buffer.getChannelData(0);

  const length = buffer.length;
  const result = new Float32Array(length * numChannels);
  for (let ch = 0; ch < numChannels; ch++) {
    const channel = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      result[i * numChannels + ch] = channel[i];
    }
  }
  return result;
}

function floatTo16BitPCM(view, offset, input) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
}

function writeString(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/** Playback controller for live preview. */
export class MorsePlayer {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {AudioBufferSourceNode[]} */
    this.sources = [];
    this.stopTimeout = null;
  }

  /**
   * @param {{ segments: { buffer: AudioBuffer | null, durationMs: number }[] }} plan
   */
  async play(plan) {
    this.stop();
    this.ctx = new AudioContext();
    await this.ctx.resume();

    let time = this.ctx.currentTime;
    for (const segment of plan.segments) {
      if (segment.buffer) {
        const source = this.ctx.createBufferSource();
        source.buffer = segment.buffer;
        source.connect(this.ctx.destination);
        source.start(time);
        this.sources.push(source);
        time += segment.buffer.duration;
      } else {
        time += segment.durationMs / 1000;
      }
    }

    const totalSec = plan.totalDurationMs / 1000;
    return new Promise((resolve) => {
      this.stopTimeout = setTimeout(() => {
        this.stop();
        resolve();
      }, totalSec * 1000 + 100);
    });
  }

  stop() {
    if (this.stopTimeout) {
      clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
    }
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    }
    this.sources = [];
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

/**
 * Rough duration estimate before loading audio (uses average short/long if unknown).
 * @param {string} morseCode
 * @param {number} trailingSilenceSec
 * @param {number} avgShortMs
 * @param {number} avgLongMs
 */
export function estimateDurationMs(
  morseCode,
  trailingSilenceSec,
  avgShortMs = 200,
  avgLongMs = 600,
) {
  let ms = trailingSilenceSec * 1000;
  for (const symbol of morseCode) {
    if (symbol === '.') ms += avgShortMs;
    else if (symbol === '-') ms += avgLongMs;
    else if (symbol === ' ') ms += GAP_BETWEEN_WORDS_MS;
    ms += GAP_BETWEEN_SYMBOLS_MS;
  }
  return ms;
}

export { GAP_BETWEEN_SYMBOLS_MS, GAP_BETWEEN_WORDS_MS };
