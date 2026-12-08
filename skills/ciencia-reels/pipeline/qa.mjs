#!/usr/bin/env node
// Revisión automática de animaciones de un vídeo ya renderizado.
//   node qa.mjs <slug|carpeta> [video.mp4]
// Mide el movimiento fotograma a fotograma (diferencia de luminancia a 90x160) y busca:
//   - quieto: más de 0,8 s casi sin movimiento (el estilo pide algo nuevo en cada palabra)
//   - parpadeo: un fotograma que no se parece ni al anterior ni al siguiente, pero esos dos sí entre ellos (glitch)
//   - salto: cambio brusco que no cae en un cambio de escena ni en una palabra (objeto que teletransporta)
//   - tembleque: movimiento que sube y baja fotograma a fotograma (jitter, workers desincronizados)
//   - negro: fotogramas casi negros
//   - subtítulos: páginas demasiado largas; escenas sin palabra clave
// Escribe qa.json + qa_hoja.png (un fotograma por segundo) y deja eventos en el seguimiento.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { carpeta, evento } from './seg.mjs';

const [slug, vid = 'video.mp4'] = process.argv.slice(2);
if (!slug) { console.error('uso: node qa.mjs <slug|carpeta> [video.mp4]'); process.exit(1); }
const dir = carpeta(slug), video = path.resolve(dir, vid);
const seg = (e, m, x) => { try { evento(dir, 'qa', e, m, x); } catch {} };
seg('inicio', 'Analizando movimiento fotograma a fotograma');

const w = 90, h = 160, N = w * h;
const frames = [];
await new Promise((ok, ko) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-i', video, '-vf', `scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-']);
  let buf = Buffer.alloc(0);
  p.stdout.on('data', (b) => { buf = Buffer.concat([buf, b]); while (buf.length >= N) { frames.push(new Uint8Array(buf.subarray(0, N))); buf = buf.subarray(N); } });
  p.on('exit', (c) => (c ? ko(new Error('ffmpeg ' + c)) : ok()));
});
const fps = 30, dur = frames.length / fps;
const dif = (a, b) => { let s = 0; for (let i = 0; i < N; i++) s += Math.abs(a[i] - b[i]); return s / N; };
const mov = frames.map((f, i) => (i ? dif(frames[i - 1], f) : 0));
const brillo = frames.map((f) => f.reduce((a, b) => a + b, 0) / N);

let tl = null; try { tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8')); } catch {}
const cortes = tl ? tl.escenas.map((s) => s.t0) : [];
const palabras = tl ? tl.escenas.flatMap((s) => (s.palabras || []).map((p) => p.t)) : [];
const cerca = (t, l, r) => l.some((x) => Math.abs(x - t) <= r);
const sorted = mov.slice(1).sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)] || 0, p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
const umbralQuieto = Math.max(0.25, med * 0.12);
const problemas = [];

