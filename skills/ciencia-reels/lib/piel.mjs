// Animaciones del mundo de la piel: ácaro, cara dormida, poros, párpado, multitud, ficha, madre y bebé.
// Cada animación: (g, p) con p.t (s en la escena), p.d (duración), p.T (s del vídeo), p.cue(palabra, porDefecto).
import { W, H, TAU, clamp, lerp, smooth, out, back, seg, hash, noise, FONT, camera, path, circle, glow, linear, cached, sky, dust, skinTexture, SKIN_W, SKIN_H, pore, hair } from './kit.mjs';

// ---------- el ácaro ----------
// (x,y) centro, len largo, rot (0 = cabeza arriba). o: {walk, waste (0..1), seed}
export function mite(g, x, y, len, rot, T, o = {}) {
  const walk = o.walk ?? 1, seed = o.seed ?? 0, u = len / 100;
  g.save(); g.translate(x, y); g.rotate(rot + noise(T * 5 * walk, seed) * 0.035 * walk); g.scale(u, u);
  g.fillStyle = 'rgba(30,8,12,0.28)'; g.beginPath(); g.ellipse(7, 10, 13, 52, 0, 0, TAU); g.fill();
  // patas: 4 pares, con paso alterno
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const py = -34 + i * 7.2, step = Math.sin(T * 11 * walk + i * 1.7 + (s > 0 ? Math.PI : 0) + seed) * 3.2 * walk;
      const kx = s * 17, ky = py - 2 + step * 0.6, fx = s * 21.5, fy = py - 6.5 + step;
      g.strokeStyle = '#7d5f33'; g.lineWidth = 5.2; g.beginPath(); g.moveTo(s * 9, py); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
      g.strokeStyle = '#e8d3a0'; g.lineWidth = 3.4; g.stroke();
      circle(g, fx, fy, 1.9, '#f6e7bd');
    }
  }
  const body = () => {
    g.beginPath();
    g.moveTo(0, -52);
    g.bezierCurveTo(5, -52, 8, -45, 10, -40);
    g.bezierCurveTo(14, -30, 14, -12, 12, 2);
    g.bezierCurveTo(10, 22, 6, 40, 0, 54);
    g.bezierCurveTo(-6, 40, -10, 22, -12, 2);
    g.bezierCurveTo(-14, -12, -14, -30, -10, -40);
    g.bezierCurveTo(-8, -45, -5, -52, 0, -52);
    g.closePath();
  };
  body();
  g.fillStyle = linear(g, -14, 0, 14, 0, ['#b89254', '#f7e8bf', '#fff6d9', '#e5cd92', '#9c7840']); g.fill();
  g.save(); g.clip();
  const waste = o.waste ?? 0;
  if (waste > 0) {
    const top = lerp(56, -12, waste);
    g.fillStyle = linear(g, 0, top - 8, 0, top + 14, ['rgba(70,40,14,0)', 'rgba(70,40,14,0.82)']); g.fillRect(-16, top - 8, 32, 80);
  }
  // anillos del abdomen
  g.strokeStyle = 'rgba(112,80,36,0.62)'; g.lineWidth = 1;
  for (let k = 0; k < 22; k++) { const ry = -8 + k * 2.9; g.beginPath(); g.moveTo(-15, ry - 1.6); g.quadraticCurveTo(0, ry + 2.2, 15, ry - 1.6); g.stroke(); }
  // placas de la cabeza
  g.strokeStyle = 'rgba(112,80,36,0.55)'; g.lineWidth = 1.3;
  g.beginPath(); g.moveTo(-9, -36); g.quadraticCurveTo(0, -30, 9, -36); g.moveTo(0, -34); g.lineTo(0, -10); g.moveTo(-12, -11); g.quadraticCurveTo(0, -7, 12, -11); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-5, -6, 2.6, 30, 0.04, 0, TAU); g.fill();
  g.restore();
  body(); g.strokeStyle = '#6e4f24'; g.lineWidth = 1.3; g.stroke();
  // boca
  g.strokeStyle = '#8a6a34'; g.lineWidth = 2.2;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, -50); g.lineTo(s * (5 + Math.sin(T * 9 + s) * 1.2), -57); g.stroke(); }
  g.restore();
}

