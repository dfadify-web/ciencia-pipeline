#!/usr/bin/env node
// node make.mjs <carpeta> [--stills t1,t2] [--no-render]
// La carpeta tiene guion.json e img/<nombre>.jpg. Genera voz, montaje, audio, vídeo y control de calidad.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mix } from './lib/mix.mjs';
import { evento } from './pipeline/seg.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TURBO = path.join(os.homedir(), '.claude', 'skills', 'turbo-render');
const PYTHON = process.env.TTS_PYTHON || [path.join(os.homedir(), 'AppData/Local/Programs/Python/Python312-arm64/python.exe')].find(fs.existsSync) || 'python';
const argv = process.argv.slice(2);
const opt = {};
let dir;
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  else dir = path.resolve(argv[i]);
}
if (!dir) { console.error('uso: node make.mjs <carpeta> [--stills 1,2] [--no-render]'); process.exit(1); }

// seguimiento en vivo: solo si el vídeo se hace con el pipeline (existe seguimiento/)
const SEG = fs.existsSync(path.join(dir, 'seguimiento'));
const seg = (etapa, estado, msg, extra) => { if (SEG) try { evento(dir, etapa, estado, msg, extra); } catch {} };
const guion = JSON.parse(fs.readFileSync(path.join(dir, 'guion.json'), 'utf8'));
const voz = guion.voz || 'es-ES-AlvaroNeural', ritmo = guion.ritmo || '+4%';
fs.mkdirSync(path.join(dir, 'voz'), { recursive: true });

// 1) voz (con caché por texto)
const plain = (t) => (t || '').replace(/\*/g, '');
const takes = guion.escenas.map((s) => {
  const texto = plain(s.texto);
  const id = crypto.createHash('sha1').update(`${voz}|${ritmo}|${texto}`).digest('hex').slice(0, 12);
  return { texto, mp3: path.join(dir, 'voz', `${id}.mp3`), json: path.join(dir, 'voz', `${id}.json`) };
});
const missing = takes.filter((t) => t.texto && !(fs.existsSync(t.mp3) && fs.existsSync(t.json)));
seg('voz', 'inicio', missing.length ? `Generando ${missing.length} tomas de voz` : 'Voz en caché');
if (missing.length) {
  const job = path.join(dir, 'voz', 'trabajo.json');
  fs.writeFileSync(job, JSON.stringify({ voz, ritmo, items: missing }));
  execFileSync(PYTHON, ['-I', path.join(HERE, 'tts.py'), job], { stdio: 'inherit' });
}

// 2) línea de tiempo y subtítulos
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9ñ]/g, '');
const seconds = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
let at = 0;
const voices = [], sfx = [], escenas = [];
guion.escenas.forEach((s, i) => {
  const take = takes[i];
  let words = [], spoken = 0;
  if (s.texto) {
    words = JSON.parse(fs.readFileSync(take.json, 'utf8'));
    spoken = Math.min(seconds(take.mp3), words.at(-1).t + words.at(-1).d + 0.15);
  }
  const lead = i === 0 ? 0.1 : 0.12;
  const len = Math.max(lead + spoken + (s.pausa ?? 0.2), s.minimo ?? 0);
  const t0 = at, t1 = at + len;
  if (s.texto) voices.push({ file: take.mp3, t: t0 + lead });
  // cada palabra del texto (con su puntuación) toma el tiempo de las palabras habladas que cubre
  let j = 0;
  const timed = (s.texto || '').split(/\s+/).filter(Boolean).map((token) => {
    const key = token.includes('*'), w = plain(token);
    const start = words[Math.min(j, words.length - 1)]?.t ?? 0;
    let got = '';
    while (j < words.length && got.length < norm(w).length) got += norm(words[j++].w);
    return { w, key, t: +(t0 + lead + start).toFixed(3) };
  });
  // páginas: una frase o media, como mucho dos líneas
  const paginas = [];
  let cur = [];
  for (const w of timed) {
    cur.push(w);
    const len = cur.map((x) => x.w).join(' ').length;
    if (/[.?!…:]$/.test(w.w) || len > 34 || (/[,;]$/.test(w.w) && len > 18)) { paginas.push(cur); cur = []; }
  }
  if (cur.length) paginas.push(cur);
  escenas.push({ ...s, t0: +t0.toFixed(3), t1: +t1.toFixed(3), palabras: timed, paginas });
  if (i > 0) sfx.push({ type: s.anim === 'blanco' ? 'chime' : 'whoosh', t: t0 });
  for (const w of timed) if (w.key) sfx.push({ type: 'pop', t: w.t });
  at = t1;
});
const duration = Math.ceil((at + 0.6) * 30) / 30;
escenas.at(-1).t1 = duration;
for (let k = escenas.findIndex((s) => s.anim === 'prueba'); k >= 0 && escenas[k]?.anim === 'prueba'; k++) {
  for (let t = Math.ceil(escenas[k].t0); t < escenas[k].t1; t++) sfx.push({ type: 'tick', t });
}

