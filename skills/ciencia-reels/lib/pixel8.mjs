// Estilo "8bit" (análisis de @8bitengineering, 2026-12-08, fotogramas 1080x1920 medidos):
// - escena a 270x480 (píxel de 4 px en 1080), ampliada sin suavizar
// - contorno oscuro de 1 píxel en siluetas y entre piezas
// - sombreado suave cuantizado con tramado Bayer bien visible (damero entre dos tonos)
// - paleta apagada (marinos/marrones oscuros, grises, crema) + acentos (naranja, amarillo, cian brillante)
// - brillo (bloom) suave en lo emisivo, calculado a baja resolución
// - textos con fuente bitmap propia en rejilla de 2 px, dentro de cajas negras con borde crema
import { W, H, out, clamp } from './kit.mjs';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const PAL8 = [
  // neutros fríos (marino)
  '#07080d', '#0f1220', '#161c30', '#1f2840', '#2c3650', '#3e4864', '#56607c', '#727a94', '#9298ae', '#b8bccb', '#dcdde4',
  // neutros cálidos
  '#0e0a09', '#1a1210', '#2a1c16', '#3a2818', '#4f4845', '#676166', '#9a9490', '#c8c0b0', '#e5deca', '#f6f2e6',
  // latón / marrón
  '#5a3a1e', '#7e5a32', '#a8742e', '#c1813f', '#e0a85a',
  // naranja, amarillo, rojo (apagados)
  '#8a4a22', '#b0602c', '#d0803c', '#e8a850', '#f2c862', '#f6e0a0', '#5a1e1c', '#8e3028', '#c0503c',
  // cian (brillos) y azul (apagados)
  '#0e3a5a', '#1a6a9a', '#2f9ac8', '#7ed0e8', '#c8eef4', '#1e2a62', '#2e428e', '#4460b0', '#7088c8', '#a4b4dc',
  // verde, piel, carne, morado, blanco
  '#1e4a2a', '#2f7a3a', '#4ec060', '#a0e890', '#6a3a28', '#a8644a', '#c88664', '#d8946e', '#e8a882', '#f0c0a0', '#f8dcc4',
  '#a83a4c', '#e07080', '#f8b0b8', '#4a2a6a', '#8a5ac8', '#f0ece0',
].map(hex);
export const C8 = { negro: '#0e0a09', caja: '#120f12', borde: '#e5deca', crema: '#f6f2e6', naranja: '#f07820', amarillo: '#ffc94a', cian: '#2fb6e8', cianClaro: '#7ee8ff', gris: '#9a9490', rojo: '#e8503a' };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
const near = (cache, r, g, b) => {
  const key = (clamp(r, 0, 255) >> 3) << 10 | (clamp(g, 0, 255) >> 3) << 5 | (clamp(b, 0, 255) >> 3);
  let k = cache.get(key);
  if (k === undefined) {
    let best = 1e9;
    for (let j = 0; j < PAL8.length; j++) {
      const p = PAL8[j], rm = (p[0] + r) / 2;
      const e = (2 + rm / 256) * (p[0] - r) ** 2 + 4 * (p[1] - g) ** 2 + (2 + (255 - rm) / 256) * (p[2] - b) ** 2; // "redmean"
      if (e < best) { best = e; k = j; }
    }
    cache.set(key, k);
  }
  return PAL8[k];
};

