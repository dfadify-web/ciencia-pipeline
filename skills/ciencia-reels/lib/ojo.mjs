// Animaciones de la visión: prueba del punto, ojo, conos, balanzas y fantasma.
import { W, H, TAU, clamp, lerp, smooth, out, back, seg, hash, noise, FONT, camera, path, circle, glow, linear, cached, stars, dust } from './kit.mjs';
import { tag } from './piel.mjs';

export const CARD = { x: 70, y: 540, w: 940, h: 730 };

// paisaje a color real o en negativo (los colores se calculan, así el fantasma coincide)
const inv = (hex) => '#' + (0xffffff ^ parseInt(hex.slice(1), 16)).toString(16).padStart(6, '0');
function scenery(g, T, negative, build = 1) {
  const c = (hex) => (negative ? inv(hex) : hex);
  const { x, y, w, h } = CARD;
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 26); g.clip();
  g.fillStyle = linear(g, 0, y, 0, y + h, [c('#0a52e0'), c('#4a9bff')]); g.fillRect(x, y, w, h);
  const sunX = x + w * 0.27, sunY = y + h * 0.3 + Math.sin(T * 1.1) * 5, k1 = back(build * 3 - 0.4);
  if (k1 > 0) {
    const sun = c('#f7c400');
    const halo = g.createRadialGradient(sunX, sunY, 60, sunX, sunY, 230);
    halo.addColorStop(0, sun + 'cc'); halo.addColorStop(1, sun + '00');
    circle(g, sunX, sunY, 230 * k1, halo);
    circle(g, sunX, sunY, 105 * k1, sun);
  }
  const k2 = back(build * 3 - 1.0), drift = Math.sin(T * 0.45) * 18;
  g.fillStyle = c('#ffffff');
  for (const [px, py, r] of [[0.62, 0.27, 78], [0.73, 0.2, 108], [0.85, 0.27, 82], [0.72, 0.31, 90], [0.93, 0.31, 55]]) circle(g, x + w * px + drift, y + h * py, r * Math.max(0, k2), c('#ffffff'));
  const hill = (base, amp, ph, color, rise) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(x, y + h);
    for (let i = 0; i <= w; i += 10) g.lineTo(x + i, y + h * (base + (1 - rise) * 0.5) + Math.sin(i / w * 5.4 + ph) * h * amp);
    g.lineTo(x + w, y + h); g.fill();
  };
  hill(0.66, 0.05, 0.5, c('#3aa338'), out(build * 2.2 - 0.3));
  hill(0.8, 0.045, 2.9, c('#237a24'), out(build * 2.2 - 0.6));
  // moteado de las colinas
  for (let i = 0; i < 260 && build > 0.6; i++) glow(g, x + hash(i) * w, y + h * 0.7 + hash(i + 7) * h * 0.3, 14 + hash(i + 3) * 26, negative ? 'rgba(255,255,255,0.16)' : 'rgba(0,50,0,0.18)');
  g.restore();
}
const dot = (g, T) => {
  const x = CARD.x + CARD.w / 2, y = CARD.y + CARD.h / 2;
  circle(g, x, y, 22 + Math.sin(T * 4) * 2.5, '#ffffff'); circle(g, x, y, 14, '#05040a');
};
const frame = (g) => {
  g.save(); g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 60;
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.roundRect(CARD.x - 20, CARD.y - 20, CARD.w + 40, CARD.h + 40, 40); g.fill();
  g.restore();
};

// borde luminoso que se completa durante la cuenta atrás
function timer(g, T, done, color) {
  const r = 40, x = CARD.x - 20, y = CARD.y - 20, w = CARD.w + 40, h = CARD.h + 40;
  const len = 2 * (w + h) - 8 * r + TAU * r;
  g.save(); g.strokeStyle = color; g.lineWidth = 11; g.lineCap = 'round';
  g.shadowColor = color; g.shadowBlur = 32;
  g.setLineDash([Math.max(0.1, len * done), len]);
  g.beginPath(); g.moveTo(W / 2, y);
  g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.lineTo(W / 2, y);
  g.stroke(); g.restore();
}