const timeline = { duration, titulo: guion.titulo, marca: guion.marca, estilo: guion.estilo, fondo: guion.fondo, subtitulo: guion.subtitulo, grade: guion.grade, escenas };
fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(timeline));
mix(path.join(dir, 'audio.wav'), { duration, voices, sfx });
seg('voz', 'ok', `Audio montado: ${duration.toFixed(1)} s, ${voices.length} tomas, ${sfx.length} efectos`, { datos: { duracion: duration, tomas: voices.length, efectos: sfx.length } });

for (const f of ['scene.mjs', 'kit.mjs', 'piel.mjs', 'ojo.mjs', 'resulta.mjs', 'bic.mjs', 'bic_acc.mjs', 'bic3d.mjs', 'tres.mjs', 'pixel.mjs', 'pixel8.mjs', 'anatomia.mjs', 'kit3d.mjs', 'cerradura.mjs', 'cerradura_geo.mjs']) fs.copyFileSync(path.join(HERE, 'lib', f), path.join(dir, f));
// Three.js local (sin internet): build + addons que usa tres.mjs
{
  const T3 = [path.join(process.cwd(), 'node_modules', 'three'), path.join(os.homedir(), 'Desktop', 'TheProducer', 'studio', 'node_modules', 'three')].find(fs.existsSync);
  if (!T3) throw new Error('falta three: npm i three en TheProducer/studio');
  fs.mkdirSync(path.join(dir, 'addons', 'environments'), { recursive: true }); fs.mkdirSync(path.join(dir, 'addons', 'geometries'), { recursive: true });
  fs.copyFileSync(path.join(T3, 'build', 'three.module.js'), path.join(dir, 'three.module.js'));
  fs.mkdirSync(path.join(dir, 'addons', 'loaders'), { recursive: true }); fs.mkdirSync(path.join(dir, 'addons', 'utils'), { recursive: true });
  for (const f of ['environments/RoomEnvironment.js', 'geometries/RoundedBoxGeometry.js', 'loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js']) fs.copyFileSync(path.join(T3, 'examples', 'jsm', f), path.join(dir, 'addons', f));
  // modelos low poly de Sculta (studio/modelos/*.glb)
  const MOD = path.join(path.dirname(path.dirname(T3)), 'modelos');
  globalThis.__glbs = fs.existsSync(MOD) ? fs.readdirSync(MOD).filter((f) => f.endsWith('.glb')) : [];
  for (const f of globalThis.__glbs) fs.copyFileSync(path.join(MOD, f), path.join(dir, f));
}
fs.copyFileSync(path.join(TURBO, 'runtime', 'reel-runtime.js'), path.join(dir, 'reel-runtime.js'));
fs.writeFileSync(path.join(dir, 'reel.js'), `let paint;
window.REEL = {
  width: 1080, height: 1920, fps: 30, duration: ${duration},
  blur: false,
  init: async () => {
    const [m, tl, t3] = await Promise.all([import('./scene.mjs'), fetch('timeline.json').then((r) => r.json()), import('./tres.mjs')]);
    await t3.preload(${JSON.stringify(globalThis.__glbs || [])});
    await Promise.all([600, 700, 800].map((w) => document.fonts.load(w + ' 60px Figtree')));
    paint = m.createRenderer(tl);
  },
  draw: (ctx, t) => paint(ctx, t),
};
`);
fs.writeFileSync(path.join(dir, 'reel.html'), `<!doctype html>
<meta charset="utf-8"><title>ciencia</title>
<script type="importmap">{"imports":{"three":"./three.module.js","three/addons/":"./addons/"}}</script>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@600;700;800&display=block" rel="stylesheet">
<style>html,body{margin:0;background:#000;height:100%;overflow:hidden}canvas{display:block;margin:auto;max-width:100vw;max-height:100vh}</style>
<canvas id="c"></canvas>
<script src="reel.js"></script>
<script src="reel-runtime.js"></script>
`);

