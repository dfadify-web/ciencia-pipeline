#!/usr/bin/env node
// Seguimiento en vivo del pipeline de vídeos de ciencia.
// Cada paso deja un evento en ciencia/<slug>/seguimiento/eventos.jsonl; la web (server.mjs, puerto 5340) los muestra al momento.
//
// CLI:
//   node seg.mjs start <slug>                         crea la carpeta, arranca la web y la abre en el navegador
//   node seg.mjs <slug> <etapa> <estado> "<mensaje>" [--img f.png] [--glb f.glb] [--datos '{"k":1}'] [--archivo f.json]
//     estado: inicio | progreso | ok | aviso | error | nota
//   node seg.mjs <slug> puntuacion ok "8.4/10" --datos '{"nota":8.4,"iteracion":1,"mejoras":["..."]}'
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const RAIZ = process.env.CIENCIA_RAIZ || path.join(os.homedir(), 'Desktop', 'TheProducer', 'studio', 'ciencia');
export const PUERTO = 5340;
const HERE = path.dirname(fileURLToPath(import.meta.url));

// etapas del pipeline, en orden (la web las dibuja como un diagrama)
export const ETAPAS = [
  ['inicio', 'Inicio'], ['temas', 'Buscar temas'], ['eleccion', 'Elegir tema'], ['retencion', 'Hooks y retención'],
  ['guion', 'Guion'], ['plan', 'Plan de planos'], ['modelos', 'Modelos 3D'], ['animacion', 'Animaciones'],
  ['voz', 'Voz y audio'], ['previa', 'Fotogramas previos'], ['render', 'Render + pixel + grading'],
  ['grading', 'Grading final y audio'], ['qa', 'Revisión de animaciones'], ['revision3d', 'Agente revisor 3D'],
  ['puntuacion', 'Puntuación'], ['mejora', 'Mejoras'], ['entrega', 'Entrega'],
];

export function carpeta(slug) { return path.isAbsolute(slug) ? slug : path.join(RAIZ, slug); }

// registra un evento; copia imágenes/modelos a seguimiento/ para que queden versiones (aunque luego se sobrescriban)
export function evento(slug, etapa, estado, msg = '', extra = {}) {
  const dir = carpeta(slug), sdir = path.join(dir, 'seguimiento');
  fs.mkdirSync(path.join(sdir, 'f'), { recursive: true });
  const ev = { t: Date.now(), etapa, estado, msg };
  for (const k of ['img', 'glb', 'archivo']) {
    const f = extra[k]; if (!f) continue;
    const src = path.resolve(f); if (!fs.existsSync(src)) continue;
    // archivos grandes (vídeo, audio) dentro de la carpeta: solo se apunta su ruta
    if (fs.statSync(src).size > 4e6 && src.startsWith(dir + path.sep)) { ev[k] = path.relative(dir, src).replace(/\\/g, '/'); continue; }
    const name = `${Date.now().toString(36)}_${path.basename(src)}`;
    fs.copyFileSync(src, path.join(sdir, 'f', name)); ev[k] = 'seguimiento/f/' + name;
  }
  if (extra.datos !== undefined) ev.datos = extra.datos;
  fs.appendFileSync(path.join(sdir, 'eventos.jsonl'), JSON.stringify(ev) + '\n');
  return ev;
}

const vivo = () => new Promise((ok) => {
  const r = http.get({ host: '127.0.0.1', port: PUERTO, path: '/api/ping', timeout: 800 }, (res) => { res.resume(); ok(res.statusCode === 200); });
  r.on('error', () => ok(false)); r.on('timeout', () => { r.destroy(); ok(false); });
});

export async function arrancarWeb(slug, abrir = true) {
  if (!(await vivo())) {
    const log = fs.openSync(path.join(os.tmpdir(), 'ciencia-seguimiento.log'), 'a');
    spawn(process.execPath, [path.join(HERE, 'server.mjs')], { detached: true, stdio: ['ignore', log, log], windowsHide: true }).unref();
    for (let i = 0; i < 30 && !(await vivo()); i++) await new Promise((r) => setTimeout(r, 200));
  }
  const url = `http://localhost:${PUERTO}/?v=${encodeURIComponent(path.basename(carpeta(slug)))}`;
  if (abrir) spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  return url;
}

// ---------- CLI ----------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = {}, pos = [];
  for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else pos.push(a[i]); }
  if (pos[0] === 'start' || pos[0] === 'web') {
    const slug = pos[1]; if (!slug) { console.error('uso: node seg.mjs start <slug>'); process.exit(1); }
    fs.mkdirSync(carpeta(slug), { recursive: true });
    if (pos[0] === 'start') evento(slug, 'inicio', 'ok', 'Pipeline iniciado');
    console.log(await arrancarWeb(slug, opt.abrir !== 'no'));
  } else {
    const [slug, etapa, estado = 'nota', msg = ''] = pos;
    if (!slug || !etapa) { console.error('uso: node seg.mjs <slug> <etapa> <estado> "<mensaje>" [--img f] [--glb f] [--datos json] [--archivo f]'); process.exit(1); }
    let datos; if (opt.datos) { try { datos = JSON.parse(opt.datos); } catch { datos = opt.datos; } }
    evento(slug, etapa, estado, msg, { img: opt.img, glb: opt.glb, archivo: opt.archivo, datos });
  }
}