// ---------- grading (antes de pixelar: así la paleta recoge el color ya corregido) ----------
// contraste en S, saturación, lift/gain, virado de sombras y luces, viñeta. Valores de tinte en -1..1 por canal.
export const GRADES = {
  neutro: { contraste: 1.04, sat: 0.86, lift: 0.02, gain: 0.97, sombras: [-0.01, 0.0, 0.03], luces: [0.02, 0.01, -0.01], vineta: 0.2 },
  calido: { contraste: 1.05, sat: 0.88, lift: 0.02, gain: 0.97, sombras: [-0.015, 0.0, 0.04], luces: [0.035, 0.015, -0.02], vineta: 0.22 },
  frio: { contraste: 1.1, sat: 1.04, lift: 0.0, gain: 1.02, sombras: [-0.03, 0.01, 0.07], luces: [0.0, 0.03, 0.05], vineta: 0.25 },
  cine: { contraste: 1.16, sat: 1.12, lift: 0.0, gain: 1.04, sombras: [-0.04, 0.02, 0.07], luces: [0.07, 0.03, -0.05], vineta: 0.3 },
  laboratorio: { contraste: 1.06, sat: 0.98, lift: 0.015, gain: 1.03, sombras: [-0.01, 0.02, 0.04], luces: [0.02, 0.03, 0.02], vineta: 0.15 },
};
const LUTS = new Map();
function lutGrade(nombre) {
  const q = typeof nombre === 'object' ? nombre : GRADES[nombre] ?? GRADES.neutro, key = JSON.stringify(q);
  if (LUTS.has(key)) return LUTS.get(key);
  // curva por canal (256 entradas) con S de contraste, lift/gain y virado según luminancia de entrada
  const lut = [0, 1, 2].map((c) => new Float32Array(256).map((_, v) => {
    let x = v / 255; x = q.lift + x * (q.gain - q.lift);
    x = 0.5 + Math.tanh((x - 0.5) * 2 * q.contraste) / (2 * Math.tanh(q.contraste));
    const sh = (1 - x) ** 2, hi = x ** 2;
    x += q.sombras[c] * sh + q.luces[c] * hi;
    return clamp(x) * 255;
  }));
  const r = { lut, sat: q.sat, vineta: q.vineta }; LUTS.set(key, r); return r;
}
function aplicarGrade(d, w, h, nombre) {
  const { lut, sat, vineta } = lutGrade(nombre);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    let r = lut[0][d[i]], g = lut[1][d[i + 1]], b = lut[2][d[i + 2]];
    const l = r * 0.3 + g * 0.59 + b * 0.11; r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
    if (vineta) { const dx = x / w - 0.5, dy = y / h - 0.5, v = 1 - vineta * Math.max(0, Math.hypot(dx * 1.1, dy) - 0.32) * 2.2; r *= v; g *= v; b *= v; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
}

let S = null;
export function pixelArt8(g, { px = 4, tramado = 40, contorno = true, bloom = true, umbral = 34, grade = 'neutro' } = {}) {
  const w = Math.round(W / px), h = Math.round(H / px);
  if (!S || S.w !== w) {
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
    const [c, x] = mk(), [bc, bx] = mk();
    S = { c, x, bc, bx, w, h, cache: new Map(), lum: new Float32Array(w * h), edge: new Uint8Array(w * h) };
  }
  const { c, x, bc, bx, cache, lum, edge } = S;
  x.filter = 'none'; x.globalCompositeOperation = 'source-over';
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(g.canvas, 0, 0, w, h);
  let img = x.getImageData(0, 0, w, h), d = img.data;
  // bloom: lo muy brillante se difumina y se suma (halo suave como sus luces cian/naranja)
  if (bloom) {
    const b = bx.createImageData(w, h), bd = b.data; let any = false;
    for (let i = 0; i < d.length; i += 4) {
      const l = Math.max(d[i], d[i + 1], d[i + 2]), sat = (l - Math.min(d[i], d[i + 1], d[i + 2])) / (l || 1);
      // solo luces de color (cian, naranja, fuego): la piel y el blanco no brillan
      if (l > 225 && sat > 0.45) { const k = (l - 225) / 30 * Math.min(1, (sat - 0.45) * 3); bd[i] = d[i] * k; bd[i + 1] = d[i + 1] * k; bd[i + 2] = d[i + 2] * k; bd[i + 3] = 255; any = true; }
    }
    if (any) {
      bx.putImageData(b, 0, 0);
      x.filter = 'blur(3px)'; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.9; x.drawImage(bc, 0, 0);
      x.filter = 'none'; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      img = x.getImageData(0, 0, w, h); d = img.data;
    }
  }
  if (grade) aplicarGrade(d, w, h, grade);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) lum[j] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  // contorno: en cada salto fuerte de luz o color, el píxel más oscuro de los dos se vuelve línea
  edge.fill(0);
  if (contorno) {
    const T2 = (umbral * 2.2) ** 2;
    const test = (a, b2) => {
      const ia = a * 4, ib = b2 * 4, dl = lum[a] - lum[b2];
      const dc = (d[ia] - d[ib]) ** 2 + (d[ia + 1] - d[ib + 1]) ** 2 + (d[ia + 2] - d[ib + 2]) ** 2;
      if (Math.abs(dl) > umbral || dc > T2) { const o = dl < 0 ? a : b2; if (lum[o] < 190) edge[o] = 1; }
    };
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const j = y * w + xx;
      if (xx + 1 < w) test(j, j + 1);
      if (y + 1 < h) test(j, j + w);
    }
  }
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const j = y * w + xx, i = j * 4;
    let p;
    if (edge[j]) p = near(cache, d[i] * 0.22, d[i + 1] * 0.22, d[i + 2] * 0.24);
    else { const b = BAYER[(y & 3) * 4 + (xx & 3)] * tramado; p = near(cache, d[i] + b, d[i + 1] + b, d[i + 2] + b); }
    d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, W, H); g.restore();
}