function eyeball(g, T, look, open, pupil) {
  const cx = 540, cy = 1000;
  g.fillStyle = linear(g, 0, 300, 0, 1700, ['#8a4a2a', '#c4774a', '#7a3c22']); g.fillRect(-1200, -1200, 3500, 4300);
  for (let i = 0; i < 700; i++) glow(g, -300 + hash(i) * 1700, 200 + hash(i + 3) * 1600, 10 + hash(i + 9) * 40, i % 2 ? 'rgba(80,30,10,0.22)' : 'rgba(255,190,140,0.18)');
  const almond = () => {
    g.beginPath(); g.moveTo(cx - 520, cy + 10);
    g.bezierCurveTo(cx - 300, cy - 360 * open, cx + 240, cy - 380 * open, cx + 520, cy - 20);
    g.bezierCurveTo(cx + 260, cy + 300 * open, cx - 260, cy + 300 * open, cx - 520, cy + 10);
  };
  g.save(); almond(); g.clip();
  g.fillStyle = linear(g, 0, cy - 300, 0, cy + 260, ['#c9bcb8', '#f4eeea', '#ffffff', '#d8cbc6']); g.fillRect(cx - 600, cy - 500, 1200, 1000);
  const ix = cx + look[0], iy = cy - 20 + look[1], R = 228;
  const iris = g.createRadialGradient(ix, iy, 30, ix, iy, R);
  iris.addColorStop(0, '#b9a53c'); iris.addColorStop(0.35, '#4f9a7c'); iris.addColorStop(0.85, '#1c5f6c'); iris.addColorStop(1, '#0c2a33');
  circle(g, ix, iy, R, iris);
  g.lineCap = 'round';
  for (let i = 0; i < 190; i++) {
    const a = (i / 190) * TAU + hash(i) * 0.03, r0 = R * 0.34 + hash(i + 4) * 26, r1 = R * (0.6 + hash(i + 8) * 0.36);
    g.strokeStyle = i % 3 ? 'rgba(210,235,180,0.4)' : 'rgba(10,40,40,0.4)'; g.lineWidth = 2 + hash(i) * 3;
    g.beginPath(); g.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); g.lineTo(ix + Math.cos(a + 0.03) * r1, iy + Math.sin(a + 0.03) * r1); g.stroke();
  }
  circle(g, ix, iy, R * 0.38 * pupil, '#04070a');
  // reflejo del paisaje
  g.save(); g.translate(ix - 6, iy - 4); g.scale(0.17 * pupil, 0.17 * pupil); g.translate(-(CARD.x + CARD.w / 2), -(CARD.y + CARD.h / 2)); g.globalAlpha = 0.8; scenery(g, T, false); g.restore();
  circle(g, ix + 92, iy - 92, 34, 'rgba(255,255,255,0.92)'); circle(g, ix - 70, iy + 84, 13, 'rgba(255,255,255,0.7)');
  g.fillStyle = linear(g, 0, cy - 290 * open, 0, cy - 130 * open, ['rgba(60,20,10,0.55)', 'rgba(60,20,10,0)']); g.fillRect(cx - 600, cy - 400, 1200, 400);
  g.restore();
  g.strokeStyle = '#2a0f0a'; g.lineWidth = 16; almond(); g.stroke();
  // pestañas y pliegue
  g.lineCap = 'round';
  for (let i = 0; i <= 22; i++) {
    const u = i / 22, m = 1 - u;
    const px = m ** 3 * (cx - 520) + 3 * m * m * u * (cx - 300) + 3 * m * u * u * (cx + 240) + u ** 3 * (cx + 520);
    const py = m ** 3 * (cy + 10) + 3 * m * m * u * (cy - 360 * open) + 3 * m * u * u * (cy - 380 * open) + u ** 3 * (cy - 20);
    g.strokeStyle = '#1c0b06'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (u - 0.5) * 70, py - 75, px + (u - 0.5) * 150 + noise(T, i) * 4, py - 105 - Math.sin(u * Math.PI) * 35); g.stroke();
  }
  g.strokeStyle = 'rgba(60,22,10,0.8)'; g.lineWidth = 42; g.beginPath(); g.moveTo(cx - 560, cy - 190); g.bezierCurveTo(cx - 250, cy - 530, cx + 250, cy - 540, cx + 580, cy - 220); g.stroke();
}