// ---------- cara dormida, tumbada ----------
function lashes(g, x, y, s, rot = 0, color = '#0c0a1e') {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.strokeStyle = color; g.lineCap = 'round'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(0, 20, 34, 0); g.stroke();
  g.lineWidth = 6;
  for (let i = 0; i < 5; i++) { const k = -24 + i * 12; g.beginPath(); g.moveTo(k, 8); g.lineTo(k * 1.18, 30); g.stroke(); }
  g.restore();
}

export function sleeper(g, T, sparkle = 0) {
  const breath = Math.sin(T * 1.9) * 9;
  // almohada y cuerpo
  g.fillStyle = linear(g, 0, 1040, 0, 1500, ['#4a5590', '#222a58']);
  g.beginPath(); g.moveTo(-200, 1190); g.bezierCurveTo(60, 1010, 380, 1120, 640, 1200); g.bezierCurveTo(860, 1260, 760, 1500, 460, 1500); g.lineTo(-200, 1520); g.fill();
  g.save(); g.translate(0, breath * 0.35);
  // cabeza (perfil mirando hacia arriba)
  const head = () => {
    g.beginPath();
    g.moveTo(190, 1060);
    g.bezierCurveTo(180, 950, 230, 870, 330, 850);
    g.bezierCurveTo(375, 842, 392, 868, 425, 852);
    g.bezierCurveTo(470, 836, 500, 820, 540, 795);
    g.bezierCurveTo(566, 778, 590, 792, 580, 816);
    g.bezierCurveTo(568, 840, 566, 852, 590, 852);
    g.bezierCurveTo(622, 858, 640, 826, 662, 848);
    g.bezierCurveTo(672, 862, 650, 874, 668, 882);
    g.bezierCurveTo(694, 888, 690, 906, 676, 916);
    g.bezierCurveTo(720, 904, 762, 916, 748, 966);
    g.bezierCurveTo(736, 1006, 700, 1014, 672, 1018);
    g.bezierCurveTo(720, 1060, 790, 1080, 880, 1096);
    g.lineTo(900, 1230);
    g.bezierCurveTo(700, 1240, 540, 1190, 480, 1200);
    g.bezierCurveTo(330, 1230, 200, 1170, 190, 1060);
    g.closePath();
  };
  head();
  g.fillStyle = linear(g, 300, 800, 520, 1220, ['#8b93dc', '#6b72c0', '#464b93']); g.fill();
  glow(g, 520, 930, 190, 'rgba(190,180,255,0.55)');
  // pelo
  g.fillStyle = linear(g, 180, 900, 460, 1230, ['#2a1d3d', '#120c22']);
  g.beginPath(); g.moveTo(300, 858); g.bezierCurveTo(180, 880, 120, 1010, 170, 1130); g.bezierCurveTo(230, 1260, 420, 1250, 560, 1180);
  g.bezierCurveTo(470, 1150, 380, 1130, 330, 1060); g.bezierCurveTo(290, 1000, 280, 920, 300, 858); g.fill();
  // oreja, ceja, ojo cerrado y boca
  g.strokeStyle = 'rgba(40,36,100,0.7)'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.ellipse(440, 1085, 34, 22, -0.2, 0.3, Math.PI * 1.7); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(396, 878); g.quadraticCurveTo(418, 862, 446, 858); g.stroke();
  lashes(g, 462, 906, 1.05, -1.15);
  g.restore();
  // edredón que respira
  g.fillStyle = linear(g, 500, 1100, 900, 1800, ['#38437f', '#141a3d']);
  g.beginPath(); g.moveTo(640, 1180 + breath); g.bezierCurveTo(760, 1060 + breath, 1000, 1080 + breath, 1300, 1120); g.lineTo(1300, 2100); g.lineTo(-200, 2100); g.lineTo(-200, 1420); g.bezierCurveTo(150, 1340, 460, 1330, 640, 1180 + breath); g.fill();
  g.strokeStyle = 'rgba(140,160,240,0.25)'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(-100, 1450); g.bezierCurveTo(200, 1370, 480, 1360, 660, 1215 + breath); g.stroke();
  for (let i = 0; i < 26; i++) {
    const on = clamp(sparkle * 26 - i);
    if (!on) continue;
    const x = 480 + (hash(i) - 0.4) * 190, y = 930 + (hash(i + 33) - 0.5) * 170;
    glow(g, x, y, 18 + Math.sin(T * 5 + i) * 7, 'rgba(190,235,255,0.95)', on);
    circle(g, x, y, 3.5 * on, '#ffffff');
  }
}