// ---------- fuente bitmap 5x7 (+2 filas arriba para tildes) ----------
const G = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.', D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####', F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.####', H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '.###.|..#..|..#..|..#..|..#..|..#..|.###.', J: '..###|...#.|...#.|...#.|#..#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.', V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#', X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', 1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####', 3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', 5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '.###.|#....|#....|####.|#...#|#...#|.###.', 7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|....#|.###.',
  '.': '.....|.....|.....|.....|.....|.....|..#..', ',': '.....|.....|.....|.....|.....|..#..|.#...',
  ':': '.....|..#..|.....|.....|.....|..#..|.....', ';': '.....|..#..|.....|.....|.....|..#..|.#...',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..', '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  '¿': '..#..|.....|..#..|.#...|#....|#...#|.###.', '¡': '..#..|.....|..#..|..#..|..#..|..#..|..#..',
  '-': '.....|.....|.....|.###.|.....|.....|.....', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  '/': '....#|....#|...#.|..#..|.#...|#....|#....', '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##',
  '°': '.##..|#..#.|.##..|.....|.....|.....|.....', "'": '..#..|..#..|.....|.....|.....|.....|.....',
  '"': '.#.#.|.#.#.|.....|.....|.....|.....|.....', '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.',
  ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...', '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.####',
  '#': '.#.#.|#####|.#.#.|.#.#.|.#.#.|#####|.#.#.', '=': '.....|.....|#####|.....|#####|.....|.....',
  '×': '.....|#...#|.#.#.|..#..|.#.#.|#...#|.....', '>': '#....|##...|###..|####.|###..|##...|#....',
  '|': '##.##|##.##|##.##|##.##|##.##|.....|.....', '€': '..###|.#...|####.|.#...|####.|.#...|..###',
  ' ': '.....|.....|.....|.....|.....|.....|.....',
};
const ACC = { Á: ['A', '...#.|..#..'], É: ['E', '...#.|..#..'], Í: ['I', '...#.|..#..'], Ó: ['O', '...#.|..#..'], Ú: ['U', '...#.|..#..'], Ü: ['U', '.....|.#.#.'], Ñ: ['N', '.##.#|#.##.'] };
const glyph = (ch) => {
  if (ACC[ch]) { const [b, top] = ACC[ch]; return [...top.split('|'), ...G[b].split('|')]; }
  return ['.....', '.....', ...(G[ch] ?? G['?']).split('|')];
};
// ancho en px de un texto a escala s (px por píxel de fuente)
export const ancho8 = (str, s) => str.length * 6 * s - s;
// dibuja texto en MAYÚSCULAS; y = línea superior de las mayúsculas. Ajustado a la rejilla de 2 px.
export function texto8(g, str, x, y, { s = 6, color = C8.crema, align = 'left', chars = Infinity, sombra = null } = {}) {
  str = String(str).toUpperCase();
  const wd = ancho8(str, s);
  let x0 = align === 'center' ? x - wd / 2 : align === 'right' ? x - wd : x;
  x0 = Math.round(x0 / 2) * 2; const y0 = Math.round(y / 2) * 2 - 2 * s;
  const n = Math.min(str.length, chars);
  const pinta = (dx, dy, col) => {
    g.fillStyle = col;
    for (let k = 0; k < n; k++) {
      const gl = glyph(str[k]);
      for (let r = 0; r < 9; r++) for (let q = 0; q < 5; q++) if (gl[r][q] === '#') g.fillRect(x0 + (k * 6 + q) * s + dx, y0 + r * s + dy, s, s);
    }
  };
  if (sombra) pinta(s / 2 | 0 || 1, s / 2 | 0 || 1, sombra);
  pinta(0, 0, color);
  return wd;
}
// caja negra con borde crema (y filo oscuro por fuera), como todas sus cajas de texto
export function caja8(g, x, y, w, h, { borde = C8.borde, fondo = C8.caja, b = 4 } = {}) {
  x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; w = Math.round(w / 2) * 2; h = Math.round(h / 2) * 2;
  g.fillStyle = C8.negro; g.fillRect(x - b, y - b, w + 2 * b, h + 2 * b);
  g.fillStyle = borde; g.fillRect(x, y, w, h);
  g.fillStyle = fondo; g.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
}

