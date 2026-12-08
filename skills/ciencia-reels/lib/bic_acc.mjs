// Escenas de acción del vídeo del boli (v2): persona, corte de garganta, fábrica, manos, móvil.
import { W, H, TAU, clamp, lerp, smooth, out, back, hash, noise, FONT } from './kit.mjs';
import * as R from './resulta.mjs';

export const PIEL = ['#f2c3a0', '#e0a27a', '#b9744f'];

// curva suave que pasa por todos los puntos (Catmull-Rom)
export function spline(g, pts, closed = true) {
  const n = pts.length, P = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  g.moveTo(...P(0));
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}

// Mano estilizada con volumen. pose: 'pinza' (sujeta), 'dedo' (señala/pulsa), 'garra' (agarra el cuello).
export function mano(g, x, y, s, ang, pose = 'pinza', tono = PIEL, manga = '#3b4252') {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  // manga
  const m = g.createLinearGradient(-70, 0, 70, 0); m.addColorStop(0, '#20242e'); m.addColorStop(0.5, manga); m.addColorStop(1, '#20242e');
  g.fillStyle = m; g.beginPath(); g.roundRect(-75, 150, 150, 420, 30); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(-75, 150, 150, 14);
  const sk = g.createLinearGradient(-80, 0, 80, 0); sk.addColorStop(0, tono[2]); sk.addColorStop(0.45, tono[0]); sk.addColorStop(1, tono[1]);
  g.fillStyle = sk; g.strokeStyle = 'rgba(90,40,20,0.35)'; g.lineWidth = 3;
  // palma
  g.beginPath(); g.roundRect(-68, -40, 136, 200, 50); g.fill();
  const dedo = (dx, dy, len, a, w = 32) => {
    g.save(); g.translate(dx, dy); g.rotate(a); g.beginPath(); g.roundRect(-w / 2, -len, w, len + 10, w / 2); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.roundRect(-w / 2 + 6, -len + 6, w - 14, 18, 8); g.fill(); g.fillStyle = sk; g.restore();
  };
  if (pose === 'dedo') { dedo(-20, -30, 190, -0.05, 36); for (const [dx, a] of [[14, 0.3], [38, 0.5], [56, 0.7]]) dedo(dx, -10, 70, a + 1.6, 30); }
  else if (pose === 'garra') { for (const [dx, a] of [[-48, -0.5], [-16, -0.2], [16, 0.1], [46, 0.4]]) dedo(dx, -30, 120, a, 30); dedo(-70, 60, 90, -1.3, 34); }
  else { dedo(-30, -30, 150, 0.15, 34); dedo(10, -30, 130, 0.35, 30); dedo(-70, 50, 110, -0.9, 36); }
  g.restore();
}

// ---------- persona de perfil (mira a la derecha) ----------
const CARA = [[250, 1920], [245, 1400], [215, 1120], [160, 850], [210, 620], [360, 500], [540, 520], [635, 650], [650, 745],
  [745, 860], [690, 905], [705, 935], [672, 962], [705, 990], [668, 1075], [575, 1125], [585, 1260], [610, 1920]];
// recorrido del aire: nariz → faringe → tráquea → pulmones
const VIA = [[742, 870], [600, 870], [500, 905], [470, 1000], [500, 1120], [540, 1260], [548, 1500], [548, 1920]];
function enVia(u) {
  const L = []; let tot = 0;
  for (let i = 1; i < VIA.length; i++) { const d = Math.hypot(VIA[i][0] - VIA[i - 1][0], VIA[i][1] - VIA[i - 1][1]); L.push(d); tot += d; }
  let r = clamp(u) * tot;
  for (let i = 0; i < L.length; i++) { if (r <= L[i]) { const k = r / L[i]; return [lerp(VIA[i][0], VIA[i + 1][0], k), lerp(VIA[i][1], VIA[i + 1][1], k)]; } r -= L[i]; }
  return VIA.at(-1);
}

