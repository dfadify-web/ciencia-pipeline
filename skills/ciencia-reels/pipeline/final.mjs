#!/usr/bin/env node
// Grading final y entrega.
//   node final.mjs <slug|carpeta> [--grade suave|calido|frio|cine|ninguno] [--entregar]
// 1) grading del vídeo montado (curvas + saturación + viraje; nunca desenfoca el pixel art)
// 2) audio normalizado a -14 LUFS (Instagram/TikTok/YouTube) con techo de -1 dBTP, en dos pasadas
// 3) antes/después en PNG para la web
// Con --entregar: portada.jpg, subtitulos.srt, post.txt y evento de entrega.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { carpeta, evento } from './seg.mjs';

const a = process.argv.slice(2), opt = {}; let slug;
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; else slug = a[i]; }
if (!slug) { console.error('uso: node final.mjs <slug> [--grade suave] [--entregar]'); process.exit(1); }
const dir = carpeta(slug), src = path.join(dir, 'video.mp4'), dst = path.join(dir, 'video_final.mp4');
const seg = (e, s, m, x) => { try { evento(dir, e, s, m, x); } catch {} };
const guion = JSON.parse(fs.readFileSync(path.join(dir, 'guion.json'), 'utf8'));
const tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });

const GR = {
  // el pixel art ya sale con su grading (pixel8.mjs, antes de cuantizar): aquí solo un toque de curva, sin tocar la saturación
  suave: "curves=master='0/0.015 0.5/0.5 1/0.985'",
  calido: "curves=master='0/0.02 0.25/0.21 0.5/0.5 0.75/0.8 1/0.98':red='0/0 0.5/0.52 1/1':blue='0/0.03 0.5/0.48 1/0.96',eq=saturation=1.08:contrast=1.04",
  frio: "curves=master='0/0.02 0.25/0.22 0.5/0.5 0.75/0.79 1/0.98':blue='0/0.04 0.5/0.52 1/1':red='0/0 0.5/0.49 1/0.98',eq=saturation=1.05:contrast=1.04",
  cine: "curves=master='0/0.02 0.25/0.2 0.5/0.5 0.75/0.81 1/0.97':red='0/0 0.6/0.63 1/1':blue='0/0.05 0.4/0.42 1/0.94',eq=saturation=1.1:contrast=1.05",
  ninguno: 'null',
};
const nombre = opt.grade || guion.gradeFinal || 'suave', vf = GR[nombre] || GR.suave;
seg('grading', 'inicio', `Grading final "${nombre}" + audio a -14 LUFS`);

// 1ª pasada: medir sonoridad
const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', src, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const js = r.stderr.slice(r.stderr.lastIndexOf('{'), r.stderr.lastIndexOf('}') + 1);
let af = 'loudnorm=I=-14:TP=-1:LRA=11', medida = null;
try {
  medida = JSON.parse(js);
  af += `:measured_I=${medida.input_i}:measured_TP=${medida.input_tp}:measured_LRA=${medida.input_lra}:measured_thresh=${medida.input_thresh}:offset=${medida.target_offset}:linear=true`;
} catch {}
// 2ª pasada: grading + audio. El vídeo de origen ya es pixel art: sin escalados ni filtros que suavicen.
ff(['-i', src, '-vf', vf, '-af', af + ',aresample=48000', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-tune', 'animation', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', dst]);

// antes / después en el fotograma de la escena principal (la más larga)
const medio = tl.escenas.length > 2 ? tl.escenas.slice(1, -1) : tl.escenas, prin = medio.reduce((x, s) => (s.t1 - s.t0 > x.t1 - x.t0 ? s : x), medio[0]), tt = ((prin.t0 + prin.t1) / 2).toFixed(2);
fs.mkdirSync(path.join(dir, 'grading'), { recursive: true });
ff(['-ss', tt, '-i', src, '-frames:v', '1', path.join(dir, 'grading', 'antes.png')]);
ff(['-ss', tt, '-i', dst, '-frames:v', '1', path.join(dir, 'grading', 'despues.png')]);
const ev = evento(dir, 'grading', 'progreso', 'antes', { img: path.join(dir, 'grading', 'antes.png') });
const ev2 = evento(dir, 'grading', 'progreso', 'después', { img: path.join(dir, 'grading', 'despues.png') });
const lufs = medida ? `${(+medida.input_i).toFixed(1)} → -14 LUFS` : 'normalizado';
seg('grading', 'ok', `video_final.mp4 · grading ${nombre} · audio ${lufs}`, { datos: { antes: ev.img, despues: ev2.img, grade: nombre, lufs_origen: medida?.input_i } });
console.log('final ->', dst, '·', lufs);

if (opt.entregar) {
  // portada: fotograma del gancho (1,2 s) con el título encima lo pone el propio vídeo
  ff(['-ss', String(Math.min(1.2, tl.duration / 2)), '-i', dst, '-frames:v', '1', '-q:v', '2', path.join(dir, 'portada.jpg')]);
  // subtítulos .srt por páginas
  const tc = (t) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  const pags = tl.escenas.flatMap((s) => s.paginas || []); let n = 0;
  const srt = pags.map((p, i) => { const fin = pags[i + 1]?.[0].t ?? tl.duration; return `${++n}\n${tc(p[0].t)} --> ${tc(Math.min(fin, p.at(-1).t + 1.2))}\n${p.map((x) => x.w).join(' ')}\n`; }).join('\n');
  fs.writeFileSync(path.join(dir, 'subtitulos.srt'), srt);
  // texto del post
  const post = guion.post || `${[].concat(guion.titulo).join(' ')}\n\n${(guion.fuentes || []).length ? 'Fuentes en los comentarios.' : ''}\n\n${(guion.hashtags || ['#ciencia', '#curiosidades', '#sabiasque', '#aprendeentiktok']).join(' ')}`;
  fs.writeFileSync(path.join(dir, 'post.txt'), post + (guion.fuentes?.length ? '\n\nFuentes:\n' + guion.fuentes.map((f) => '- ' + f.url).join('\n') : '') + '\n');
  seg('entrega', 'ok', 'Listo para publicar', { archivo: dst, datos: { archivos: ['video_final.mp4', 'portada.jpg', 'subtitulos.srt', 'post.txt', 'guion.json', 'qa.json'] } });
  console.log('entrega: video_final.mp4, portada.jpg, subtitulos.srt, post.txt');
}