// fondo de ojo: vasos ramificados
function fundus(g, T) {
  g.fillStyle = '#2a0805'; g.fillRect(-600, -600, 2300, 3100);
  glow(g, 540, 760, 1100, 'rgba(235,96,28,0.85)');
  const vessels = cached('vasos', 1400, 2200, (c) => {
    c.strokeStyle = 'rgba(80,6,6,0.5)'; c.lineCap = 'round';
    const branch = (x, y, a, w, depth, seed) => {
      if (depth > 6 || w < 2) return;
      let px = x, py = y;
      c.lineWidth = w; c.beginPath(); c.moveTo(px, py);
      for (let k = 0; k < 4; k++) { a += (hash(seed * 13 + k) - 0.5) * 0.6; px += Math.cos(a) * 60; py += Math.sin(a) * 60; c.lineTo(px, py); }
      c.stroke();
      branch(px, py, a - 0.6, w * 0.68, depth + 1, seed * 2 + 1);
      branch(px, py, a + 0.6, w * 0.68, depth + 1, seed * 2 + 2);
    };
    for (let i = 0; i < 6; i++) branch(700, 800, (i / 6) * TAU, 22, 0, i + 1);
  });
  g.save(); g.translate(540, 760); g.rotate(Math.sin(T * 0.15) * 0.04); g.scale(1 + Math.sin(T * 1.6) * 0.012, 1 + Math.sin(T * 1.6) * 0.012); g.drawImage(vessels, -700, -800); g.restore();
  glow(g, 540, 760, 190 + Math.sin(T * 3) * 20, 'rgba(255,236,170,0.95)');
}
const CONES = ['#ff5a45', '#38c25a', '#4a7dff', '#ff5a45', '#38c25a', '#4a7dff'];
function cone(g, T, i, x, level, droop, lit) {
  const w = 132, h = 560, y = 1420;
  g.save(); g.translate(x, y + Math.sin(T * 2 + i) * 9); g.rotate(noise(T * 0.8, i) * 0.03 + droop * (i % 2 ? 0.16 : -0.16));
  const body = () => { g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -h * 0.66); g.bezierCurveTo(-w / 2, -h * 0.86, -20, -h * 0.94, 0, -h); g.bezierCurveTo(20, -h * 0.94, w / 2, -h * 0.86, w / 2, -h * 0.66); g.lineTo(w / 2, 0); g.closePath(); };
  if (lit > 0) glow(g, 0, -h * 0.4, 230, CONES[i] === '#ff5a45' ? 'rgba(255,90,69,0.8)' : CONES[i] === '#38c25a' ? 'rgba(56,194,90,0.8)' : 'rgba(74,125,255,0.8)', lit * level);
  body(); g.fillStyle = 'rgba(255,225,200,0.35)'; g.fill();
  g.save(); body(); g.clip();
  const top = -h * 0.74 * level;
  g.fillStyle = CONES[i]; g.beginPath(); g.moveTo(-w, 10);
  for (let px = -w / 2 - 6; px <= w / 2 + 6; px += 8) g.lineTo(px, top + Math.sin(px * 0.08 + T * 6 + i) * 7);
  g.lineTo(w, 10); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(-w / 2 + 16, -h, 18, h);
  for (let k = 0; k < 7; k++) { const u = (T * 0.5 + hash(i * 9 + k)) % 1; circle(g, (hash(i * 5 + k) - 0.5) * w * 0.7, -u * h * 0.74 * level, 5, 'rgba(255,255,255,0.5)'); }
  g.restore();
  body(); g.strokeStyle = 'rgba(255,240,225,0.85)'; g.lineWidth = 5; g.stroke();
  g.restore();
}

