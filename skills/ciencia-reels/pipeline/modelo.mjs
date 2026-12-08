#!/usr/bin/env node
// Construye un modelo de Sculta, lo revisa y lo deja en el seguimiento en vivo.
//   node modelo.mjs <slug> <archivo.sculta> [--vista quad|front|iso] [--nota "qué se ha mejorado"]
// Salida: studio/modelos/<nombre>.glb (lo copia make.mjs al vídeo) + <nombre>.png (4 vistas) + lint.
// Versiona cada intento en modelos/versiones/ para ver en la web cómo va mejorando.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { carpeta, evento, RAIZ } from './seg.mjs';

const a = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else pos.push(a[i]); }
const [slug, fuente] = pos;
if (!slug || !fuente) { console.error('uso: node modelo.mjs <slug> <archivo.sculta> [--vista quad] [--nota "..."]'); process.exit(1); }
const SCULTA = path.join(os.homedir(), '.claude', 'skills', 'sculta', 'bin', 'sculta.mjs');
const MOD = path.join(path.dirname(RAIZ), 'modelos'), nombre = path.basename(fuente, '.sculta');
const ver = path.join(MOD, 'versiones'); fs.mkdirSync(ver, { recursive: true });
const dir = carpeta(slug), code = fs.readFileSync(fuente, 'utf8');
const sello = new Date().toISOString().replace(/[:.]/g, '-').slice(5, 19);
const glb = path.join(MOD, nombre + '.glb'), png = path.join(MOD, nombre + '.png');

evento(dir, 'modelos', 'inicio', `Modelando ${nombre}${opt.nota ? ' · ' + opt.nota : ''}`);
const run = (args) => spawnSync(process.execPath, [SCULTA, ...args], { input: code, encoding: 'utf8', maxBuffer: 64 << 20 });
const ev = run(['eval', '--strict', '--scene', '--out', glb, '--render', png, '--view', opt.vista || 'quad']);
const salida = (ev.stdout + ev.stderr).trim();
if (ev.status !== 0 || !fs.existsSync(glb)) {
  evento(dir, 'modelos', 'error', `${nombre}: no compila`, { datos: { salida: salida.slice(-1500) } });
  console.error(salida); process.exit(1);
}
// lint de oficio + grafo de contactos (piezas flotando, intersecciones, caras degeneradas…)
const tmp = path.join(os.tmpdir(), nombre + '.sculta'); fs.writeFileSync(tmp, code);
const li = spawnSync(process.execPath, [SCULTA, 'lint', '--json', tmp], { encoding: 'utf8' });
let lint = null; try { lint = JSON.parse(li.stdout); } catch { lint = li.stdout?.slice(0, 2000); }
const problemas = [];
const recoge = (o) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (/warn|issue|problem|error|float/i.test(k) && Array.isArray(v)) for (const x of v) problemas.push(typeof x === 'string' ? x : x.msg || x.message || JSON.stringify(x).slice(0, 140)); else if (typeof v === 'object') recoge(v); } };
recoge(lint);
const caras = (salida.match(/(\d+)\s*(?:faces|tris|f)\b/i) || [])[1];
fs.copyFileSync(glb, path.join(ver, `${nombre}_${sello}.glb`)); fs.copyFileSync(png, path.join(ver, `${nombre}_${sello}.png`));
fs.copyFileSync(fuente, path.join(ver, `${nombre}_${sello}.sculta`));
evento(dir, 'modelos', problemas.length ? 'aviso' : 'ok', `${nombre}${opt.nota ? ' · ' + opt.nota : ''}`, { glb, img: png, datos: { nombre, problemas: problemas.slice(0, 12), caras: caras ? +caras : undefined, resumen: salida.split('\n').slice(-6).join('\n') } });
console.log(salida.split('\n').slice(-8).join('\n'));
console.log(problemas.length ? `lint: ${problemas.length} avisos\n- ` + problemas.slice(0, 12).join('\n- ') : 'lint: sin avisos');
console.log('glb ->', glb, '\npng ->', png);
