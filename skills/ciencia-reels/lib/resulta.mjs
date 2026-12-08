// Piezas del estilo @resultaaquee (ver ESTILO.md). Todo canvas 2D, funciones puras de t.
// Se usa desde ciencia-reels/lib/scene.mjs cuando el guion trae "estilo": "resulta".
import { W, H, TAU, clamp, lerp, smooth, out, back, noise, hash, FONT } from './kit.mjs';

export const C = {
  fondo0: '#0b0d12', fondo1: '#151a24', ambar: 'rgba(255,170,70,0.16)',
  sel: '#2f6bff', selFondo: 'rgba(30,70,200,0.35)', gris: 'rgba(235,238,245,0.42)',
  foco: '#ff6b6b', cian: '#5fe6e0', oro: '#ffc94a', etiqueta: '#f2f4f8',
};
// capa de textos aparte (la pone scene.mjs); copia la transformación de la escena
let OV = null;
export const capa = (c) => { OV = c; };
const L = (g) => { if (!OV || g === OV) return g; OV.setTransform(g.getTransform()); OV.globalAlpha = 1; return OV; };
// modo 8bit: las etiquetas se guardan y se pintan al final, nítidas, con la fuente bitmap (pixel8.mjs)
import { etiqueta8 } from './pixel8.mjs';
let MODO8 = false;
export const setModo8 = (v) => { MODO8 = v; };
export const hud8 = [];
const MONO = '"JetBrains Mono", "Consolas", monospace';

// Fondo del formato A: negro azulado, viñeta, resplandor cálido tras el objeto y polvo flotando.

// ---------- fondos por escena (pixel art: se pixelan con el resto de la escena) ----------
export let TIPO = null;
export const setTipo = (t) => { TIPO = t; };
function fondoTaller(g, T) {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1a1e2a'); bg.addColorStop(1, '#2a2f3d');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // paneles de pared verticales
  for (let x = 0; x < W; x += 180) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, 0, 6, H); g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x + 6, 0, 170, H); }
  // tuberías horizontales
  for (const [y, c] of [[260, '#3a4560'], [330, '#4a5570'], [1180, '#3a4560']]) { g.fillStyle = c; g.fillRect(0, y, W, 26); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, W, 5); }
  // lámparas de techo con conos de luz
  for (let i = 0; i < 4; i++) {
    const x = 120 + i * 280, on = 0.12 + 0.05 * Math.sin(T * 3 + i);
    g.fillStyle = 'rgba(255,220,120,' + on + ')'; g.beginPath(); g.moveTo(x - 10, 60); g.lineTo(x + 10, 60); g.lineTo(x + 170, H); g.lineTo(x - 170, H); g.fill();
    g.fillStyle = '#ffd96a'; g.fillRect(x - 40, 40, 80, 16);
  }
  // engranajes de fondo girando
  for (const [x, y, r, k] of [[150, 520, 70, 1], [930, 700, 90, -1], [880, 1480, 60, 1]]) {
    g.save(); g.translate(x, y); g.rotate(T * 0.6 * k); g.fillStyle = 'rgba(120,130,150,0.22)';
    for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillRect(-10, r - 8, 20, 22); }
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(20,24,32,0.5)'; g.beginPath(); g.arc(0, 0, r * 0.4, 0, TAU); g.fill(); g.restore();
  }
  // suelo con rayas de seguridad
  g.fillStyle = '#2b2f38'; g.fillRect(0, 1700, W, 220);
  for (let x = -80; x < W + 80; x += 90) { g.fillStyle = '#e0b43a'; g.beginPath(); g.moveTo(x, 1700); g.lineTo(x + 45, 1700); g.lineTo(x + 0, 1748); g.lineTo(x - 45, 1748); g.fill(); }
  // cajas apiladas
  for (const [x, w, h] of [[40, 150, 120], [60, 110, 90], [860, 170, 150]]) { g.fillStyle = 'rgba(150,110,70,0.35)'; g.fillRect(x, 1700 - h, w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 1700 - h + h / 2, w, 6); }
}
function fondoAula(g, T) {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1d2a3a'); bg.addColorStop(1, '#2a3646');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // pizarra verde
  g.fillStyle = '#2f5a48'; g.fillRect(140, 180, 800, 400); g.fillStyle = '#8a6a48'; g.fillRect(130, 170, 820, 20); g.fillRect(130, 580, 820, 16);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.font = `700 54px ${FONT}`; g.textAlign = 'center'; g.fillText('¿POR QUÉ?', 540, 300); g.fillText('ciencia', 540, 380);
  // ventana con cielo
  g.fillStyle = '#7fc4ff'; g.fillRect(60, 900, 150, 300); g.fillStyle = '#eef6ff'; g.beginPath(); g.arc(120 + Math.sin(T * 0.3) * 20, 980, 22, 0, TAU); g.fill(); g.fillStyle = '#8a6a48'; g.fillRect(50, 1200, 170, 16);
  // mesas y sillas en perspectiva
  for (let i = 0; i < 3; i++) { const x = 300 + i * 260; g.fillStyle = '#b07d4f'; g.fillRect(x, 1420, 200, 26); g.fillStyle = '#7a5532'; g.fillRect(x + 20, 1446, 14, 260); g.fillRect(x + 166, 1446, 14, 260); }
  // estanterías con libros
  g.fillStyle = '#5a4030'; g.fillRect(900, 700, 150, 380); for (let r = 0; r < 4; r++) for (let b = 0; b < 6; b++) { g.fillStyle = ['#c0505a', '#4a7bd0', '#e0b43a', '#4ac07a'][(r + b) % 4]; g.fillRect(908 + b * 23, 712 + r * 92, 18, 70); }
  // suelo de madera
  g.fillStyle = '#3a2a1e'; g.fillRect(0, 1700, W, 220); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < W; x += 120) g.fillRect(x, 1700, 3, 220);
}