// quieto
for (let i = 1, ini = -1; i <= mov.length; i++) {
  const q = i < mov.length && mov[i] < umbralQuieto;
  if (q && ini < 0) ini = i;
  if (!q && ini >= 0) { const len = (i - ini) / fps; if (len > 0.8) problemas.push({ t: ini / fps, tipo: 'quieto', grave: len > 1.6, detalle: `${len.toFixed(1)} s casi sin movimiento` }); ini = -1; }
}
// parpadeo de un fotograma
for (let i = 1; i < frames.length - 1; i++) {
  const a = mov[i], b = mov[i + 1], ac = dif(frames[i - 1], frames[i + 1]);
  if (a > Math.max(6, p95 * 1.5) && b > Math.max(6, p95 * 1.5) && ac < Math.min(a, b) * 0.35) problemas.push({ t: i / fps, tipo: 'parpadeo', grave: true, detalle: `fotograma ${i} distinto a sus vecinos (${a.toFixed(1)} / ${ac.toFixed(1)})` });
}
// salto brusco fuera de cortes y palabras
for (let i = 2; i < mov.length - Math.max(2, Math.round(fps * 0.2)); i++) { // el final del archivo no cuenta
  const vec = (mov[i - 2] + mov[i - 1] + mov[i + 1] + mov[i + 2]) / 4, t = i / fps;
  if (mov[i] > Math.max(8, vec * 5, p95 * 2) && !cerca(t, cortes, 0.5) && !cerca(t, palabras, 0.1)) problemas.push({ t, tipo: 'salto', grave: false, detalle: `cambio brusco ×${(mov[i] / Math.max(vec, 0.01)).toFixed(1)} sin corte ni palabra` });
}
// tembleque: alternancia alta-baja sostenida durante 0,5 s
for (let i = 3, run = 0; i < mov.length; i++) {
  const zig = (mov[i] - mov[i - 1]) * (mov[i - 1] - mov[i - 2]) < 0 && Math.abs(mov[i] - mov[i - 1]) > Math.max(1.5, med * 0.6);
  run = zig ? run + 1 : 0;
  if (run === 15) problemas.push({ t: (i - 15) / fps, tipo: 'tembleque', grave: true, detalle: 'movimiento que sube y baja cada fotograma (jitter)' });
}
// negro
for (let i = 0, ini = -1; i <= brillo.length; i++) {
  const n = i < brillo.length && brillo[i] < 6;
  if (n && ini < 0) ini = i;
  if (!n && ini >= 0) { if (i - ini > 2) problemas.push({ t: ini / fps, tipo: 'negro', grave: true, detalle: `${((i - ini) / fps).toFixed(2)} s en negro` }); ini = -1; }
}
// subtítulos y guion
if (tl) for (const s of tl.escenas) {
  for (const p of s.paginas || []) { const txt = p.map((x) => x.w).join(' '); if (txt.length > 46) problemas.push({ t: p[0].t, tipo: 'subtitulo', grave: false, detalle: `página larga (${txt.length} caracteres): "${txt.slice(0, 40)}…"` }); }
  if ((s.t1 - s.t0) > 6 && !(s.palabras || []).some((p) => p.key)) problemas.push({ t: s.t0, tipo: 'ritmo', grave: false, detalle: `escena ${s.anim} de ${(s.t1 - s.t0).toFixed(1)} s sin palabra clave` });
}
problemas.sort((a, b) => a.t - b.t);

// gráfica reducida (≤ 900 puntos) y medidas
const red = []; const paso = Math.max(1, Math.ceil(mov.length / 900));
for (let i = 0; i < mov.length; i += paso) red.push(+Math.max(...mov.slice(i, i + paso)).toFixed(2));
const quietos = mov.filter((m) => m < umbralQuieto).length / mov.length;
const medidas = {
  'duración': dur.toFixed(1) + ' s', 'movimiento medio': med.toFixed(2), 'fotogramas casi quietos': (quietos * 100).toFixed(1) + ' %',
  'cambios de escena': cortes.length, 'palabras': palabras.length, 'golpes por segundo': (palabras.length / dur).toFixed(2),
  'problemas graves': problemas.filter((p) => p.grave).length,
};
const qa = { duracion: dur, fps, movimiento: red, escenas: cortes, umbralQuieto: +umbralQuieto.toFixed(2), problemas, medidas };
fs.writeFileSync(path.join(dir, 'qa.json'), JSON.stringify(qa, null, 1));

// hoja de revisión: 1 fotograma por segundo, con el segundo encima (para revisar a ojo y para los agentes)
const hoja = path.join(dir, 'qa_hoja.png'), cols = 10, filas = Math.ceil(dur / cols);
try {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=1,scale=216:384:flags=neighbor,drawtext=text='%{eif\\:t\\:d}s':x=6:y=6:fontsize=22:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=${cols}x${filas}`, '-frames:v', '1', hoja]);
} catch {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=1,scale=216:384:flags=neighbor,tile=${cols}x${filas}`, '-frames:v', '1', hoja]);
}
const graves = problemas.filter((p) => p.grave).length;
seg(graves ? 'aviso' : 'ok', `${problemas.length} avisos (${graves} graves) · ${(quietos * 100).toFixed(0)} % quieto`, { img: hoja, datos: medidas });
console.log(JSON.stringify({ medidas, problemas: problemas.slice(0, 40) }, null, 1));
console.log('hoja ->', hoja);