const nightRoom = (g, T) => {
  sky(g, T, '#0a0f2c', '#1c2763', 'rgba(70,95,200,0.55)');
  dust(g, T, 'rgba(190,200,255,0.8)', 34, 14);
};

// ---------- paisaje de poros ----------
// mites: [{x,y,rot,len,emerge (s), speed, seed}]
function poreField(g, T, kind) {
  g.drawImage(skinTexture(kind), -(SKIN_W - W) / 2, -(SKIN_H - H) / 2);
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 6; col++) {
      const i = row * 6 + col;
      const x = -170 + col * 270 + (row % 2) * 135 + (hash(i) - 0.5) * 90, y = -220 + row * 240 + (hash(i + 90) - 0.5) * 90;
      pore(g, x, y, 34 + hash(i + 5) * 24, kind);
      if (hash(i + 400) > 0.45) hair(g, x, y, 150 + hash(i + 2) * 160, hash(i + 8) * TAU, T, i, kind === 'noche' ? '#a99070' : '#c9a56a');
    }
  }
}
const POPS = Array.from({ length: 16 }, (_, i) => ({ x: 90 + hash(i + 61) * 900, y: 380 + hash(i + 62) * 1300, rot: hash(i + 63) * TAU, len: 150 + hash(i + 64) * 90, at: i * 0.16, seed: i }));
function crawlers(g, T, t, list, reveal = 0) {
  for (const m of list) {
    const k = back((t - reveal - m.at) / 0.55);
    if (k <= 0) continue;
    const walk = Math.max(0, t - reveal - m.at - 0.3) * 72;
    mite(g, m.x + Math.sin(m.rot) * walk + noise(T * 0.8, m.seed) * 14, m.y - Math.cos(m.rot) * walk, m.len * k, m.rot + noise(T * 0.9, m.seed + 4) * 0.3, T, { seed: m.seed });
  }
}
const vignette = (g, color) => {
  const v = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1250);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, color);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
};

// ---------- párpado ----------
const lidY = (x) => 900 + ((x - 540) / 540) ** 2 * 70;
function lid(g, T, t, o = {}) {
  g.save(); g.beginPath(); g.rect(-600, -800, 2300, 1720); g.clip();
  poreField(g, T, 'dia'); g.restore();
  g.fillStyle = linear(g, 0, 900, 0, 1500, ['#3a0f12', '#12040a']);
  g.beginPath(); g.moveTo(-600, lidY(-600));
  for (let x = -600; x <= 1700; x += 60) g.lineTo(x, lidY(x));
  g.lineTo(1700, 2700); g.lineTo(-600, 2700); g.fill();
  const band = (dy, w, color) => {
    g.strokeStyle = color; g.lineWidth = w; g.beginPath();
    for (let x = -600; x <= 1700; x += 40) g[x === -600 ? 'moveTo' : 'lineTo'](x, lidY(x) + dy);
    g.stroke();
  };
  band(6, 92, '#c25e5e'); band(-8, 58, '#e98b82'); band(-30, 14, '#ffc7bd');
  // pestañas con su folículo
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 120, y = lidY(x) + 18;
    g.fillStyle = '#4a1216'; g.beginPath(); g.ellipse(x, y, 30, 22, 0, 0, TAU); g.fill();
    const sway = noise(T * 1.1, i) * 22;
    g.lineCap = 'round';
    g.strokeStyle = '#170a0c'; g.lineWidth = 26; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y + 260, x + 60 + sway, y + 520, x + 130 + sway * 2, y + 900); g.stroke();
    g.strokeStyle = 'rgba(190,150,120,0.3)'; g.lineWidth = 6; g.stroke();
  }
}

