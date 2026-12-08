// Piezas comunes de la animación vectorial: matemáticas, cámara, fondos, texturas y partículas.
export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
export const out = (v) => 1 - (1 - clamp(v)) ** 3;
export const back = (v) => { const x = clamp(v) - 1; return 1 + x * x * (2.7 * x + 1.7); };
export const seg = (t, a, b) => smooth((t - a) / (b - a)); // 0→1 entre a y b
export const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (t, i = 0) => Math.sin(t * 1.3 + i * 7.1) * 0.6 + Math.sin(t * 2.7 + i * 3.3) * 0.4;
export const FONT = '"Figtree", "Segoe UI", sans-serif';

// cámara: el punto (x,y) del mundo queda en el centro de la pantalla con zoom z
export function camera(g, z, x = W / 2, y = H / 2) {
  g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-x, -y);
}
// interpola entre fotogramas clave de cámara [[t, z, x, y], ...]
export function path(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], k = smooth((t - a[0]) / (b[0] - a[0]));
      return [Math.exp(lerp(Math.log(a[1]), Math.log(b[1]), k)), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
    }
  }
  return keys.at(-1).slice(1);
}

export const circle = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
export function glow(g, x, y, r, color, alpha = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  gr.addColorStop(0, color); gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.save(); g.globalAlpha *= alpha; circle(g, x, y, r, gr); g.restore();
}
export function linear(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}

const cache = new Map();
export function cached(key, w, h, paint) {
  let c = cache.get(key);
  if (!c) { c = new OffscreenCanvas(w, h); paint(c.getContext('2d'), w, h); cache.set(key, c); }
  return c;
}

// ---------- fondos ----------
export function sky(g, t, top, bottom, light) {
  g.fillStyle = linear(g, 0, 0, 0, H, [top, bottom]); g.fillRect(-W, -H, W * 3, H * 3);
  if (light) glow(g, W / 2 + noise(t * 0.3) * 80, 700 + noise(t * 0.4, 2) * 60, 800, light, 0.9);
}
export function stars(g, t) {
  g.fillStyle = '#07060d'; g.fillRect(0, 0, W, H);
  glow(g, 790 + noise(t * 0.25) * 90, 190 + noise(t * 0.3, 1) * 60, 620, 'rgba(150,86,40,0.55)');
  glow(g, 200 + noise(t * 0.2, 2) * 110, 1500 + noise(t * 0.25, 3) * 80, 650, 'rgba(46,70,160,0.5)');
  glow(g, 900 + noise(t * 0.22, 4) * 100, 1420 + noise(t * 0.28, 5) * 90, 560, 'rgba(130,50,125,0.45)');
  const tints = ['#ffffff', '#9fb4ff', '#ffb38a'];
  for (let i = 0; i < 110; i++) {
    g.globalAlpha = 0.2 + 0.7 * Math.abs(Math.sin(t * (0.6 + hash(i) * 1.6) + i));
    const y = (hash(i + 40) * H - t * (6 + hash(i + 3) * 22) + H * 10) % H;
    circle(g, (hash(i) * W + noise(t * 0.4, i) * 26 + W) % W, y, 1.5 + hash(i + 9) * 3.5, tints[i % 3]);
  }
  g.globalAlpha = 1;
}
export function dust(g, t, color, n = 40, speed = 30) {
  g.save();
  for (let i = 0; i < n; i++) {
    const x = (hash(i + 5) * W + noise(t * 0.7, i) * 50 + W) % W;
    const y = (hash(i + 17) * H - t * (speed + hash(i) * speed * 2) + H * 20) % H;
    g.globalAlpha = 0.15 + 0.5 * Math.abs(Math.sin(t * 1.7 + i * 2.3));
    glow(g, x, y, 5 + hash(i + 8) * 11, color);
  }
  g.restore();
}

// ---------- piel vista de cerca (textura procedural) ----------
export const SKIN = {
  noche: { base: ['#6f65ad', '#4b4285'], vein: 'rgba(30,22,70,0.42)', cell: 'rgba(28,20,70,0.17)', light: 'rgba(178,160,235,0.5)', pore: '#2a0f1e', rim: '#6b3a52' },
  dia: { base: ['#b98a7c', '#93655c'], vein: 'rgba(52,34,38,0.40)', cell: 'rgba(60,34,32,0.17)', light: 'rgba(250,206,184,0.55)', pore: '#3b0d0b', rim: '#8a3a30' },
};
export const SKIN_W = 1800, SKIN_H = 3000;
export function skinTexture(kind) {
  const p = SKIN[kind];
  return cached('piel-' + kind, SKIN_W, SKIN_H, (g, w, h) => {
    g.fillStyle = linear(g, 0, 0, w, h, p.base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) glow(g, hash(i + 200) * w, hash(i + 300) * h, 180 + hash(i) * 330, p.light, 0.35);
    // malla de células
    g.strokeStyle = p.cell; g.lineWidth = 2.4;
    for (let i = 0; i < 5200; i++) {
      const x = hash(i) * w, y = hash(i + 9000) * h, r = 12 + hash(i + 77) * 26;
      g.beginPath();
      for (let k = 0; k <= 5; k++) {
        const a = (k / 5) * TAU + hash(i + 3) * TAU, rr = r * (0.65 + hash(i * 7 + (k % 5)) * 0.7);
        g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.stroke();
    }
    // venillas
    g.save(); g.filter = 'blur(3px)'; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = p.vein;
    for (let i = 0; i < 120; i++) {
      let x = hash(i + 500) * w, y = hash(i + 600) * h, a = hash(i + 700) * TAU;
      g.lineWidth = 4 + hash(i + 800) * 12;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { a += (hash(i * 31 + k) - 0.5) * 2.2; x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); }
      g.stroke();
    }
    g.restore();
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = hash(i + 1) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)';
      g.fillRect(hash(i + 11) * w, hash(i + 12) * h, 3, 3);
    }
  });
}
export function pore(g, x, y, r, kind) {
  const p = SKIN[kind];
  const gr = g.createRadialGradient(x, y - r * 0.15, r * 0.1, x, y, r * 1.35);
  gr.addColorStop(0, '#14040a'); gr.addColorStop(0.55, p.pore); gr.addColorStop(0.78, p.rim); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.35, r * 1.45, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,215,205,0.45)'; g.lineWidth = r * 0.09; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y, r * 0.86, 0.35, 1.5); g.stroke();
  g.fillStyle = 'rgba(255,225,215,0.5)'; g.beginPath(); g.ellipse(x + r * 0.38, y + r * 0.5, r * 0.17, r * 0.09, -0.7, 0, TAU); g.fill();
}
// pelo curvo que se mece
export function hair(g, x, y, len, angle, t, i, color = '#c9a56a', width = 7) {
  const sway = noise(t * 1.4, i) * 0.12;
  const mx = x + Math.cos(angle - 0.25 + sway) * len * 0.55, my = y + Math.sin(angle - 0.25 + sway) * len * 0.55;
  const ex = x + Math.cos(angle + 0.2 + sway * 2) * len, ey = y + Math.sin(angle + 0.2 + sway * 2) * len;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(20,8,14,0.3)'; g.lineWidth = width + 3; g.beginPath(); g.moveTo(x + 10, y + 14); g.quadraticCurveTo(mx + 14, my + 22, ex + 18, ey + 28); g.stroke();
  g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  g.strokeStyle = 'rgba(255,240,210,0.5)'; g.lineWidth = width * 0.3; g.stroke();
}
