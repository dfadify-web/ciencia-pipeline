// Web de seguimiento en vivo (http://localhost:5340). Lee ciencia/*/seguimiento/eventos.jsonl y lo empuja por SSE.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { RAIZ, PUERTO, ETAPAS } from './seg.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const THREE = path.join(path.dirname(RAIZ), 'node_modules', 'three');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json; charset=utf-8',
  '.jsonl': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary', '.md': 'text/plain; charset=utf-8', '.css': 'text/css', '.sculta': 'text/plain; charset=utf-8' };

const dentro = (base, rel) => { const f = path.resolve(base, rel); return f.startsWith(path.resolve(base) + path.sep) ? f : null; };
function servir(res, f, req) {
  if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  const tipo = TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream', size = fs.statSync(f).size;
  const rango = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (rango) { // vídeo y audio con búsqueda
    const a = rango[1] ? +rango[1] : 0, b = rango[2] ? +rango[2] : size - 1;
    res.writeHead(206, { 'Content-Type': tipo, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
    fs.createReadStream(f, { start: a, end: b }).pipe(res); return;
  }
  res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': size, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' });
  fs.createReadStream(f).pipe(res);
}
const eventos = (slug) => { const f = path.join(RAIZ, slug, 'seguimiento', 'eventos.jsonl'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : []; };

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (p === '/api/ping') { res.end('ok'); return; }
  if (p === '/' || p === '/index.html') return servir(res, path.join(HERE, 'web', 'index.html'), req);
  if (p.startsWith('/web/')) return servir(res, dentro(path.join(HERE, 'web'), p.slice(5)), req);
  if (p.startsWith('/three/')) return servir(res, dentro(THREE, p.slice(7)), req);
  if (p === '/api/etapas') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(ETAPAS)); return; }
  if (p === '/api/videos') {
    const l = fs.existsSync(RAIZ) ? fs.readdirSync(RAIZ).filter((d) => fs.existsSync(path.join(RAIZ, d, 'seguimiento', 'eventos.jsonl')))
      .map((d) => ({ slug: d, t: fs.statSync(path.join(RAIZ, d, 'seguimiento', 'eventos.jsonl')).mtimeMs })).sort((a, b) => b.t - a.t) : [];
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(l)); return;
  }
  if (p === '/api/eventos') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(eventos(u.searchParams.get('v') || ''))); return; }
  if (p === '/sse') { // envía los eventos nuevos según se escriben
    const slug = u.searchParams.get('v') || '', f = path.join(RAIZ, slug, 'seguimiento', 'eventos.jsonl');
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    let pos = +(u.searchParams.get('desde') || 0), resto = '';
    const tick = () => {
      if (!fs.existsSync(f)) return; const size = fs.statSync(f).size; if (size < pos) pos = 0; if (size === pos) return;
      const fd = fs.openSync(f, 'r'), buf = Buffer.alloc(size - pos); fs.readSync(fd, buf, 0, buf.length, pos); fs.closeSync(fd); pos = size;
      const txt = resto + buf.toString('utf8'), lines = txt.split('\n'); resto = lines.pop();
      for (const l of lines) if (l.trim()) res.write(`data: ${l}\n\n`);
      res.write(`event: pos\ndata: ${pos}\n\n`);
    };
    const iv = setInterval(tick, 400), ka = setInterval(() => res.write(': k\n\n'), 15000); tick();
    req.on('close', () => { clearInterval(iv); clearInterval(ka); }); return;
  }
  if (p.startsWith('/f/')) { const [, , slug, ...rest] = p.split('/'); return servir(res, dentro(path.join(RAIZ, slug), rest.join('/')), req); }
  res.writeHead(404); res.end('no');
}).listen(PUERTO, '127.0.0.1', () => console.log('seguimiento en http://localhost:' + PUERTO));