export const ANIM = {
  // gancho: de la habitación a la mejilla, sin corte
  cara(g, p) {
    const z = path(p.t, [[0, 0.98, 540, 960], [p.d * 0.45, 1.12, 540, 955], [p.d, 6.5, 505, 940]]);
    g.save(); camera(g, ...z); nightRoom(g, p.T); sleeper(g, p.T, 0); g.restore();
    // al final de la zambullida ya se ve la piel
    const a = seg(p.t, p.d * 0.78, p.d);
    if (a > 0) {
      g.save(); g.globalAlpha = a; camera(g, lerp(2.2, 1.15, a)); poreField(g, p.T, 'noche'); g.restore();
    }
  },
  // los ácaros salen de los poros
  salen(g, p) {
    g.save(); camera(g, ...path(p.t, [[0, 2.1, 470, 860], [p.cue('ácaros', 2.0), 1.25, 540, 960], [p.d, 0.9, 580, 1020]]));
    poreField(g, p.T, 'noche');
    // unos pocos asoman desde el principio; el resto sale al nombrarlos
    crawlers(g, p.T, p.t, POPS.slice(0, 5).map((m, i) => ({ ...m, x: 300 + hash(i + 8) * 460, y: 650 + hash(i + 12) * 560 })), 0.1);
    crawlers(g, p.T, p.t, POPS.slice(5), p.cue('ácaros', 1.2) - 0.8);
    g.restore();
    vignette(g, 'rgba(10,6,40,0.75)');
    dust(g, p.T, 'rgba(200,190,255,0.8)', 22, 40);
  },
  // una multitud: casi todos los llevamos
  multitud(g, p) {
    nightRoom(g, p.T);
    g.save(); camera(g, ...path(p.t, [[0, 1.2, 540, 1000], [p.d, 1.0, 540, 940]]));
    const lit = p.cue('llevas', 1.0);
    for (let row = 0; row < 5; row++) {
      const s = 0.52 + row * 0.17, y = 560 + row * 285;
      for (let col = -1; col < 6 - Math.floor(row / 2); col++) {
        const i = row * 9 + col + 2, x = 80 + col * (230 + row * 30) + (row % 2) * 90 + noise(p.T * 0.7, i) * 7;
        const dir = hash(i) > 0.5 ? 1 : -1, bob = Math.sin(p.T * 1.8 + i) * 6;
        g.save(); g.translate(x, y + bob); g.scale(s * dir, s);
        g.fillStyle = linear(g, -120, -140, 120, 220, [`rgb(${84 + row * 12},${88 + row * 12},${178 + row * 10})`, '#252a66']);
        g.beginPath(); g.moveTo(-60, 330); g.lineTo(-50, 130); g.bezierCurveTo(-170, 60, -150, -160, 10, -165);
        g.bezierCurveTo(100, -168, 130, -100, 126, -50); g.bezierCurveTo(124, -28, 170, 10, 162, 26); g.bezierCurveTo(156, 38, 128, 30, 128, 44);
        g.bezierCurveTo(150, 56, 122, 66, 134, 80); g.bezierCurveTo(140, 130, 90, 134, 66, 128); g.lineTo(70, 330); g.fill();
        g.fillRect(-190, 270, 400, 400);
        g.fillStyle = '#170f2c';
        g.beginPath(); g.moveTo(-50, 130); g.bezierCurveTo(-180, 70, -160, -185, 10, -185); g.bezierCurveTo(110, -185, 145, -100, 126, -62); g.bezierCurveTo(60, -80, -10, -100, -30, -40); g.bezierCurveTo(-60, 20, -30, 90, -50, 130); g.fill();
        lashes(g, 78, -22, 0.55, 0);
        const on = seg(p.t, lit + hash(i + 20) * 0.9, lit + hash(i + 20) * 0.9 + 0.35);
        if (on > 0) {
          for (let k = 0; k < 5; k++) {
            const px = 55 + hash(i * 5 + k) * 70, py = 10 + hash(i * 7 + k) * 60;
            glow(g, px, py, 22 + Math.sin(p.T * 6 + k + i) * 8, 'rgba(180,230,255,0.95)', on);
            circle(g, px, py, 4 * on, '#fff');
          }
        }
        g.restore();
      }
    }
    g.restore();
  },
  // ficha: tamaño real
  medir(g, p) {
    g.save(); camera(g, ...path(p.t, [[0, 1.45, 540, 1000], [0.9, 1.08, 540, 960], [p.d, 1.16, 575, 960]]));
    poreField(g, p.T, 'dia'); g.restore();
    vignette(g, 'rgba(30,8,6,0.7)');
    const sal = p.cue('milímetros', 1.6);
    const enter = back(p.t / 0.7);
    const x = lerp(540, 400, seg(p.t, sal - 0.3, sal + 0.4));
    mite(g, x, 1010 + Math.sin(p.T * 2) * 10, 680 * enter, noise(p.T * 0.6) * 0.04, p.T);
    const q = out((p.t - sal) / 0.6);
    if (q > 0) {
      const top = 1010 - 355, bot = 1010 + 370, bx = x - 190;
      g.strokeStyle = '#7dffb0'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, 1010 - (1010 - top) * q); g.lineTo(bx, 1010 + (bot - 1010) * q);
      g.moveTo(bx - 40, top); g.lineTo(bx - 40 + 80 * q, top); g.moveTo(bx - 40, bot); g.lineTo(bx - 40 + 80 * q, bot); g.stroke();
      tag(g, '0,3 mm', bx - 20, 1010, back((p.t - sal - 0.2) / 0.4), '#7dffb0', '#10231a');
    }
    // grano de sal isométrico para comparar
    const c = back((p.t - p.cue('espejo', sal + 1.4) + 1.0) / 0.55);
    if (c > 0) {
      g.save(); g.translate(790, 960 + Math.sin(p.T * 2.3) * 14); g.scale(c, c);
      const a = 112, h = 62;
      const face = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px, py)); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.stroke(); };
      glow(g, 0, 40, 260, 'rgba(220,235,255,0.45)');
      face([[0, -h * 2], [a, -h], [0, 0], [-a, -h]], '#ffffff');
      face([[-a, -h], [0, 0], [0, 150], [-a, 150 - h]], '#d5e0f2');
      face([[a, -h], [0, 0], [0, 150], [a, 150 - h]], '#b4c3e0');
      g.restore();
      g.globalAlpha = clamp(c); tag(g, 'grano de sal', 790, 1220, 1, '#ffffff', '#1b2233', 40); g.globalAlpha = 1;
    }
  },
  // viven en los poros y las pestañas, comen sebo
  parpado(g, p) {
    const eat = p.cue('grasa', p.d * 0.6);
    g.save(); camera(g, ...path(p.t, [[0, 0.82, 540, 900], [p.cue('pestañas', 1.8), 1.0, 540, 1000], [eat, 2.1, 480, 985], [p.d, 2.35, 560, 975]]));
    lid(g, p.T, p.t);
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 120, y = lidY(x) + 18;
      for (const s of [-1, 1]) {
        const peck = Math.sin(p.T * 7 + i * 2 + s) * 5;
        mite(g, x + s * 15, y - 30 + peck, 96, Math.PI - s * 0.42, p.T, { walk: 0.7, seed: i * 3 + s });
      }
      const oil = seg(p.t, eat - 0.7 + hash(i) * 0.5, eat + 0.1 + hash(i) * 0.5);
      for (let k = 0; k < 6 && oil > 0; k++) {
        const px = x + (hash(i * 11 + k) - 0.5) * 110, py = y - 8 + (hash(i * 13 + k) - 0.5) * 50 - Math.sin(p.T * 3 + k) * 4;
        const r = (6 + hash(i * 17 + k) * 11) * back(oil);
        glow(g, px, py, r * 2.2, 'rgba(255,200,40,0.55)');
        circle(g, px, py, r, '#ffc424'); circle(g, px - r * 0.32, py - r * 0.35, r * 0.3, '#fff3b0');
      }
    }
    g.restore();
  },
  // de día quietos, de noche salen a buscar pareja
  noche(g, p) {
    const dark = seg(p.t, p.cue('noche', 2.2) - 0.4, p.cue('noche', 2.2) + 0.5);
    const meet = p.cue('pareja', p.d - 0.8);
    g.save(); camera(g, ...path(p.t, [[0, 1.0, 540, 960], [meet - 0.7, 1.2, 560, 960], [p.d, 2.0, 580, 900]]));
    poreField(g, p.T, 'dia');
    g.save(); g.globalAlpha = dark; poreField(g, p.T, 'noche'); g.restore();
    hair(g, 640, 1010, 760, -2.45, p.T, 99, '#b98a48', 30);
    const come = seg(p.t, p.cue('noche', 2.2), meet);
    const wake = seg(p.t, p.cue('noche', 2.2) - 0.2, p.cue('noche', 2.2) + 0.6);
    mite(g, lerp(210, 505, come), lerp(1420, 880, come), 230, lerp(0.25, 0.86, come), p.T, { walk: wake, seed: 1 });
    mite(g, lerp(950, 590, come), lerp(520, 928, come), 220, lerp(3.9, 4.0, come), p.T, { walk: wake, seed: 2 });
    crawlers(g, p.T, p.t, POPS.slice(0, 5).map((m) => ({ ...m, len: m.len * 0.7 })), p.cue('noche', 2.2));
    const love = out((p.t - meet) / 0.8);
    if (love > 0) for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + p.T, r = 90 + love * 80 + noise(p.T * 2, i) * 20;
      glow(g, 545 + Math.cos(a) * r, 905 + Math.sin(a) * r, 26, 'rgba(255,150,200,0.9)', love);
    }
    g.restore();
    vignette(g, `rgba(12,6,40,${0.45 + 0.3 * dark})`);
  },
  // el mito: sin ano, acumulan desechos
  mito(g, p) {
    const fill = seg(p.t, p.cue('desechos', 3.0) - 1.2, p.d - 0.2);
    g.save(); camera(g, ...path(p.t, [[0, 1.0, 540, 960], [p.d, 1.28, 540, 990]]));
    poreField(g, p.T, 'dia'); g.restore();
    vignette(g, 'rgba(20,5,4,0.8)');
    const shake = fill > 0.8 ? Math.sin(p.T * 60) * 7 * (fill - 0.8) * 5 : 0;
    mite(g, 540 + shake, 1000 + Math.sin(p.T * 1.8) * 12, 720 * (1 + fill * 0.04), noise(p.T * 0.5) * 0.05, p.T, { waste: fill, walk: 0.8 });
    for (let i = 0; i < 12 && fill > 0; i++) {
      const u = (p.T * 0.7 + hash(i)) % 1;
      circle(g, 540 + (hash(i + 4) - 0.5) * 110, 860 + u * 420, (4 + hash(i + 9) * 8) * fill * Math.sin(u * Math.PI), '#5a3412');
    }
    tag(g, '¿sin ano?', 540, 520, back((p.t - p.cue('ano', 2.4)) / 0.45), '#ff7b8e', '#2a0a10', 62);
  },
  // 2022: se lee su genoma
  genoma(g, p) {
    const found = p.cue('tienen', p.d * 0.7);
    g.save(); camera(g, ...path(p.t, [[0, 1.2, 540, 990], [found - 0.5, 1.0, 540, 960], [found + 0.5, 1.9, 540, 1220], [p.d, 2.1, 540, 1230]]));
    g.save(); poreField(g, p.T, 'dia'); g.restore();
    glow(g, 540, 1000, 700, 'rgba(255,255,255,0.28)');
    mite(g, 540, 1000 + Math.sin(p.T * 1.8) * 8, 660, 0, p.T, { waste: 1 - seg(p.t, 0.2, 1.6), walk: 0.6 });
    // doble hélice que barre al ácaro
    const start = p.cue('genoma', 1.8) - 0.9;
    const sweep = clamp((p.t - start) / 2.4);
    if (sweep > 0 && sweep < 1) {
      const y = lerp(560, 1360, smooth(sweep));
      glow(g, 540, y, 420, 'rgba(140,220,255,0.45)', Math.sin(sweep * Math.PI));
      for (let i = 0; i < 26; i++) {
        const x = 40 + i * 40, a = i * 0.5 + p.T * 5, y1 = y + Math.sin(a) * 88, y2 = y - Math.sin(a) * 88, front = Math.cos(a) > 0;
        g.strokeStyle = 'rgba(210,240,255,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2); g.stroke();
        circle(g, x, front ? y2 : y1, 11, '#8fb8e8'); circle(g, x, front ? y1 : y2, 17, '#eaf8ff');
      }
    }
    const hit = out((p.t - found) / 0.5);
    if (hit > 0) {
      glow(g, 540, 1262, 90 + Math.sin(p.T * 7) * 18, 'rgba(110,255,150,0.95)', hit);
      circle(g, 540, 1262, 11 * back((p.t - found) / 0.4), '#d6ffe0');
      for (let k = 0; k < 2; k++) {
        const u = ((p.T * 0.9 + k * 0.5) % 1);
        g.strokeStyle = `rgba(130,255,170,${(1 - u) * hit})`; g.lineWidth = 5; g.beginPath(); g.arc(540, 1262, 20 + u * 90, 0, TAU); g.stroke();
      }
    }
    g.restore();
    tag(g, '2022', 540, 520, back((p.t - p.cue('veintidós', 0.8)) / 0.45), '#6fd3ff', '#08202f', 96);
    tag(g, 'sí tienen ✓', 540, 1560, back((p.t - found - 0.2) / 0.45), '#7dffb0', '#10231a', 62);
  },
  // de madre a hijo
  madre(g, p) {
    sky(g, p.T, '#2a1006', '#7a3306', 'rgba(255,160,50,0.75)');
    for (let i = 0; i < 16; i++) glow(g, hash(i) * W + noise(p.T * 0.5, i) * 40, hash(i + 5) * H - p.t * 18, 40 + hash(i + 9) * 90, 'rgba(255,200,110,0.4)', 0.5 + 0.5 * Math.sin(p.T * 2 + i));
    g.save(); camera(g, ...path(p.t, [[0, 1.0, 540, 960], [p.d, 1.18, 520, 940]]));
    const near = seg(p.t, 0, p.d) * 26, br = Math.sin(p.T * 2) * 5;
    // madre
    g.save(); g.translate(near, br);
    g.fillStyle = linear(g, 150, 600, 520, 1500, ['#8a4a28', '#4a2213']);
    g.beginPath(); g.moveTo(180, 1900); g.lineTo(230, 1160); g.bezierCurveTo(110, 1040, 130, 700, 340, 680);
    g.bezierCurveTo(450, 672, 500, 750, 500, 830); g.bezierCurveTo(500, 862, 560, 915, 545, 936); g.bezierCurveTo(535, 950, 505, 945, 505, 962);
    g.bezierCurveTo(530, 975, 500, 988, 514, 1005); g.bezierCurveTo(530, 1060, 470, 1080, 420, 1075); g.bezierCurveTo(420, 1160, 470, 1200, 560, 1260); g.lineTo(620, 1900); g.fill();
    g.fillStyle = '#1c0d12';
    g.beginPath(); g.moveTo(240, 1170); g.bezierCurveTo(60, 1100, 80, 640, 340, 650); g.bezierCurveTo(460, 655, 530, 740, 505, 815); g.bezierCurveTo(420, 740, 330, 760, 300, 850); g.bezierCurveTo(260, 960, 330, 1060, 240, 1170); g.fill();
    lashes(g, 440, 865, 0.8, 0, '#1c0a06');
    g.restore();
    // bebé y manta
    g.save(); g.translate(-near, -br * 0.6);
    g.fillStyle = linear(g, 560, 880, 780, 1180, ['#a45c36', '#6e341b']);
    g.beginPath(); g.moveTo(560, 995); g.bezierCurveTo(550, 975, 585, 962, 588, 945); g.bezierCurveTo(600, 850, 760, 840, 800, 940); g.bezierCurveTo(840, 1040, 760, 1140, 660, 1130); g.bezierCurveTo(600, 1126, 580, 1080, 590, 1052); g.bezierCurveTo(570, 1046, 596, 1032, 580, 1024); g.bezierCurveTo(566, 1018, 566, 1006, 560, 995); g.fill();
    g.fillStyle = '#2a120c'; g.beginPath(); g.ellipse(735, 905, 62, 34, 0.5, 0, TAU); g.fill();
    lashes(g, 640, 975, 0.55, 0, '#1c0a06');
    glow(g, 650, 1035, 40, 'rgba(255,120,100,0.5)');
    g.fillStyle = linear(g, 520, 1120, 900, 1560, ['#f0c9a2', '#b97a55']);
    g.beginPath(); g.ellipse(700, 1330, 215, 245, -0.5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(120,60,40,0.35)'; g.lineWidth = 9;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(540 + k * 40, 1190 + k * 70); g.quadraticCurveTo(710, 1290 + k * 80, 880 + k * 5, 1200 + k * 90); g.stroke(); }
    g.restore();
    // los puntos pasan de una cara a la otra
    const pass = p.cue('hijo', p.d * 0.6) - 0.8;
    for (let i = 0; i < 22; i++) {
      const u = seg(p.t, pass + i * 0.07, pass + i * 0.07 + 0.9);
      const x0 = 400 + (hash(i) - 0.3) * 120 + near, y0 = 935 + (hash(i + 31) - 0.5) * 100;
      const x1 = 650 + (hash(i + 2) - 0.5) * 100 - near, y1 = 1000 + (hash(i + 41) - 0.5) * 90;
      const x = lerp(x0, i % 2 ? x1 : x0, u), y = lerp(y0, i % 2 ? y1 : y0, u) - Math.sin(u * Math.PI) * (i % 2 ? 130 : 0);
      glow(g, x, y, 20 + Math.sin(p.T * 6 + i) * 8, 'rgba(255,225,150,0.95)');
      circle(g, x, y, 4, '#fff8e0');
    }
    // burbujas
    for (let i = 0; i < 9; i++) {
      const y = (1500 - ((p.T * (60 + hash(i) * 70) + hash(i + 3) * 900) % 1100)), x = 200 + hash(i + 7) * 700 + noise(p.T, i) * 40, r = 22 + hash(i + 11) * 45;
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
      circle(g, x, y, r, 'rgba(255,255,255,0.07)'); circle(g, x - r * 0.35, y - r * 0.4, r * 0.13, 'rgba(255,255,255,0.85)');
    }
    g.restore();
  },
  // demasiados: irritación
  irritar(g, p) {
    const hot = seg(p.t, p.cue('demasiados', 1.8) - 0.4, p.cue('irritar', 3.0) + 0.3);
    g.save(); camera(g, ...path(p.t, [[0, 2.0, 540, 940], [p.cue('demasiados', 1.8), 0.95, 540, 940], [p.d, 1.08, 540, 960]]));
    lid(g, p.T, p.t);
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 120, y = lidY(x) + 18;
      mite(g, x, y - 30, 90, Math.PI + noise(p.T * 2, i) * 0.2, p.T, { seed: i });
    }
    crawlers(g, p.T, p.t, POPS.map((m, i) => ({ ...m, y: 180 + hash(i + 70) * 600, len: 90 })), p.cue('demasiados', 1.8) - 0.5);
    for (let x = -100; x < 1200; x += 90) glow(g, x, lidY(x), 190, 'rgba(255,30,20,0.55)', hot * (0.75 + 0.25 * Math.sin(p.T * 7 + x)));
    g.restore();
    g.fillStyle = `rgba(255,20,20,${0.14 * hot * (1 + Math.sin(p.T * 7))})`; g.fillRect(0, 0, W, H);
  },
  // final: de la piel de vuelta a la cara (enlaza con el principio)
  vuelta(g, p) {
    const k = p.cue('invaden', 1.5);
    const a = seg(p.t, k - 0.2, k + 0.7);
    if (a < 1) {
      g.save(); camera(g, ...path(p.t, [[0, 1.3, 540, 960], [k + 0.7, 0.62, 540, 960]]));
      poreField(g, p.T, 'noche');
      crawlers(g, p.T, p.t + 3, POPS.slice(0, 7), 0);
      g.restore();
    }
    if (a > 0) {
      g.save(); g.globalAlpha = a;
      camera(g, ...path(p.t, [[k, 6.5, 505, 940], [p.d - 1.2, 1.05, 540, 955], [p.d, 0.98, 540, 960]]));
      nightRoom(g, p.T); sleeper(g, p.T, seg(p.t, k + 1.2, p.d - 1.5) * (1 - seg(p.t, p.d - 0.6, p.d)));
      g.restore();
    }
  },
};

export function tag(g, text, x, y, k, color, ink, size = 54) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(k, k);
  g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + size * 0.9, h = size * 1.55;
  g.shadowColor = color; g.shadowBlur = 36;
  g.fillStyle = ink; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * 0.28); g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = color; g.lineWidth = 3; g.stroke();
  g.fillStyle = color; g.fillText(text, 0, size * 0.05);
  g.restore();
}
