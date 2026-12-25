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
  const gain = peak > 0 ? 0.62 / peak : 1;
  for (let i = 0; i < out.length; i += 1) {
    out[i] *= gain;
  }
  return out;
}

function ping(freqs, durationSec) {
  const parts = freqs.map((freq, index) => {
    const length = Math.ceil(durationSec * SAMPLE_RATE);
    const samples = new Float32Array(length);
    const decay = 5.8 + index * 0.5;
    for (let i = 0; i < length; i += 1) {
      const t = i / SAMPLE_RATE;
      const attack = Math.min(1, t / 0.003);
      const env = attack * Math.exp(-decay * t / durationSec);
      const pitch = freq * (1 + 0.008 * Math.exp(-t * 45));
      samples[i] =
        (Math.sin(2 * Math.PI * pitch * t) * 0.68 +
          Math.sin(2 * Math.PI * pitch * 2.01 * t) * 0.22 +
          Math.sin(2 * Math.PI * pitch * 3.97 * t) * 0.1) *
        env *
        (0.8 - index * 0.08);
    }
    return samples;
  });
  return mix(parts);
}

function addSamples(target, source, startSec, gain = 1) {
  const start = Math.round(startSec * SAMPLE_RATE);
  for (let i = 0; i < source.length && start + i < target.length; i += 1) {
    target[start + i] += source[i] * gain;
  }
}

function sequence(notes, noteDuration, spacing = noteDuration * 0.66) {
  const length = Math.ceil(((notes.length - 1) * spacing + noteDuration) * SAMPLE_RATE);
  const samples = new Float32Array(length);
  notes.forEach((note, index) => {
    addSamples(samples, ping([note], noteDuration), index * spacing, 0.72);
  });
  return mix([samples]);
}

function musicLoop(durationSec = 16) {
  const halfLength = Math.ceil((durationSec / 2) * SAMPLE_RATE);
  const half = new Float32Array(halfLength);
  const bars = [
    { bass: 146.83, notes: [293.66, 349.23, 440, 523.25] },
    { bass: 116.54, notes: [233.08, 293.66, 349.23, 440] },
    { bass: 174.61, notes: [261.63, 349.23, 392, 523.25] },
    { bass: 130.81, notes: [261.63, 329.63, 392, 587.33] },
  ];
  const barDuration = 2;
  const beatDuration = 0.5;

  for (let barIndex = 0; barIndex < bars.length; barIndex += 1) {
    const bar = bars[barIndex];
    const start = barIndex * barDuration;
    if (!bar) continue;
    addSamples(half, ping([bar.bass], 0.9), start, 0.2);
    for (let beat = 0; beat < 4; beat += 1) {
      const note = bar.notes[(beat + (barIndex % 2)) % bar.notes.length];
      if (note) {
        addSamples(half, ping([note, note * 2], 0.42), start + beat * beatDuration, 0.24);
      }
    }
  }

  let peak = 0;
  for (let i = 0; i < half.length; i += 1) peak = Math.max(peak, Math.abs(half[i]));
  const gain = peak > 0.22 ? 0.22 / peak : 1;
  const samples = new Float32Array(halfLength * 2);
  for (let i = 0; i < halfLength; i += 1) {
    samples[i] = half[i] * gain;
    samples[i + halfLength] = half[i] * gain;
  }
  return samples;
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

const cues = {
  'orb-select.wav': ping([523.25, 783.99], 0.12),
  'connection.wav': ping([587.33], 0.09),
  'connection-2.wav': ping([659.25], 0.09),
  'connection-3.wav': ping([783.99], 0.09),
  'connection-4.wav': ping([987.77], 0.09),
  'move-success.wav': sequence([523.25, 659.25, 783.99, 1046.5], 0.16, 0.075),
  'combo.wav': sequence([587.33, 783.99, 987.77, 1174.66, 1567.98], 0.19, 0.075),
  'level-complete.wav': sequence([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.28, 0.18),
  'failure.wav': sequence([293.66, 246.94, 196, 146.83], 0.2, 0.12),
  'tap.wav': ping([740, 1110], 0.12),
  'match.wav': sequence([523.25, 659.25, 783.99, 1046.5], 0.16, 0.075),
  'booster.wav': sequence([440, 587.33, 783.99, 987.77, 1174.66], 0.18, 0.075),
  'reward.wav': sequence([587.33, 783.99, 987.77, 1174.66], 0.2, 0.1),
  'fail.wav': sequence([293.66, 246.94, 196, 146.83], 0.2, 0.12),
  'bgm-loop.wav': musicLoop(16),
};

await mkdir(outDir, { recursive: true });
for (const [name, samples] of Object.entries(cues)) {
  await writeWav(join(outDir, name), samples);
  console.log(`Wrote ${name}`);
}
