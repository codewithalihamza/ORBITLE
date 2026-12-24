/**
 * Procedural ORBITLE SFX + BGM generator (original assets for this project).
 * Run: node scripts/generate-audio.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'audio');
const SAMPLE_RATE = 44100;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function envelope(phase, attack, decay, sustain = 0.35, release = 0.2) {
  if (phase < attack) {
    return phase / attack;
  }
  if (phase < attack + decay) {
    const t = (phase - attack) / decay;
    return 1 - t * (1 - sustain);
  }
  if (phase < 1 - release) {
    return sustain;
  }
  const t = (phase - (1 - release)) / release;
  return sustain * (1 - t);
}

function mix(samplesList) {
  const length = Math.max(...samplesList.map((s) => s.length));
  const out = new Float32Array(length);
  for (const samples of samplesList) {
    for (let i = 0; i < samples.length; i += 1) {
      out[i] += samples[i];
    }
  }
  let peak = 0;
  for (let i = 0; i < out.length; i += 1) {
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const gain = peak > 0 ? 0.92 / peak : 1;
  for (let i = 0; i < out.length; i += 1) {
    out[i] *= gain;
  }
  return out;
}

function sineTone(freq, durationSec, opts = {}) {
  const {
    attack = 0.02,
    decay = 0.12,
    sustain = 0.4,
    release = 0.15,
    gain = 0.55,
    detune = 0,
  } = opts;
  const length = Math.ceil(durationSec * SAMPLE_RATE);
  const samples = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const t = i / SAMPLE_RATE;
    const phase = t / durationSec;
    const env = envelope(phase, attack / durationSec, decay / durationSec, sustain, release / durationSec);
    const w = Math.sin(2 * Math.PI * (freq + detune) * t);
    samples[i] = w * env * gain;
  }
  return samples;
}

function ping(freqs, durationSec) {
  const parts = freqs.map((freq, index) =>
    sineTone(freq, durationSec, {
      gain: 0.35 - index * 0.05,
      attack: 0.004,
      decay: 0.08,
      release: 0.12,
    }),
  );
  return mix(parts);
}

function writeWav(filePath, floatSamples) {
  const numSamples = floatSamples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);
  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const sample = clamp(floatSamples[i], -1, 1);
    buffer.writeInt16LE(Math.round(sample * 32767), offset);
    offset += 2;
  }
  return writeFile(filePath, buffer);
}

function bgmLoop(durationSec = 16) {
  const length = Math.ceil(durationSec * SAMPLE_RATE);
  const samples = new Float32Array(length);
  const chords = [
    [261.63, 329.63, 392.0],
    [293.66, 369.99, 440.0],
    [329.63, 415.3, 493.88],
    [261.63, 329.63, 392.0],
  ];
  const bar = 2;
  for (let i = 0; i < length; i += 1) {
    const t = i / SAMPLE_RATE;
    const barIndex = Math.floor(t / bar) % chords.length;
    const chord = chords[barIndex];
    let value = 0;
    for (const freq of chord) {
      value += Math.sin(2 * Math.PI * freq * t) * 0.08;
      value += Math.sin(2 * Math.PI * (freq / 2) * t) * 0.04;
    }
    const pulse = 0.85 + Math.sin(2 * Math.PI * (1 / bar) * t) * 0.15;
    const fadeIn = clamp(t / 0.4, 0, 1);
    const fadeOut = clamp((durationSec - t) / 0.5, 0, 1);
    samples[i] = value * pulse * fadeIn * fadeOut * 0.9;
  }
  return samples;
}

const cues = {
  'orb-select.wav': ping([880, 1320], 0.07),
  'connection.wav': ping([620, 930], 0.05),
  'move-success.wav': ping([523.25, 783.99, 1046.5], 0.22),
  'combo.wav': ping([659.25, 987.77, 1318.51, 1567.98], 0.32),
  'level-complete.wav': mix([
    sineTone(523.25, 0.18, { gain: 0.45 }),
    sineTone(659.25, 0.18, { gain: 0.4, attack: 0.08 }),
    sineTone(783.99, 0.35, { gain: 0.5, attack: 0.14 }),
  ]),
  'failure.wav': mix([
    sineTone(220, 0.28, { gain: 0.5, decay: 0.2, release: 0.22 }),
    sineTone(185, 0.32, { gain: 0.35, attack: 0.02, release: 0.25 }),
  ]),
  'tap.wav': ping([740, 1110], 0.06),
  'match.wav': ping([523.25, 783.99, 1046.5], 0.22),
  'booster.wav': ping([440, 660, 880, 1108], 0.26),
  'reward.wav': ping([587.33, 880, 1174.66], 0.3),
  'fail.wav': mix([
    sineTone(220, 0.28, { gain: 0.5, decay: 0.2, release: 0.22 }),
    sineTone(185, 0.32, { gain: 0.35, attack: 0.02, release: 0.25 }),
  ]),
  'bgm-loop.wav': bgmLoop(16),
};

await mkdir(outDir, { recursive: true });
for (const [name, samples] of Object.entries(cues)) {
  await writeWav(join(outDir, name), samples);
  console.log(`Wrote ${name}`);
}