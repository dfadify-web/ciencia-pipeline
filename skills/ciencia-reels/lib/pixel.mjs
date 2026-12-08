// Filtro pixel art 4 bits para el fotograma entero: baja resolución, paleta fija de 16 colores con tramado Bayer
// y ampliación sin suavizar. Paleta pensada para estos vídeos (fondo noche, piel, carne, azul BIC, aire cian).
const BASE16 = ['#0b0d14', '#1c2233', '#3a4560', '#8a93a8', '#f4f4ee', '#1d3fb8', '#4d7cff', '#2b1d16',
  '#7a4a33', '#e0a27a', '#ffd2b0', '#b8384c', '#f08a96', '#5fe6e0', '#ffc94a', '#4ade80'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
// 64 colores: cada color base en 4 tonos (sombra, media sombra, base, luz)
export const PALETA = BASE16.flatMap((c) => [c.map((v) => v * 0.55), c.map((v) => v * 0.78), c, c.map((v) => v + (255 - v) * 0.35)].map((q) => q.map(Math.round)));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v / 16 - 0.5) * 9);
let C = null;
export function pixelArt(g, W, H, px = 3) {
  const w = Math.round(W / px), h = Math.round(H / px);
  if (!C || C.w !== w) { const c = document.createElement('canvas'); c.width = w; c.height = h; C = { c, x: c.getContext('2d', { willReadFrequently: true }), w, h, cache: new Map() }; }
  const { x, c, cache } = C;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'medium'; x.drawImage(g.canvas, 0, 0, w, h);
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const i = (yy * w + xx) * 4, b = BAYER[(yy & 3) * 4 + (xx & 3)];
    const r = d[i] + b, gg = d[i + 1] + b, bb = d[i + 2] + b;
    const key = ((r >> 3) & 31) << 10 | ((gg >> 3) & 31) << 5 | ((bb >> 3) & 31);
    let k = cache.get(key);
    if (k === undefined) { let best = 1e9; for (let j = 0; j < PALETA.length; j++) { const p = PALETA[j], e = (p[0] - r) ** 2 * 0.3 + (p[1] - gg) ** 2 * 0.59 + (p[2] - bb) ** 2 * 0.11; if (e < best) { best = e; k = j; } } cache.set(key, k); }
    const p = PALETA[k]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, W, H); g.restore();
}

// capa transparente (textos): misma paleta, sin tramado, bordes duros
let CL = null;
export function pixelLayer(g, layer, W, H, px = 3) {
  const w = Math.round(W / px), h = Math.round(H / px);
  if (!CL || CL.w !== w) { const c = document.createElement('canvas'); c.width = w; c.height = h; CL = { c, x: c.getContext('2d', { willReadFrequently: true }), w, h }; }
  const { x, c } = CL; x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.drawImage(layer, 0, 0, w, h);
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 90) { d[i + 3] = 0; continue; }
    const a = d[i + 3] / 255, r = d[i] / a, gg = d[i + 1] / a, bb = d[i + 2] / a;
    let best = 1e9, k = 0; for (let j = 0; j < PALETA.length; j++) { const p = PALETA[j], e = (p[0] - r) ** 2 * 0.3 + (p[1] - gg) ** 2 * 0.59 + (p[2] - bb) ** 2 * 0.11; if (e < best) { best = e; k = j; } }
    const p = PALETA[k]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, W, H); g.restore();
}