export function fondo(g, T, { glowX = W / 2, glowY = H * 0.52, calido = true } = {}) {
  if (TIPO === 'taller') return fondoTaller(g, T);
  if (TIPO === 'aula') return fondoAula(g, T);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, C.fondo0); bg.addColorStop(1, C.fondo1);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (calido) {
    const r = g.createRadialGradient(glowX, glowY, 0, glowX, glowY, 620);
    r.addColorStop(0, C.ambar); r.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  }
  for (let i = 0; i < 70; i++) {
    const x = (hash(i) * W + T * (6 + hash(i + 3) * 14)) % W, y = (hash(i + 9) * H - T * (4 + hash(i + 5) * 10) + H) % H;
    g.fillStyle = `rgba(255,255,255,${0.12 + 0.25 * hash(i + 2) * (0.6 + 0.4 * Math.sin(T * 2 + i))})`;
    g.fillRect(x, y, 2 + hash(i + 1) * 2, 2 + hash(i + 1) * 2);
  }
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}

// Cámara que nunca para: empuje lento + deriva. Llamar antes de pintar la escena (dentro de save/restore).
export function deriva(g, T, t, { empuje = 0.03, orbita = 10 } = {}) {
  const z = 1 + empuje * t + noise(T * 0.5, 4) * 0.006;
  g.translate(W / 2 + noise(T * 0.7) * orbita, H / 2 + noise(T * 0.6, 3) * orbita);
  g.scale(z, z); g.translate(-W / 2, -H / 2);
}

// Subtítulos arriba palabra a palabra; clave = caja de selección azul con tiradores que se queda puesta.
// palabra: {w, t, key, emoji}
export function subtitulos(g, page, T, { y0 = 175, size = 56, maxW = 820 } = {}) {
  if (!page?.length) return;
  const shown = page.filter((w) => T >= w.t - 0.03);
  if (!shown.length) return;
  const space = size * 0.27, lh = size * 1.22;
  g.font = `800 ${size}px ${FONT}`;
  const lines = [[]]; let wide = 0;
  for (const w of page) {
    const text = (w.emoji ? w.emoji + ' ' : '') + w.w, width = g.measureText(text).width + (w.key ? 20 : 0);
    if (wide + width > maxW && lines.at(-1).length) { lines.push([]); wide = 0; }
    lines.at(-1).push({ ...w, text, width }); wide += width + space;
  }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const cur = shown.at(-1);
  lines.forEach((line, row) => {
    const total = line.reduce((a, w) => a + w.width, 0) + space * (line.length - 1);
    let x = (W - total) / 2; const y = y0 + row * lh;
    for (const w of line) {
      if (T >= w.t - 0.03) {
        const on = w.t === cur.t, k = out((T - w.t + 0.03) / 0.12);
        g.save(); g.globalAlpha = k; g.translate(x + (w.key ? 10 : 0), y + (1 - k) * 10);
        if (w.key) {
          const q = out((T - w.t) / 0.18), pad = 10, bw = (w.width - 20 + pad * 2) * q, top = -size * 0.86, bh = size * 1.1;
          g.fillStyle = C.selFondo; g.fillRect(-pad, top, bw, bh);
          g.strokeStyle = C.sel; g.lineWidth = 2.5; g.strokeRect(-pad, top, bw, bh);
          g.fillStyle = '#fff';
          for (const [px, py] of [[-pad, top], [-pad + bw, top], [-pad, top + bh], [-pad + bw, top + bh]]) {
            g.fillRect(px - 5, py - 5, 10, 10); g.strokeRect(px - 5, py - 5, 10, 10);
          }
        }
        g.font = `${on || w.key ? 800 : 600} ${size}px ${FONT}`;
        g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 12;
        g.fillStyle = on || w.key ? '#fff' : C.gris; g.fillText(w.text, 0, 0);
        g.restore();
      }
      x += w.width + space;
    }
  });
}

