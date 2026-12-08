// Vídeo de prueba estilo @resultaaquee: ¿por qué la tapa del boli BIC tiene un agujero?
import { W, H, TAU, clamp, lerp, smooth, out, back, hash, noise, FONT } from './kit.mjs';
import * as R from './resulta.mjs';
import { persona, mano, fabrica, sello, medidor, papel, movil } from './bic_acc.mjs';

const AZUL = ['#0d2f8f', '#2a5ff0', '#7fa6ff'];
const cueK = (p, w, fb, dur = 0.35) => clamp((p.t - p.cue(w, fb)) / dur);

// Tapa en 3D (vista lateral). tint 0..1 = coral; hole = dibujar el agujero de arriba.
function tapa(g, x, y, s, { tint = 0, ang = 0, hole = true, open = 1 } = {}) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  const w = 100, h = 300;
  // sombra de contacto
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(14, h / 2 + 30, 70, 14, 0, 0, 7); g.fill();
  const c0 = R.tinte(AZUL[0], tint), c1 = R.tinte(AZUL[1], tint), c2 = R.tinte(AZUL[2], tint);
  const body = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  body.addColorStop(0, c0); body.addColorStop(0.35, c1); body.addColorStop(0.55, c2); body.addColorStop(0.75, c1); body.addColorStop(1, c0);
  g.fillStyle = body; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, [42, 42, 10, 10]); g.fill();
  // anillo inferior
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-w / 2, h / 2 - 26, w, 8);
  // tapa superior (elipse) con agujero
  g.fillStyle = c2; g.beginPath(); g.ellipse(0, -h / 2 + 18, w / 2 - 6, 16, 0, 0, 7); g.fill();
  if (hole) { g.fillStyle = '#050608'; g.beginPath(); g.ellipse(0, -h / 2 + 18, 11 * open, 5 * open, 0, 0, 7); g.fill(); }
  // clip
  const clip = g.createLinearGradient(w / 2, 0, w / 2 + 30, 0); clip.addColorStop(0, c0); clip.addColorStop(1, c2);
  g.fillStyle = clip; g.beginPath(); g.roundRect(w / 2 - 6, -h / 2 + 30, 26, 200, 10); g.fill();
  g.fillStyle = c0; g.beginPath(); g.ellipse(w / 2 + 7, -h / 2 + 228, 15, 10, 0, 0, 7); g.fill();
  // brillo
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-w / 2 + 22, -h / 2 + 40, 7, h - 80);
  g.restore();
}