// estado: corte 0..1 (abre la garganta), tapa {u, hole}, bloqueo u (el aire se para ahí), ahogo 0..1, mastica 0..1
export function persona(g, T, { corte = 0, tapaU = null, agujero = false, ahogo = 0, mastica = 0, respira = 1, piensa = 0 } = {}) {
  const shake = ahogo * Math.sin(T * 40) * 6;
  g.save(); g.translate(shake, 0);
  const tono = ahogo > 0 ? PIEL.map((c) => `color-mix(in srgb, ${c} ${Math.round(100 - ahogo * 55)}%, #6a4cc9)`) : PIEL;
  // cuerpo/hombros
  const ropa = g.createLinearGradient(0, 1500, 0, 1920); ropa.addColorStop(0, '#3554a8'); ropa.addColorStop(1, '#1d2f66');
  const resp = Math.sin(T * 2.4) * 10 * respira * (1 - ahogo);
  g.fillStyle = ropa; g.beginPath(); g.moveTo(40, 1920); g.quadraticCurveTo(120, 1560 - resp, 330, 1540 - resp); g.lineTo(640, 1540 - resp); g.quadraticCurveTo(880, 1570 - resp, 960, 1920); g.fill();
  // cabeza
  const sk = g.createLinearGradient(150, 0, 760, 0); sk.addColorStop(0, tono[2]); sk.addColorStop(0.4, tono[1]); sk.addColorStop(0.8, tono[0]);
  g.fillStyle = sk; g.beginPath(); spline(g, CARA, false); g.lineTo(250, 1920); g.fill();
  // volumen: sombra hacia la nuca y luz cálida de contorno en el perfil (como el contraluz del 3D)
  g.save(); g.beginPath(); spline(g, CARA, false); g.lineTo(250, 1920); g.clip();
  const sh = g.createLinearGradient(160, 0, 520, 0); sh.addColorStop(0, 'rgba(40,10,0,0.45)'); sh.addColorStop(1, 'rgba(40,10,0,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
  const hl = g.createRadialGradient(560, 640, 20, 560, 640, 260); hl.addColorStop(0, 'rgba(255,240,220,0.35)'); hl.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = hl; g.fillRect(0, 0, W, H);
  const cuello = g.createLinearGradient(0, 1020, 0, 1300); cuello.addColorStop(0, 'rgba(60,20,0,0)'); cuello.addColorStop(0.4, 'rgba(60,20,0,0.38)'); cuello.addColorStop(1, 'rgba(60,20,0,0)'); g.fillStyle = cuello; g.fillRect(0, 1020, W, 280);
  g.restore();
  g.save(); g.strokeStyle = 'rgba(255,190,120,0.75)'; g.lineWidth = 7; g.shadowColor = '#ffb066'; g.shadowBlur = 25;
  g.beginPath(); spline(g, CARA.slice(6, 16), false); g.stroke(); g.restore();
  // pelo
  g.fillStyle = '#2b1d16'; g.beginPath(); spline(g, [[160, 880], [150, 700], [215, 560], [360, 470], [540, 480], [620, 560], [560, 590], [400, 580], [300, 640], [240, 760], [230, 880]], true); g.fill();
  // oreja
  g.fillStyle = tono[1]; g.beginPath(); g.ellipse(330, 820, 48, 72, 0.15, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(120,50,30,0.5)'; g.lineWidth = 6; g.beginPath(); g.ellipse(334, 822, 26, 46, 0.15, -1.2, 2.2); g.stroke();
  // ojo
  const ab = 1 + ahogo * 0.6;
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(580, 730, 30, 19 * ab, 0, 0, TAU); g.fill();
  g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(593 + ahogo * 4, 730, 12 / ab, 0, TAU); g.fill();
  g.strokeStyle = '#2b1d16'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(545, 690 - ahogo * 22); g.quadraticCurveTo(585, 670 - ahogo * 30, 625, 688 - ahogo * 10); g.stroke();
  // boca (mandíbula que mastica)
  const jaw = mastica * Math.abs(Math.sin(T * 9)) * 12 + ahogo * 18;
  g.fillStyle = '#7a2b2b'; g.beginPath(); g.ellipse(690, 963 + jaw / 2, 18, 4 + jaw / 2, 0, 0, TAU); g.fill();
  // pensando
  if (piensa > 0) {
    g.globalAlpha = piensa;
    for (const [x, y, r] of [[760, 640, 16], [810, 580, 26]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y + Math.sin(T * 3 + x) * 4, r, 0, TAU); g.fill(); }
    g.beginPath(); g.ellipse(900, 470 + Math.sin(T * 2) * 6, 120, 85, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a1d24'; g.font = `800 90px ${FONT}`; g.textAlign = 'center'; g.fillText('?', 900, 500 + Math.sin(T * 2) * 6);
    g.globalAlpha = 1;
  }
  // corte de la garganta: se abre por dentro
  if (corte > 0) {
    g.save(); g.beginPath(); spline(g, CARA, false); g.lineTo(250, 1920); g.clip();
    g.globalAlpha = corte;
    const carne = g.createLinearGradient(300, 0, 700, 0); carne.addColorStop(0, '#9c3d48'); carne.addColorStop(0.5, '#e7909a'); carne.addColorStop(1, '#b4505c');
    g.fillStyle = carne; g.beginPath(); spline(g, [[420, 840], [700, 850], [760, 880], [700, 1000], [620, 1130], [630, 1920], [380, 1920], [400, 1200], [400, 950]], true); g.fill();
    // conductos
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#3a1219'; g.lineWidth = 70; g.beginPath(); spline(g, VIA, false); g.stroke();
    g.strokeStyle = '#5a1f2c'; g.lineWidth = 40; g.beginPath(); spline(g, [[470, 1000], [455, 1200], [450, 1920]], false); g.stroke(); // esófago
    // anillos de la tráquea
    g.strokeStyle = 'rgba(255,225,230,0.55)'; g.lineWidth = 8;
    for (let y = 1190; y < 1920; y += 58) { const x = lerp(530, 548, clamp((y - 1190) / 300)); g.beginPath(); g.moveTo(x - 36, y); g.quadraticCurveTo(x, y + 14, x + 36, y); g.stroke(); }
    // borde del corte
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.setLineDash([16, 12]);
    g.beginPath(); spline(g, [[420, 840], [700, 850], [760, 880], [700, 1000], [620, 1130], [630, 1920], [380, 1920], [400, 1200], [400, 950]], true); g.stroke(); g.setLineDash([]);
    // aire
    const block = tapaU != null && !agujero ? tapaU : 2;
    for (let i = 0; i < 46; i++) {
      let u = (T * 0.22 * respira + i / 46) % 1;
      if (u > block - 0.02) u = block - 0.02 - (i % 6) * 0.012; // se amontona encima de la tapa
      const [x, y] = enVia(u);
      const near = tapaU != null && agujero ? Math.exp(-((u - tapaU) ** 2) / 0.002) : 0;
      g.fillStyle = `rgba(150,240,255,${0.85 - 0.4 * hash(i)})`;
      g.beginPath(); g.arc(x + (hash(i + 3) - 0.5) * 34 * (1 - near), y, 7, 0, TAU); g.fill();
    }
    // tapa dentro
    if (tapaU != null) {
      const [x, y] = enVia(tapaU);
      R_tapaMini(g, x, y, agujero, ahogo > 0 && !agujero);
    }
    g.globalAlpha = 1; g.restore();
  }
  g.restore();
}
// tapa vista en el corte (pequeña, vertical)
function R_tapaMini(g, x, y, hole, alarma) {
  g.save(); g.translate(x, y);
  const c = alarma ? '#ff5a5a' : '#2a5ff0';
  const gr = g.createLinearGradient(-36, 0, 36, 0); gr.addColorStop(0, '#0d2f8f'); gr.addColorStop(0.5, c); gr.addColorStop(1, '#0d2f8f');
  g.fillStyle = gr; g.beginPath(); g.roundRect(-36, -55, 72, 110, 18); g.fill();
  if (hole) { g.fillStyle = '#0b0d12'; g.fillRect(-7, -55, 14, 110); }
  g.restore();
}

// ---------- fábrica: cinta con tapas y taladro ----------
export function fabrica(g, T, golpe, tapaFn) {
  const y = 1180;
  g.fillStyle = '#2a2f3a'; g.fillRect(0, y + 120, W, 60);
  for (let x = -((T * 220) % 120); x < W + 120; x += 120) { g.fillStyle = '#4a5160'; g.beginPath(); g.arc(x, y + 150, 26, 0, TAU); g.fill(); g.strokeStyle = '#1b1e25'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 150); g.lineTo(x + Math.cos(T * 9) * 24, y + 150 + Math.sin(T * 9) * 24); g.stroke(); }
  // tapas avanzando; las que pasan bajo el taladro (x>540) ya tienen agujero
  for (let i = 0; i < 6; i++) {
    const x = ((T * 220 + i * 260) % 1560) - 240;
    tapaFn(g, x, y + 20, 0.62, { hole: x > 560 && golpe > 0, ang: -Math.PI / 2 + 0.0 });
  }
  // taladro
  const baja = golpe > 0 ? Math.sin(Math.PI * clamp(golpe)) : 0;
  g.fillStyle = '#5b6372'; g.fillRect(480, 300, 120, 460 + baja * 260);
  g.fillStyle = '#c7ccd6'; g.beginPath(); g.moveTo(520, 760 + baja * 260); g.lineTo(560, 760 + baja * 260); g.lineTo(540, 840 + baja * 260); g.fill();
  g.fillStyle = '#ffcf4a'; g.fillRect(470, 420, 140, 40);
  if (baja > 0.7) for (let i = 0; i < 14; i++) { const a = hash(i) * TAU, r = 30 + hash(i + 1) * 120 * baja; g.fillStyle = `rgba(255,${180 + 60 * hash(i + 2)},80,${baja})`; g.beginPath(); g.arc(540 + Math.cos(a) * r, 1120 + Math.sin(a) * r * 0.5, 5, 0, TAU); g.fill(); }
}

// ---------- sello ----------
export function sello(g, k, texto) {
  const caer = out(clamp(k * 2.5)), sh = k < 0.5 ? Math.sin(k * 60) * (0.5 - k) * 20 : 0;
  g.save(); g.translate(540 + sh, lerp(-300, 1020, caer));
  g.rotate(-0.12); g.strokeStyle = '#ff4d5a'; g.lineWidth = 12; g.strokeRect(-330, -95, 660, 190);
  g.fillStyle = '#ff4d5a'; g.font = `900 120px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 0, 6);
  g.restore();
}

// ---------- medidor de aire ----------
export function medidor(g, x, y, v, max = 10) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#1b1f28'; g.beginPath(); g.arc(0, 0, 190, 0, TAU); g.fill();
  g.strokeStyle = '#3a4150'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 190, 0, TAU); g.stroke();
  for (let i = 0; i <= max; i++) { const a = Math.PI * 0.75 + (i / max) * Math.PI * 1.5; g.strokeStyle = i === 8 ? '#5fe6e0' : '#9aa3b2'; g.lineWidth = i === 8 ? 8 : 4; g.beginPath(); g.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); g.lineTo(Math.cos(a) * 172, Math.sin(a) * 172); g.stroke(); }
  const a = Math.PI * 0.75 + clamp(v / max) * Math.PI * 1.5;
  g.strokeStyle = '#ff5a5a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 140, Math.sin(a) * 140); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill();
  g.font = `800 64px ${FONT}`; g.textAlign = 'center'; g.fillText(v.toFixed(1).replace('.', ','), 0, 110);
  g.font = `700 24px ${FONT}`; g.fillStyle = '#5fe6e0'; g.fillText('L / MIN', 0, 146);
  g.restore();
}

// ---------- papel y escritura ----------
export function papel(g, T, prog) {
  g.save(); g.translate(540, 1300); g.rotate(-0.08);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-380, -300, 780, 620);
  g.fillStyle = '#f5f1e8'; g.fillRect(-400, -320, 780, 620);
  g.strokeStyle = 'rgba(80,120,200,0.25)'; g.lineWidth = 3; for (let y = -260; y < 300; y += 60) { g.beginPath(); g.moveTo(-400, y); g.lineTo(380, y); g.stroke(); }
  // garabato que se escribe
  g.strokeStyle = '#1d47d6'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
  const n = Math.floor(prog * 220); let px = 0, py = 0;
  for (let i = 0; i <= n; i++) { const t = i / 220, line = Math.floor(t * 4); px = -340 + ((t * 4) % 1) * 640 + Math.sin(i * 0.9) * 10; py = -200 + line * 120 + Math.sin(i * 1.7) * 22; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke(); g.restore();
  // posición de la punta en coordenadas de pantalla
  const c = Math.cos(-0.08), s = Math.sin(-0.08);
  return [540 + px * c - py * s, 1300 + px * s + py * c];
}

// ---------- móvil ----------
export function movil(g, x, y, s, pinta) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.roundRect(-300, -600, 620, 1220, 90); g.fill();
  g.fillStyle = '#0c0d10'; g.beginPath(); g.roundRect(-310, -620, 620, 1240, 90); g.fill();
  g.strokeStyle = '#3b3f4a'; g.lineWidth = 8; g.stroke();
  g.save(); g.beginPath(); g.roundRect(-285, -595, 570, 1190, 70); g.clip(); g.translate(-285, -595); pinta(g); g.restore();
  g.fillStyle = '#000'; g.beginPath(); g.roundRect(-70, -580, 140, 40, 20); g.fill();
  g.restore();
}