// Formato B: subtítulo corto en el centro-abajo, blanco con contorno negro.
export function subtitulosCartoon(g, page, T, { y = H * 0.7, size = 58 } = {}) {
  const shown = page?.filter((w) => T >= w.t - 0.03).slice(-3);
  if (!shown?.length) return;
  const text = shown.map((w) => w.w).join(' ');
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = size * 0.2; g.strokeStyle = '#000'; g.strokeText(text, W / 2, y);
  g.fillStyle = '#fff'; g.fillText(text, W / 2, y);
}

// Etiqueta técnica: MAYÚSCULAS espaciadas + línea guía hasta la pieza. k = 0..1 aparición.
export function etiqueta(g, texto, x, y, tx, ty, k = 1) {
  if (k <= 0) return;
  if (MODO8) { const m = g.getTransform(), p = (a, b) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]; const [X, Y] = p(x, y - 30), [TX, TY] = p(tx, ty); hud8.push((c) => etiqueta8(c, texto, X, Y, TX, TY, k)); return; }
  g = L(g);
  const q = out(k);
  g.save(); g.globalAlpha = q;
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y + 12); g.lineTo(lerp(x, tx, q), lerp(y + 12, ty, q)); g.stroke();
  g.fillStyle = C.etiqueta; g.beginPath(); g.arc(tx, ty, 5 * q, 0, 7); g.fill();
  g.font = `800 40px ${FONT}`; g.letterSpacing = '5px'; g.textAlign = 'center';
  g.fillText(texto.toUpperCase(), x, y); g.letterSpacing = '0px';
  g.restore();
}

// Lecturas numéricas que cambian en vivo (sensor, medidas).
export function lecturas(g, valores, x, y, k = 1, gap = 120) {
  g = L(g);
  g.save(); g.globalAlpha = clamp(k); g.font = `600 38px ${MONO}`; g.textAlign = 'center'; g.fillStyle = '#fff';
  valores.forEach((v, i) => g.fillText(String(Math.round(v)), x + (i - (valores.length - 1) / 2) * gap, y));
  g.restore();
}

// Flecha blanca que indica movimiento.
export function flecha(g, x, y, dir = 1, k = 1, len = 70) {
  g.save(); g.globalAlpha = out(k); g.translate(x + noise(k * 6) * 4, y); g.scale(dir, 1);
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(len / 2, 0); g.lineTo(-len / 2, 0); g.moveTo(-len / 2 + 22, -18); g.lineTo(-len / 2, 0); g.lineTo(-len / 2 + 22, 18); g.stroke();
  g.restore();
}

// Plano de medida cian translúcido con su "0".
export function planoCero(g, x, y, w, h, k = 1, skew = 0.35) {
  const q = out(k);
  g.save(); g.globalAlpha = q; g.translate(x, y); g.transform(1, -skew * 0.4, 0, 1, 0, 0);
  g.fillStyle = 'rgba(95,230,224,0.14)'; g.strokeStyle = C.cian; g.lineWidth = 4;
  g.fillRect(-w / 2, -h / 2, w, h * q); g.strokeRect(-w / 2, -h / 2, w, h * q);
  g.font = `700 54px ${FONT}`; g.textAlign = 'center'; g.fillStyle = C.cian; g.fillText('0', 0, -h / 2 - 22);
  g.restore();
}

// ---------- transiciones (4-6 fotogramas, nunca corte seco) ----------
// k = 0..1 progreso; a(g) pinta la escena saliente, b(g) la entrante.