// partir palabras en líneas que quepan
const lineas = (words, s, maxW) => {
  const L = [[]]; let wd = 0;
  for (const w of words) {
    const ww = ancho8(w.w.toUpperCase(), s);
    if (L.at(-1).length && wd + 6 * s + ww > maxW) { L.push([]); wd = 0; }
    wd += (L.at(-1).length ? 6 * s : 0) + ww; L.at(-1).push(w);
  }
  return L;
};

// Subtítulo: caja arriba que se escribe a máquina con la voz; las *claves* en amarillo.
export function subtitulos8(g, page, T, { y = 150, s = 6, maxW = 860 } = {}) {
  if (!page?.length || T < page[0].t - 0.04) return;
  const L = lineas(page, s, maxW), lh = 11 * s;
  const wmax = Math.max(...L.map((l) => ancho8(l.map((w) => w.w).join(' '), s)));
  const bw = wmax + 8 * s, bh = L.length * lh + 3 * s, x0 = W / 2 - bw / 2;
  const k = out(clamp((T - page[0].t + 0.04) / 0.12));
  caja8(g, x0 + (bw / 2) * (1 - k), y, bw * k, bh);
  if (k < 1) return;
  L.forEach((line, row) => {
    const full = line.map((w) => w.w).join(' ');
    let x = W / 2 - ancho8(full.toUpperCase(), s) / 2;
    for (const w of line) {
      const str = w.w.toUpperCase();
      // máquina de escribir: cada palabra se teclea en 0,12 s desde que suena
      const n = Math.floor(clamp((T - w.t + 0.04) / 0.12) * str.length + (T >= w.t - 0.04 ? 1 : 0));
      if (n > 0) texto8(g, str, x, y + 2.5 * s + row * lh + 2 * s, { s, color: w.key ? C8.amarillo : C8.crema, chars: n });
      x += ancho8(str, s) + 6 * s;
    }
  });
}

