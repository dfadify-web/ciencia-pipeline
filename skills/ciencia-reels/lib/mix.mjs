// Mezcla: voz + colchón musical que se agacha cuando habla + efectos. Salida WAV 48 kHz estéreo.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const SR = 48000;
const CHORDS = [[57, 60, 64, 71], [53, 57, 60, 64], [48, 55, 62, 64], [55, 59, 62, 69]];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const decode = (file) => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
};

export function mix(out, { duration, voices, sfx }) {
  const N = Math.ceil(duration * SR);
  const L = new Float32Array(N), R = new Float32Array(N), voice = new Float32Array(N);
  for (const v of voices) {
    const data = decode(v.file), s0 = Math.round(v.t * SR);
    for (let i = 0; i < data.length && s0 + i < N; i++) voice[s0 + i] += data[i];
  }

  const tone = (t, f, amp, attack, decay, pan = 0) => {
    const s0 = Math.max(0, Math.round(t * SR)), len = Math.min(N - s0, Math.round((attack + decay * 5) * SR));
    for (let i = 0; i < len; i++) {
      const u = i / SR, env = u < attack ? 0.5 - 0.5 * Math.cos((Math.PI * u) / attack) : Math.exp(-(u - attack) / decay);
      const v = amp * env * Math.sin(2 * Math.PI * f * u) * Math.min(1, (len - i) / 480);
      L[s0 + i] += v * (1 - pan * 0.5); R[s0 + i] += v * (1 + pan * 0.5);
    }
  };
  let seed = 9;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const whoosh = (t, amp) => {
    const s0 = Math.max(0, Math.round((t - 0.25) * SR)), len = Math.min(N - s0, Math.round(0.5 * SR));
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len, k = 0.02 + 0.2 * Math.sin(Math.PI * u);
      lp += k * (rand() * 2 - 1 - lp);
      const v = amp * lp * Math.sin(Math.PI * u) ** 2;
      L[s0 + i] += v * (1 - u); R[s0 + i] += v * u;
    }
  };

  // colchón
  const BAR = 4.4;
  for (let b = 0; b * BAR < duration; b++) {
    CHORDS[b % 4].forEach((m, i) => {
      tone(b * BAR, hz(m), 0.016, 1.4, 1.3, (i - 1.5) * 0.4);
      tone(b * BAR, hz(m) * 1.004, 0.011, 1.6, 1.3, (1.5 - i) * 0.4);
    });
    tone(b * BAR, hz(CHORDS[b % 4][0] - 24), 0.05, 0.2, 1.4);
    for (let q = 0; q < 4; q++) tone(b * BAR + q * 1.1 + 0.55, hz(CHORDS[b % 4][(q * 2) % 4] + 12), 0.012, 0.01, 0.25, q % 2 ? 0.6 : -0.6);
  }
  for (const e of sfx) {
    if (e.type === 'whoosh') whoosh(e.t, 0.22);
    else if (e.type === 'pop') { tone(e.t, 520, 0.09, 0.004, 0.05); tone(e.t + 0.03, 780, 0.07, 0.004, 0.07); }
    else if (e.type === 'tick') tone(e.t, 1500, 0.035, 0.002, 0.02);
    else if (e.type === 'chime') [72, 76, 79, 84].forEach((m, i) => tone(e.t + i * 0.07, hz(m), 0.08, 0.01, 0.6, (i - 1.5) * 0.4));
  }

  // la música baja mientras hay voz
  let env = 0;
  const up = 1 - Math.exp(-1 / (0.02 * SR)), down = 1 - Math.exp(-1 / (0.35 * SR));
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    const a = Math.abs(voice[i]);
    env += (a - env) * (a > env ? up : down);
    const duck = 1 - 0.55 * Math.min(1, env * 9);
    const fade = Math.min(1, i / 2400, (N - i) / 14400);
    const clip = (v) => Math.max(-32767, Math.min(32767, Math.round(v * fade * 32767)));
    buf.writeInt16LE(clip(voice[i] * 0.95 + L[i] * duck), 44 + i * 4);
    buf.writeInt16LE(clip(voice[i] * 0.95 + R[i] * duck), 46 + i * 4);
  }
  const raw = out.replace(/\.wav$/, '.raw.wav');
  fs.writeFileSync(raw, buf);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', String(SR), out]);
  fs.rmSync(raw);
}