// 1) zoom a través: la cámara entra en (fx, fy) de la escena A y aparece B desde dentro.
export function zoomAtraves(g, k, a, b, fx = W / 2, fy = H / 2) {
  const e = smooth(k);
  g.save(); g.translate(fx, fy); g.scale(1 + e * 3, 1 + e * 3); g.translate(-fx, -fy);
  g.filter = `blur(${Math.round(e * 14)}px)`; a(g); g.restore();
  g.save(); g.globalAlpha = e; g.translate(W / 2, H / 2); g.scale(lerp(0.7, 1, e), lerp(0.7, 1, e)); g.translate(-W / 2, -H / 2);
  g.filter = `blur(${Math.round((1 - e) * 10)}px)`; b(g); g.restore(); g.filter = 'none';
}

// 2) entra deslizando con desenfoque de movimiento y frena (ease-out). dir: 'izq'|'der'|'arriba'|'abajo'.
export function entraConEstela(g, k, pinta, dir = 'abajo', dist = 1100) {
  const v = { izq: [-1, 0], der: [1, 0], arriba: [0, -1], abajo: [0, 1] }[dir];
  const e = out(k), off = (1 - e) * dist, vel = (1 - e) * 3; // velocidad aproximada para la estela
  const copias = vel > 0.15 ? 6 : 1;
  for (let i = copias - 1; i >= 0; i--) {
    g.save(); g.globalAlpha = i ? 0.12 : 1;
    g.translate(v[0] * (off + i * vel * 28), v[1] * (off + i * vel * 28)); pinta(g); g.restore();
  }
}

// 3) zoom rápido con desenfoque (whip zoom) entre dos encuadres de la misma escena.
export function zoomRapido(g, k, pinta, z0, z1, fx = W / 2, fy = H / 2) {
  const e = smooth(k), z = lerp(z0, z1, e), blur = Math.sin(Math.PI * clamp(k)) * 18;
  g.save(); g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy);
  g.filter = blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : 'none'; pinta(g); g.restore(); g.filter = 'none';
}

// 4) enfoque: lo nuevo entra borroso y se enfoca.
export function enfoque(g, k, pinta) {
  const b = (1 - out(k)) * 16; g.save(); g.filter = b > 0.5 ? `blur(${b.toFixed(1)}px)` : 'none'; pinta(g); g.restore(); g.filter = 'none';
}

// ---------- cierre: "Envíaselo a ese amigo que…" con la hoja de compartir ----------
export function hojaCompartir(g, t, { contactos = ['Lucía', 'Marcos', 'Sara', 'Iván'] } = {}) {
  const up = out(t / 0.45), y = lerp(H, H * 0.52, up);
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1c1e24'; g.beginPath(); g.roundRect(70, y, W - 140, 760, 44); g.fill();
  g.fillStyle = '#4a4d55'; g.fillRect(W / 2 - 50, y + 22, 100, 8);
  g.fillStyle = '#2a2d34'; g.beginPath(); g.roundRect(120, y + 70, W - 240, 70, 20); g.fill();
  g.font = `500 32px ${FONT}`; g.fillStyle = '#8a8f99'; g.textAlign = 'left'; g.fillText('Buscar', 170, y + 115);
  const elegido = 0, tocar = clamp((t - 1.0) / 0.25);
  contactos.forEach((n, i) => {
    const cx = 210 + i * 220, cy = y + 270, s = i === elegido ? 1 + 0.08 * Math.sin(Math.PI * tocar) : 1;
    g.save(); g.translate(cx, cy); g.scale(s, s);
    g.fillStyle = ['#e0a27a', '#7a8cff', '#ffb36b', '#6bd3a0'][i % 4]; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill();
    if (i === elegido && tocar > 0) { g.fillStyle = '#2f6bff'; g.beginPath(); g.arc(48, 48, 22, 0, 7); g.fill(); }
    g.restore();
    g.font = `500 28px ${FONT}`; g.fillStyle = '#e8eaf0'; g.textAlign = 'center'; g.fillText(n, cx, cy + 115);
  });
  const btn = clamp((t - 1.25) / 0.25);
  g.globalAlpha = btn; g.fillStyle = '#2f6bff'; g.beginPath(); g.roundRect(120, y + 520, W - 240, 96, 22); g.fill();
  g.font = `700 38px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('Enviar', W / 2, y + 582);
  g.restore();
}

// Fundido de "foco": tiñe de coral la pieza mientras se habla de ella (pasar el color como fill al dibujarla).
export const tinte = (base, k) => (k <= 0 ? base : `color-mix(in srgb, ${base} ${Math.round((1 - k) * 100)}%, ${C.foco})`);
export { back };