// Tarjeta de título: líneas en crema, la línea con *clave* en naranja y más grande. lineas: ['¿POR QUÉ LA', '*TAPA*', 'TIENE UN AGUJERO?']
export function titulo8(g, lineasT, k = 1, { y = 230, sub = null } = {}) {
  if (k <= 0) return;
  const rows = lineasT.map((l) => ({ big: /^\*.*\*$/.test(l.trim()), t: l.replace(/\*/g, '').toUpperCase() }));
  rows.forEach((r) => { r.s = r.big ? 14 : 8; for (const m = 900; ancho8(r.t, r.s) > m && r.s > 4;) r.s -= 1; });
  const bw = Math.max(...rows.map((r) => ancho8(r.t, r.s))) + 64, bh = rows.reduce((a, r) => a + r.s * 9 + 20, 0) + 40;
  const q = out(clamp(k)); const x0 = W / 2 - bw / 2;
  caja8(g, x0, y, bw, bh * q);
  if (q < 1) return;
  let yy = y + 38;
  for (const r of rows) { texto8(g, r.t, W / 2, yy + 2 * r.s, { s: r.s, color: r.big ? C8.naranja : C8.crema, align: 'center' }); yy += r.s * 9 + 20; }
  if (sub) { const s = 5, sw = ancho8(sub.toUpperCase(), s) + 40; caja8(g, W / 2 - sw / 2, y + bh + 26, sw, 11 * s); texto8(g, sub, W / 2, y + bh + 26 + 3 * s + 2 * s, { s, align: 'center', color: C8.amarillo }); }
}

// Insignia de velocidad arriba a la izquierda: '1' = velocidad real; '1/24' = cámara lenta; 'frenando' = transición
export function velocidad8(g, vel, T) {
  if (!vel) return;
  const real = vel === '1' || vel === 'real', fren = vel === 'frenando';
  const txt = real ? '> VELOCIDAD REAL' : fren ? '| FRENANDO...' : '| CÁMARA LENTA ' + vel;
  const s = 4, w = ancho8(txt, s) + 32;
  const blink = fren && Math.floor(T * 4) % 2;
  caja8(g, 60, 70, w, 11 * s, { b: 3 });
  if (!blink) texto8(g, txt, 76, 70 + 3 * s + 2 * s, { s, color: real ? C8.naranja : C8.cianClaro });
}

// Paso numerado abajo a la izquierda (cuadro naranja con número + texto). k = 0..1 aparición
export function paso8(g, n, txt, k = 1) {
  if (k <= 0 || !txt) return;
  const s = 6, tw = ancho8(txt.toUpperCase(), s), w = tw + 15 * s + 40, h = 16 * s, x = 60, y = H - 300;
  const q = out(clamp(k));
  caja8(g, x, y, w * q, h);
  if (q < 0.35) return;
  g.fillStyle = C8.naranja; g.fillRect(x + 12, y + 12, 11 * s, h - 24);
  texto8(g, String(n), x + 12 + 5.5 * s, y + h / 2 - 3.5 * 1.6 * s + 2 * 1.6 * s, { s: Math.round(1.6 * s), color: C8.negro, align: 'center' });
  texto8(g, txt, x + 12 + 11 * s + 24, y + h / 2 - 3.5 * s + 2 * s, { s, chars: Math.ceil(clamp((q - 0.35) / 0.65) * txt.length) });
}

// Etiqueta técnica: cajita con borde de color + línea guía hasta la pieza
export function etiqueta8(g, texto, x, y, tx, ty, k = 1, color = C8.naranja) {
  if (k <= 0) return;
  const s = 5, str = texto.toUpperCase(), w = ancho8(str, s) + 28, h = 11 * s;
  x = clamp(x, 60 + w / 2, W - 60 - w / 2); y = clamp(y, 270, H - 340);
  const q = out(clamp(k));
  g.save(); g.fillStyle = color;
  // línea guía en escalones de 4 px
  const n = Math.ceil(Math.hypot(tx - x, ty - (y + h / 2)) / 4 * q);
  for (let i = 0; i <= n; i++) { const f = i / Math.max(1, Math.hypot(tx - x, ty - (y + h / 2)) / 4); g.fillRect(Math.round((x + (tx - x) * f) / 4) * 4, Math.round((y + h / 2 + (ty - y - h / 2) * f) / 4) * 4, 4, 4); }
  g.fillRect(Math.round(tx / 4) * 4 - 4, Math.round(ty / 4) * 4 - 4, 12, 12);
  caja8(g, x - w / 2, y, w, h, { borde: color, b: 3 });
  texto8(g, str, x, y + 3 * s + 2 * s, { s, color, align: 'center', chars: Math.floor(clamp(q * 1.4) * str.length) });
  g.restore();
}