function scales(g, T, y, left, right, tilt, dimLeft, show) {
  const x = 540, arm = 290, a = tilt + Math.sin(T * 2.2 + y) * 0.025;
  g.fillStyle = 'rgba(200,205,235,0.5)'; g.beginPath(); g.ellipse(x, y + 270, 130, 28, 0, 0, TAU); g.fill();
  g.fillStyle = linear(g, x - 14, 0, x + 14, 0, ['#9aa0c4', '#f2f4ff', '#8a90b4']); g.fillRect(x - 13, y, 26, 265);
  g.strokeStyle = '#c9cdea'; g.lineWidth = 15; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - Math.cos(a) * arm, y - Math.sin(a) * arm); g.lineTo(x + Math.cos(a) * arm, y + Math.sin(a) * arm); g.stroke();
  circle(g, x, y, 20, '#ffffff');
  [[-1, left, dimLeft], [1, right, 0]].forEach(([s, color, dim]) => {
    const ex = x + s * Math.cos(a) * arm, ey = y + s * Math.sin(a) * arm, py = ey + 155;
    g.strokeStyle = 'rgba(220,224,250,0.75)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(ex - 92, py); g.lineTo(ex, ey); g.lineTo(ex + 92, py); g.stroke();
    g.fillStyle = '#dfe2f8'; g.beginPath(); g.ellipse(ex, py + 6, 105, 20, 0, 0, TAU); g.fill();
    if (show > 0) {
      const r = 66 * back(show) * (1 - dim * 0.38);
      const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      glow(g, ex, py - r, r * 2.6, `rgba(${cr},${cg},${cb},0.85)`, 1 - dim * 0.85);
      const orb = g.createRadialGradient(ex - r * 0.3, py - r * 1.35, 4, ex, py - r, r);
      orb.addColorStop(0, '#ffffff'); orb.addColorStop(0.35, color); orb.addColorStop(1, '#1c1630');
      circle(g, ex, py - r, r, orb);
      if (dim > 0) circle(g, ex, py - r, r, `rgba(40,40,60,${dim * 0.55})`);
    }
  });
}