// Cuerpo hexagonal transparente con su tubo de tinta. xray 0..1 = se ve el interior en cian.
function cuerpo(g, x, y, s, { ang = 0, xray = 0, tinta = 1, flecha = 0, T = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  const w = 92, h = 820;
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(18, h / 2 + 40, 80, 16, 0, 0, 7); g.fill();
  // punta
  g.fillStyle = '#c9ccd2'; g.beginPath(); g.moveTo(-26, -h / 2); g.lineTo(26, -h / 2); g.lineTo(6, -h / 2 - 90); g.lineTo(-6, -h / 2 - 90); g.fill();
  g.fillStyle = '#e8eaee'; g.beginPath(); g.arc(0, -h / 2 - 92, 6, 0, 7); g.fill();
  // tubo de tinta
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(-11, -h / 2 + 10, 22, h - 60);
  g.fillStyle = '#1d47d6'; g.fillRect(-9, -h / 2 + 12 + (1 - tinta) * (h - 70), 18, (h - 70) * tinta);
  // facetas del hexágono
  const facet = (x0, x1, a) => { g.fillStyle = `rgba(200,220,255,${a})`; g.fillRect(x0, -h / 2, x1 - x0, h); };
  facet(-w / 2, -w / 6, 0.16); facet(-w / 6, w / 6, 0.07); facet(w / 6, w / 2, 0.2);
  g.strokeStyle = `rgba(230,240,255,${0.5 + xray * 0.4})`; g.lineWidth = 2.5;
  for (const xx of [-w / 2, -w / 6, w / 6, w / 2]) { g.beginPath(); g.moveTo(xx, -h / 2); g.lineTo(xx, h / 2); g.stroke(); }
  if (xray > 0) { g.fillStyle = `rgba(95,230,224,${0.18 * xray})`; g.fillRect(-w / 2, -h / 2, w, h); }
  // tapón del final
  g.fillStyle = '#1f4fd8'; g.beginPath(); g.roundRect(-w / 2 + 6, h / 2, w - 12, 36, 6); g.fill();
  // agujerito lateral
  g.fillStyle = '#050608'; g.beginPath(); g.ellipse(-w / 6 + 14, -40, 7, 9, 0, 0, 7); g.fill();
  // flujo de aire por el agujerito
  if (flecha > 0) for (let i = 0; i < 8; i++) {
    const k = ((T * 0.9 + i / 8) % 1);
    g.fillStyle = `rgba(95,230,224,${(1 - k) * flecha})`;
    g.beginPath(); g.arc(-w / 6 + 14 - 160 + k * 160, -40 + Math.sin(i * 2 + T * 3) * 18 * (1 - k), 6, 0, 7); g.fill();
  }
  g.restore();
}

// Corte de la tráquea con partículas de aire que suben.
function traquea(g, T, { bloqueo = 0, agujero = false, flujo = 1, tapaY = 0, tint = 1 } = {}) {
  const x0 = 330, x1 = 750, top = 260, bot = 1700;
  const pared = g.createLinearGradient(x0 - 80, 0, x1 + 80, 0);
  pared.addColorStop(0, '#5a1f2c'); pared.addColorStop(0.12, '#c4606f'); pared.addColorStop(0.88, '#c4606f'); pared.addColorStop(1, '#5a1f2c');
  g.fillStyle = pared; g.fillRect(x0 - 80, top, x1 - x0 + 160, bot - top);
  g.fillStyle = '#1a0d14'; g.fillRect(x0, top, x1 - x0, bot - top);
  // anillos de cartílago
  g.strokeStyle = 'rgba(255,220,225,0.35)'; g.lineWidth = 10;
  for (let y = top + 40; y < bot; y += 110) { g.beginPath(); g.moveTo(x0 - 70, y); g.quadraticCurveTo(540, y + 30, x1 + 70, y); g.stroke(); }
  // tapa atascada (vista desde arriba en corte)
  const cy = tapaY;
  if (tapaY) {
    g.save(); g.translate(540, cy);
    g.fillStyle = R.tinte('#2a5ff0', tint); g.beginPath(); g.roundRect(-210, -60, 420, 120, 30); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(-190, -48, 380, 10);
    if (agujero) { g.fillStyle = '#050608'; g.fillRect(-22, -60, 44, 120); }
    g.restore();
  }
  // partículas de aire
  for (let i = 0; i < 60; i++) {
    const lane = x0 + 30 + hash(i) * (x1 - x0 - 60);
    let y = bot - ((T * (150 + hash(i + 4) * 90) * flujo + hash(i + 8) * (bot - top)) % (bot - top));
    let x = lane;
    if (tapaY) {
      if (agujero) { if (y < cy + 200 && y > cy - 200) x = lerp(lane, 540 + (lane - 540) * 0.08, 1 - Math.abs(y - cy) / 200); }
      else if (y < cy + 70) continue; // nada pasa por encima
    }
    g.fillStyle = `rgba(150,240,255,${0.5 + 0.4 * hash(i + 1)})`; g.beginPath(); g.arc(x, y, 7 + hash(i + 2) * 5, 0, 7); g.fill();
  }
  return { x0, x1 };
}


const cut = (p, w, fb) => p.t >= p.cue(w, fb);
// boli completo (cuerpo + tapa) apuntando con la punta hacia (tx, ty)
function boli(g, tx, ty, s, a, { capa = true, xray = 0, flecha = 0, T = 0, tinta = 1 } = {}) {
  const cx = tx - 502 * s * Math.sin(a), cy = ty + 502 * s * Math.cos(a);
  cuerpo(g, cx, cy, s, { ang: a, xray, flecha, T, tinta });
  if (capa) { const off = 555 * s; tapa(g, cx + Math.sin(a) * off, cy - Math.cos(a) * off, s * 0.9, { ang: a }); }
}
const pulso = (g, k, color = '255,60,60') => { if (k <= 0) return; const v = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); v.addColorStop(0, `rgba(${color},0)`); v.addColorStop(1, `rgba(${color},${k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
function rebobinar(g, k, T) { if (k <= 0) return; g.save(); g.globalAlpha = k; for (let i = 0; i < 9; i++) { const y = (hash(i) * H + T * 2400) % H; g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y, W, 6 + hash(i + 1) * 20); } g.fillStyle = '#fff'; g.font = `900 110px ${FONT}`; g.textAlign = 'center'; g.fillText('◀◀', 540, 1650); g.restore(); }

const ANIMS = {
  // 1. una mano sujeta el boli; en "agujero" zoom rápido a la tapa
  bic_gancho(g, p) {
    R.fondo(g, p.T, { glowY: 900 });
    const zoomK = cueK(p, 'agujero', 1.6, 0.3), a = 0.5 + Math.sin(p.t * 1.6) * 0.05;
    const tx = 700 + Math.sin(p.t * 2) * 12, ty = 760, s = 1;
    const cx = tx - 502 * s * Math.sin(a), cy = ty + 502 * s * Math.cos(a), hx = cx + 687 * Math.sin(a), hy = cy - 687 * Math.cos(a);
    R.zoomRapido(g, zoomK, (c) => {
      boli(c, tx, ty, s, a);
      mano(c, cx - 30, cy + 170, 0.95, 0.45, 'pinza');
    }, 1, 2.4, hx, hy);
    if (zoomK >= 1) { const k = cueK(p, 'agujero', 1.6, 0.6); g.strokeStyle = '#ffc94a'; g.lineWidth = 8; g.shadowColor = '#ffc94a'; g.shadowBlur = 24; g.beginPath(); g.arc(hx, hy, 110 * back(k), -1.6, -1.6 + 6.3 * out(k)); g.stroke(); g.shadowBlur = 0; }
    g.globalAlpha = 1 - out(p.t / 0.4); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  },
  // 2. "¿fallo?" tachado → fábrica que lo taladra a propósito
  bic_no(g, p) {
    R.fondo(g, p.T);
    if (!cut(p, 'fábrica', 1.2)) {
      tapa(g, 540, 1050, 2.2, { ang: -0.1 + Math.sin(p.t * 3) * 0.05 });
      const k = clamp(p.t / 0.5);
      g.save(); g.translate(540, 780); g.rotate(-0.08); g.globalAlpha = k; g.fillStyle = '#ff5a5a'; g.font = `900 110px ${FONT}`; g.textAlign = 'center'; g.fillText('¿FALLO?', 0, 0);
      g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.moveTo(-270, -30); g.lineTo(-270 + 540 * clamp((p.t - 0.4) / 0.3), -30); g.stroke(); g.restore();
      return;
    }
    const k = clamp((p.t - p.cue('fábrica', 1.2)) / 0.35);
    R.entraConEstela(g, k, (c) => fabrica(c, p.T, cueK(p, 'propósito', 2.2, 0.6), tapa), 'der');
    R.etiqueta(g, 'Taladro', 820, 520, 610, 640, cueK(p, 'propósito', 2.2));
  },
  // 3. persona que muerde la tapa pensando y se la traga
  bic_traga(g, p) {
    R.fondo(g, p.T, { glowY: 800 });
    const tr = cueK(p, 'traga', 3, 0.7), m = cut(p, 'muerde', 0.4) ? 1 : 0;
    R.entraConEstela(g, clamp(p.t / 0.35), (c) => {
      persona(c, p.T, { mastica: m * (1 - tr), piensa: clamp((p.t - p.cue('piensa', 1.5)) / 0.3) * (1 - tr) });
      if (tr < 1) {
        const x = lerp(800, 690, out(tr)), sc = lerp(0.55, 0.25, tr);
        tapa(c, x + Math.sin(p.T * 9) * 4 * m * (1 - tr), 963, sc, { ang: Math.PI / 2 + Math.sin(p.T * 9) * 0.06 });
      }
    }, 'izq');
    if (tr > 0.8) { // trago: la garganta se hincha
      g.fillStyle = `rgba(255,255,255,${(1 - tr) * 3})`; g.beginPath(); g.ellipse(600, 1180, 60, 40, 0, 0, TAU); g.fill();
    }
    R.etiqueta(g, '¡Glup!', 860, 1120, 620, 1180, cueK(p, 'traga', 3));
  },
  // 4. corte de la garganta: la tapa baja, se atasca, el aire se para y se ahoga
  bic_traquea(g, p) {
    R.fondo(g, p.T, { calido: false });
    const corte = clamp(p.t / 0.6), baja = clamp((p.t - 0.4) / 1.3), u = lerp(0.15, 0.62, out(baja));
    const nopasa = cueK(p, 'pasa', 2.5, 0.4), ahogo = cueK(p, 'respirar', 3.5, 0.8);
    persona(g, p.T, { corte, tapaU: u, agujero: false, ahogo: Math.max(ahogo, nopasa * 0.3), respira: 1 - nopasa });
    if (ahogo > 0) { mano(g, 780 + Math.sin(p.T * 30) * 6, 1330, 0.8, -0.9, 'garra'); mano(g, 300 + Math.sin(p.T * 27) * 6, 1360, 0.8, 0.9, 'garra'); }
    R.etiqueta(g, 'Tráquea', 860, 1420, 560, 1450, cueK(p, 'tráquea', 1));
    R.etiqueta(g, 'Tapa', 860, 1180, 575, 1230, clamp((p.t - 1.6) / 0.3));
    pulso(g, ahogo * (0.35 + 0.15 * Math.sin(p.T * 8)));
  },
  // 5. rebobina, cambia a tapa con agujero: el aire pasa y vuelve a respirar
  bic_aire(g, p) {
    R.fondo(g, p.T, { calido: false });
    const rw = clamp(1 - p.t / 0.6), hole = cut(p, 'agujero', 1.2), flujo = cueK(p, 'sigue', 2, 0.6);
    persona(g, p.T, { corte: 1, tapaU: 0.62, agujero: hole, ahogo: hole ? 0 : 0.6 * rw, respira: hole ? 1 : 0.2 });
    rebobinar(g, rw, p.T);
    if (hole) { const k = cueK(p, 'agujero', 1.2, 0.4); R.etiqueta(g, 'Agujero', 860, 1180, 575, 1230, k); }
    if (flujo > 0) { g.save(); g.globalAlpha = flujo; g.fillStyle = '#4ade80'; g.font = `900 120px ${FONT}`; g.textAlign = 'center'; g.fillText('✓', 860, 760); g.restore(); }
    pulso(g, flujo * 0.25, '74,222,128');
  },
  // 6. sello ISO y medidor de aire con la tapa
  bic_norma(g, p) {
    R.fondo(g, p.T);
    const s = cueK(p, 'iso', 1, 1.0), m = p.t > p.cue('agujero', 3.5);
    if (!m) {
      g.fillStyle = '#f5f1e8'; g.save(); g.translate(540, 1050); g.rotate(0.05); g.fillRect(-400, -420, 800, 840);
      g.fillStyle = '#c9c2b0'; for (let i = 0; i < 9; i++) g.fillRect(-330, -330 + i * 80, 560 + hash(i) * 100, 22); g.restore();
      sello(g, s, 'ISO 11540');
      return;
    }
    const k = clamp((p.t - p.cue('agujero', 3.5)) / 0.35), v = 8 * cueK(p, 'ocho', 5, 1.2);
    R.entraConEstela(g, k, (c) => {
      // tubo con la tapa dentro y aire cruzando
      c.fillStyle = '#2a2f3a'; c.fillRect(0, 1180, W, 170); c.fillStyle = '#12151b'; c.fillRect(0, 1205, W, 120);
      tapa(c, 540, 1265, 0.55, { ang: Math.PI / 2 });
      for (let i = 0; i < 30; i++) { const x = ((p.T * 300 * (0.3 + v / 8) + i * 47) % (W + 100)) - 50, y = 1265 + (Math.abs(x - 540) < 120 ? 0 : (hash(i) - 0.5) * 90); c.fillStyle = 'rgba(150,240,255,0.8)'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
      medidor(c, 540, 820, v);
    }, 'abajo');
  },
  // 7. tapa ancha que rebota en la garganta + calibre
  bic_ancha(g, p) {
    R.fondo(g, p.T);
    // garganta vista desde arriba
    g.fillStyle = '#c4606f'; g.beginPath(); g.ellipse(540, 1450, 330, 110, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a0d14'; g.beginPath(); g.ellipse(540, 1450, 170, 56, 0, 0, TAU); g.fill();
    const w = 1 + cueK(p, 'ancha', 1.2, 0.6) * 1.2, ciclo = (p.t * 1.4) % 1, rebote = Math.abs(Math.sin(ciclo * Math.PI));
    const y = 1290 - rebote * 360;
    g.save(); g.translate(540, y); g.scale(w, 1); g.translate(-540, -y); tapa(g, 540, y, 0.9, { ang: Math.PI }); g.restore();
    if (rebote < 0.15) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 5; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(540 + d * 200, 1380); g.lineTo(540 + d * 260, 1340); g.stroke(); } }
    const mm = cueK(p, 'dieciséis', 2.5, 0.8);
    if (mm > 0) {
      const half = 45 * w * 0.9 + 10;
      g.strokeStyle = '#5fe6e0'; g.lineWidth = 6; g.globalAlpha = mm;
      g.beginPath(); g.moveTo(540 - half, 760); g.lineTo(540 + half, 760); g.moveTo(540 - half, 720); g.lineTo(540 - half, 800); g.moveTo(540 + half, 720); g.lineTo(540 + half, 800); g.stroke();
      g.font = `800 90px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#5fe6e0'; g.fillText(`${Math.round(6 + 10 * mm)} mm`, 540, 680); g.globalAlpha = 1;
    }
  },
  // 8. mano escribiendo → rayos X del cuerpo y la presión
  bic_cuerpo(g, p) {
    R.fondo(g, p.T, { glowY: 1100 });
    const xr = cut(p, 'cuerpo', 0.8);
    if (!xr) {
      const [tx, ty] = papel(g, p.T, clamp(p.t / 3));
      boli(g, tx, ty, 0.8, Math.PI - 0.55, { capa: false });
      mano(g, tx + 170, ty - 150, 0.9, -0.6, 'pinza');
      return;
    }
    const k = clamp((p.t - p.cue('cuerpo', 0.8)) / 0.3), pr = cueK(p, 'presión', 2, 0.5), baja = cueK(p, 'baje', 3.5, 1.5), sale = cueK(p, 'salga', 4.5, 0.4);
    R.zoomRapido(g, k, (c) => cuerpo(c, 540, 1080, 1.5, { ang: 0.08 + Math.sin(p.t) * 0.03, xray: 1, flecha: pr, T: p.T, tinta: 1 - 0.25 * baja }), 0.7, 1, 540, 1000);
    R.etiqueta(g, 'Agujerito', 250, 900, 505, 1015, k);
    R.etiqueta(g, 'Presión', 820, 760, 470, 1010, pr);
    if (baja > 0) for (let i = 0; i < 5; i++) R.flecha(g, 620, 700 + i * 140 + ((p.T * 120) % 140), 1, baja * 0.7, 50), g.save(), g.restore();
    if (sale > 0) { g.save(); g.globalAlpha = sale; g.fillStyle = '#4ade80'; g.font = `900 70px ${FONT}`; g.textAlign = 'center'; g.fillText('SIN GOTEOS ✓', 540, 1780); g.restore(); }
  },
  // 9. "no la muerdas" → móvil con la hoja de compartir y un dedo que pulsa
  bic_cierre(g, p) {
    R.fondo(g, p.T);
    const env = p.cue('envíaselo', 2.2);
    if (p.t < env) {
      persona(g, p.T, { mastica: 1 });
      tapa(g, 790 + Math.sin(p.T * 9) * 4, 963, 0.55, { ang: Math.PI / 2 });
      const k = clamp((p.t - p.cue('muerdas', 1.6)) / 0.3);
      if (k > 0) { g.save(); g.globalAlpha = k; g.strokeStyle = '#ff5a5a'; g.lineWidth = 22; g.beginPath(); g.arc(790, 963, 150 * back(k), 0, TAU); g.moveTo(684, 857); g.lineTo(896, 1069); g.stroke(); g.restore(); }
      return;
    }
    const t = p.t - env;
    R.entraConEstela(g, clamp(t / 0.35), (c) => movil(c, 540, 1120, 1.05, (q) => { q.fillStyle = '#0b0d12'; q.fillRect(0, 0, 570, 1190); q.save(); q.scale(570 / W, 570 / W); q.translate(0, -700); R.hojaCompartir(q, t + 0.6); q.restore(); }), 'abajo');
    const tap = clamp((t - 0.9) / 0.4);
    mano(g, lerp(900, 400, out(tap)) , lerp(1900, 1310, out(tap)), 0.9, -0.35, 'dedo');
  },
};
import { con3D } from './bic3d.mjs';
export const ANIM_BIC = con3D(ANIMS);