// 3) render (turbo-render)
const out = path.join(dir, 'video.mp4');
if (!opt['no-render']) {
  const args = [path.join(TURBO, 'render.mjs'), path.join(dir, 'reel.html')];
  if (opt.stills) args.push('--stills', String(opt.stills));
  else args.push('--audio', path.join(dir, 'audio.wav'), '--out', out, '--mbps', '5', '--blur', '1');
  const etapa = opt.stills ? 'previa' : 'render';
  seg(etapa, 'inicio', opt.stills ? `Fotogramas en ${opt.stills} s` : `Render 1080x1920 · ${Math.round(duration * 30)} fotogramas`);
  // render con progreso en vivo (turbo-render escribe "N/M frames  X fps")
  await new Promise((ok, ko) => {
    const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] }); let last = 0;
    p.stdout.on('data', (b) => {
      const txt = b.toString(); process.stdout.write(txt);
      const m = [...txt.matchAll(/(\d+)\/(\d+) frames\s+([\d.]+) fps/g)].at(-1);
      if (m && Date.now() - last > 1500) { last = Date.now(); seg(etapa, 'progreso', `${m[1]}/${m[2]} fotogramas`, { datos: { frame: +m[1], total: +m[2], fps: +m[3] } }); }
    });
    p.on('exit', (c) => (c ? ko(new Error('turbo-render salió con ' + c)) : ok()));
  }).catch((e) => { seg(etapa, 'error', e.message); throw e; });
  if (opt.stills) seg('previa', 'ok', `Hoja de fotogramas (${String(opt.stills).split(',').length})`, { img: path.join(dir, 'stills', 'sheet.png') });
  else seg('render', 'ok', `video.mp4 ${(fs.statSync(out).size / 1048576).toFixed(1)} MB`, { archivo: out });
}

// 4) control de calidad
const words = guion.escenas.map((s) => s.texto || '').join(' ').split(/\s+/).filter(Boolean).length;
const firstSentence = escenas[0].palabras;
const endOfHook = firstSentence.find((w) => /[.?!…]$/.test(w.w));
const hookEnd = endOfHook ? (firstSentence[firstSentence.indexOf(endOfHook) + 1]?.t ?? escenas[0].t1) : escenas[0].t1;
const check = [
  { nombre: 'Dura más de 60 s (pagos de TikTok)', ok: duration > 60, valor: `${duration.toFixed(1)} s` },
  { nombre: 'Primera frase en 6 s o menos', ok: hookEnd <= 6, valor: `${hookEnd.toFixed(1)} s` },
  { nombre: 'Todas las escenas animadas', ok: guion.escenas.every((s) => s.anim), valor: `${guion.escenas.length} escenas` },
  { nombre: 'Llamada a compartir al final', ok: /env[ií]a|comp[aá]rte|s[ií]gue/i.test(guion.escenas.slice(-2).map((s) => s.texto).join(' ')), valor: '' },
  { nombre: 'Fuentes citadas', ok: (guion.fuentes?.length ?? 0) > 0, valor: `${guion.fuentes?.length ?? 0}` },
  { nombre: 'Ritmo de voz', ok: words / duration < 2.8, valor: `${Math.round((words / duration) * 60)} palabras/min` },
];
fs.writeFileSync(path.join(dir, 'check.json'), JSON.stringify(check, null, 2));
for (const c of check) console.log(`${c.ok ? 'OK ' : 'OJO'} ${c.nombre} ${c.valor}`);
seg('qa', check.every((c) => c.ok) ? 'nota' : 'aviso', 'Checklist básica: ' + (check.filter((c) => !c.ok).map((c) => c.nombre).join(', ') || 'todo OK'), { datos: check });
if (!opt['no-render'] && !opt.stills) console.log(`${out}  ${(fs.statSync(out).size / 1048576).toFixed(1)} MB`);