export const ANIM_OJO = {
  // la prueba: el paisaje en negativo se construye y empieza la cuenta
  prueba(g, p) {
    stars(g, p.T);
    const build = p.first ? clamp(p.t / 1.3) : 1;
    frame(g); scenery(g, p.T, true, build); dot(g, p.T);
    const [a, b] = p.test;
    const done = p.T >= b ? 0 : clamp((p.T - a) / (b - a));
    timer(g, p.T, done, '#8ff3ff');
    const left = p.T >= b ? 20 : Math.max(0, Math.ceil(b - p.T));
    const pulse = 1 + 0.12 * (1 - clamp(((b - p.T) % 1) * 4));
    g.save(); g.translate(540, 1420); g.scale(pulse, pulse);
    g.fillStyle = '#fff'; g.font = `800 118px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(left), 0, 0); g.restore();
  },
  blanco(g, p) {
    stars(g, p.T);
    frame(g);
    g.fillStyle = '#efefec'; g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, 26); g.fill();
    dot(g, p.T);
  },
  // la pantalla está en blanco: lo fabrica tu ojo
  tuojo(g, p) {
    const blink = (at) => 1 - Math.max(0, 1 - Math.abs(p.t - at) / 0.12) * 0.97;
    g.save(); camera(g, ...path(p.t, [[0, 0.8, 540, 960], [p.d - 1.4, 1.25, 540, 970], [p.d, 7.5, 540, 980]]));
    eyeball(g, p.T, [noise(p.T * 1.7) * 14, noise(p.T * 1.3, 3) * 9], blink(1.1) * blink(p.d * 0.62), 1 + noise(p.T * 2) * 0.07 + seg(p.t, p.d - 1.4, p.d) * 0.4);
    g.restore();
    const fade = seg(p.t, p.d - 0.35, p.d);
    g.fillStyle = `rgba(10,2,2,${fade})`; g.fillRect(0, 0, W, H);
  },
  conos(g, p) {
    g.save(); camera(g, ...path(p.t, [[0, 1.7, 540, 800], [1.0, 1.0, 540, 960], [p.d, 1.08, 540, 1010]]));
    fundus(g, p.T);
    const rise = p.cue('retina', 0.6);
    CONES.forEach((_, i) => {
      const k = out((p.t - rise - i * 0.12) / 0.6);
      g.save(); g.translate(0, (1 - k) * 700);
      cone(g, p.T, i, 140 + i * 160, 1, 0, seg(p.t, p.cue('colores', 2.2) + i * 0.12, p.cue('colores', 2.2) + i * 0.12 + 0.3));
      g.restore();
    });
    g.restore();
    dust(g, p.T, 'rgba(255,220,170,0.8)', 26, 50);
    tag(g, 'conos', 540, 600, back((p.t - p.cue('conos', p.d - 1)) / 0.45), '#ffe9a8', '#2a1405', 66);
  },
  // se cansan: el nivel baja y se doblan
  cansan(g, p) {
    const tired = seg(p.t, p.cue('acostumbran', 2.4) - 0.6, p.d - 0.3);
    g.save(); camera(g, ...path(p.t, [[0, 1.08, 540, 1010], [p.d, 1.2, 540, 1060]]));
    fundus(g, p.T);
    // haz de luz que machaca las células
    g.fillStyle = linear(g, 0, 0, 0, 1300, ['rgba(255,235,190,0.5)', 'rgba(255,200,140,0.05)']);
    g.beginPath(); g.moveTo(380, -100); g.lineTo(700, -100); g.lineTo(1020, 1300); g.lineTo(60, 1300); g.fill();
    for (let i = 0; i < 40; i++) { const u = (p.T * 0.8 + hash(i)) % 1; circle(g, lerp(430 + hash(i + 2) * 220, 80 + hash(i + 2) * 920, u), u * 1250, 6, `rgba(255,250,220,${Math.sin(u * Math.PI) * (1 - tired * 0.5)})`); }
    CONES.forEach((_, i) => {
      const hit = i % 3 !== 2;
      cone(g, p.T, i, 140 + i * 160, hit ? 1 - tired * 0.76 : 1, hit ? tired : 0, 1);
    });
    g.restore();
    tag(g, 'se cansan', 540, 560, back((p.t - p.cue('flojo', p.d - 1) + 0.5) / 0.45), '#ffb3a8', '#2a0805', 62);
  },
  balanzas(g, p) {
    g.fillStyle = '#242140'; g.fillRect(0, 0, W, H);
    glow(g, 540, 960, 950, 'rgba(110,100,190,0.6)');
    g.save(); camera(g, 1.2 + noise(p.T * 0.4) * 0.03, 540, 960); g.globalAlpha = 0.35; g.drawImage(cached('trazos', 1400, 2200, (c) => {
      c.strokeStyle = '#0d0b20'; c.lineCap = 'round';
      for (let i = 0; i < 160; i++) { let x = hash(i) * 1400, y = hash(i + 3) * 2200, a = hash(i + 5) * TAU; c.lineWidth = 6 + hash(i + 7) * 16; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { a += (hash(i * 9 + k) - 0.5) * 2; x += Math.cos(a) * 34; y += Math.sin(a) * 34; c.lineTo(x, y); } c.stroke(); }
    }), -160 + noise(p.T * 0.2) * 40, -140 - p.t * 14); g.restore();
    dust(g, p.T, 'rgba(190,190,255,0.8)', 30, 24);
    g.save(); camera(g, ...path(p.t, [[0, 1.12, 540, 960], [p.d, 1.0, 540, 960]]));
    const show = seg(p.t, 0.5, 1.2), win = p.cue('contrario', p.d - 1.2);
    const tire = seg(p.t, p.cue('cansadas', 1.6), p.cue('cansadas', 1.6) + 0.9);
    // el lado cansado sube y gana el color contrario
    const tilt = lerp(0, 0.24, back((p.t - p.cue('ganan', 3.0)) / 0.7));
    scales(g, p.T, 640, '#ff9a1f', '#2f7bff', tilt, tire, show);
    scales(g, p.T, 1140, '#ff4fd0', '#38d65a', tilt * (p.t > win - 1 ? 1 : 0.85), tire, show);
    g.restore();
    tag(g, 'ves el contrario', 540, 1650, back((p.t - win) / 0.45), '#9ff0ff', '#07202b', 58);
  },
  // se recuperan: el fantasma se desvanece
  fantasma(g, p) {
    stars(g, p.T);
    frame(g);
    g.fillStyle = '#efefec'; g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, 26); g.fill();
    g.save(); g.globalAlpha = 0.55 * (1 - seg(p.t, p.cue('recuperan', 1.8), p.d - 0.2)); scenery(g, p.T, false); g.restore();
    dot(g, p.T);
    for (let i = 0; i < 40; i++) {
      const u = seg(p.t, p.cue('recuperan', 1.8) + hash(i) * 0.8, p.cue('recuperan', 1.8) + hash(i) * 0.8 + 1);
      if (u > 0 && u < 1) glow(g, CARD.x + hash(i + 3) * CARD.w, CARD.y + hash(i + 9) * CARD.h - u * 120, 24, 'rgba(255,255,255,0.95)', Math.sin(u * Math.PI));
    }
  },
};
