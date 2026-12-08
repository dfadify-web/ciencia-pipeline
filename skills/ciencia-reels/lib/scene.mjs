// Montaje del vídeo: animaciones por escena, transiciones en movimiento y subtítulos que se construyen.
// Función pura de t: la usan turbo-render y la preview de Remotion. No usa ninguna imagen.
import { W, H, lerp, smooth, out, back, noise, FONT } from './kit.mjs';
import { ANIM } from './piel.mjs';
import { ANIM_OJO } from './ojo.mjs';
import { ANIM_BIC } from './bic.mjs';
import { ANIM_CER } from './cerradura.mjs';
import * as R from './resulta.mjs';
import { pixelArt, pixelLayer } from './pixel.mjs';
import * as P8 from './pixel8.mjs';
import { ESTILO } from './tres.mjs';
let OVC = null, TXC = null;

export const meta = { width: W, height: H, fps: 30 };
const ALL = { ...ANIM, ...ANIM_OJO, ...ANIM_BIC, ...ANIM_CER };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const CUT = new Set(['blanco']); // estas entran sin transición
const STILL = new Set(['prueba', 'blanco', 'fantasma']);

export function createRenderer(tl) {
  const { escenas, marca = '', estilo = '' } = tl;
  const resulta = estilo.startsWith('resulta');
  const ocho = estilo === 'resulta-8bit'; // estilo @8bitengineering (pixel8.mjs)
  if (ocho) { R.setModo8(true); ESTILO.escala = 0.5; } // 3D a 540x960: misma calidad tras pixelar a 270x480, ~4x menos píxeles
  // pasos numerados: escenas con "paso" en el guion, en orden
  let np = 0; for (const s of escenas) if (s.paso) s._n = ++np;
  // cuenta atrás: primer bloque seguido de escenas "prueba"
  const first = escenas.findIndex((s) => s.anim === 'prueba');
  let test = [0, 0];
  if (first >= 0) {
    let k = first;
    while (escenas[k + 1]?.anim === 'prueba') k++;
    test = [escenas[first].t0, escenas[k].t1];
  }
  const params = (s, i, T) => ({
    T, t: Math.max(0, T - s.t0), d: s.t1 - s.t0, test, first: i === 0,
    word: (s.palabras || []).filter((w) => T >= w.t).length - 1,
    // segundo (dentro de la escena) en que se dice una palabra
    cue(word, fallback) {
      const w = s.palabras.find((x) => norm(x.w).startsWith(norm(word)));
      return w ? w.t - s.t0 : fallback;
    },
  });
  let ACT = 0; // escena actual: el HUD (etiquetas, contadores) de la que sale no se dibuja en la transición
  const scene = (g, i, T) => {
    const n0 = R.hud8.length; try { return escena(g, i, T); } finally { if (i !== ACT) R.hud8.length = n0; }
  };
  const escena = (g, i, T) => {
    const s = escenas[i];
    const paint = ALL[s.anim];
    if (!paint) throw new Error('animación desconocida: ' + s.anim);
    g.save();
    // cámara en mano: nada se queda quieto (salvo la prueba, que exige mirar fijo)
    if (resulta && !ocho) {
      // golpe de cámara en cada palabra: zoom breve que decae y desplazamiento alterno
      const ws = s.palabras || []; let wi = -1;
      for (let k = 0; k < ws.length; k++) if (T >= ws[k].t) wi = k;
      if (wi >= 0) {
        const dt = T - ws[wi].t, kick = Math.exp(-dt * 7) * (ws[wi].key ? 0.06 : 0.025), side = wi % 2 ? 1 : -1;
        g.translate(W / 2 + side * kick * 260, H / 2 + kick * 120); g.scale(1 + kick, 1 + kick); g.rotate(side * kick * 0.08); g.translate(-W / 2, -H / 2);
      }
    }
    if (!STILL.has(s.anim) && !ocho) {
      g.translate(W / 2 + noise(T * 0.9) * 14, H / 2 + noise(T * 0.75, 5) * 18);
      const z = 1.045 + noise(T * 0.6, 9) * 0.02; g.scale(z, z); g.rotate(noise(T * 0.5, 2) * 0.008);
      g.translate(-W / 2, -H / 2);
    }
    if (resulta) R.setTipo(s.fondo || tl.fondo || 'aula'); // fondo por escena desde el guion
    paint(g, params(s, i, T)); g.restore();
  };

  const IN = 0.4;
  return function draw(g, T) {
    let i = escenas.findIndex((s) => T < s.t1);
    if (i < 0) i = escenas.length - 1;
    ACT = i;
    const s = escenas[i], since = T - s.t0;
    g.fillStyle = '#05040a'; g.fillRect(0, 0, W, H);
    // capa de textos (etiquetas y subtítulos): se pixela menos para que se lea
    let ov = null;
    if (resulta) { OVC ??= Object.assign(document.createElement('canvas'), { width: W, height: H }); ov = OVC.getContext('2d'); ov.setTransform(1, 0, 0, 1, 0, 0); ov.clearRect(0, 0, W, H); R.capa(ov); }
    if (i > 0 && since < IN && !CUT.has(s.anim) && s.anim !== escenas[i - 1].anim) {
      // atravesar: la escena anterior crece y se va mientras la nueva llega desde dentro
      const k = smooth(since / IN);
      if (resulta) R.zoomAtraves(g, since / 0.2 > 1 ? 1 : since / 0.2, (c) => scene(c, i - 1, T), (c) => scene(c, i, T));
      else {
      g.save(); g.translate(W / 2, H / 2); g.scale(lerp(0.8, 1, k), lerp(0.8, 1, k)); g.translate(-W / 2, -H / 2); scene(g, i, T); g.restore();
      g.save(); g.globalAlpha = 1 - k; g.translate(W / 2, H / 2); g.scale(1 + k * 0.9, 1 + k * 0.9); g.translate(-W / 2, -H / 2); scene(g, i - 1, T); g.restore();
      }
    } else scene(g, i, T);

    // sombra suave arriba para leer
    const sh = g.createLinearGradient(0, 0, 0, 560);
    sh.addColorStop(0, 'rgba(5,4,14,0.55)'); sh.addColorStop(1, 'rgba(5,4,14,0)');
    g.fillStyle = sh; g.fillRect(0, 0, W, 560);
    if (ocho) { P8.pixelArt8(g, { grade: s.grade ?? tl.grade ?? 'neutro' }); ov.setTransform(1, 0, 0, 1, 0, 0); ov.globalAlpha = 1; }
    else if (resulta) { pixelArt(g, W, H, 5); ov.setTransform(1, 0, 0, 1, 0, 0); ov.globalAlpha = 1; }
    if (ocho) {
      // subtítulos de arriba como en "resulta" (palabra a palabra, caja azul), pixelados a 1/3
      R.subtitulos(ov, s.paginas?.findLast((p) => T >= p[0].t - 0.04), T);
      // textos casi sin pixelar (pedido del usuario): bajar a 1/1,5 y subir sin suavizar, todo en GPU (sin leer píxeles)
      TXC ??= Object.assign(document.createElement('canvas'), { width: 720, height: 1280 }); const tx = TXC.getContext('2d', { willReadFrequently: true }); // lienzo en CPU, como el del vídeo: sin copias GPU↔CPU
      tx.clearRect(0, 0, 720, 1280); tx.imageSmoothingEnabled = true; tx.drawImage(OVC, 0, 0, 720, 1280);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(TXC, 0, 0, W, H); g.restore(); R.capa(null);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
      for (const e of R.hud8.splice(0)) e(g);
      if (s.paso) P8.paso8(g, s._n, s.paso, (T - s.t0) / 0.5);
      g.restore()
    } else if (estilo === 'resulta') R.subtitulos(ov, s.paginas?.findLast((p) => T >= p[0].t - 0.04), T);
    else if (estilo === 'resulta-cartoon') R.subtitulosCartoon(ov, s.paginas?.findLast((p) => T >= p[0].t - 0.04), T);
    else captions(g, s, T);
    if (resulta && !ocho) { pixelLayer(g, OVC, W, H, 3); R.capa(null); }
    if (marca) {
      g.font = `700 30px ${FONT}`; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,0.55)';
      g.letterSpacing = '9px'; g.fillText(marca, W / 2, 175); g.letterSpacing = '0px';
    }
  };
}

// la frase se construye palabra a palabra: lo dicho queda en gris, la actual en blanco
function captions(g, s, T) {
  const page = s.paginas?.findLast((p) => T >= p[0].t - 0.04);
  if (!page) return;
  const shown = page.filter((w) => T >= w.t - 0.04);
  if (!shown.length) return;
  const size = 66, space = 18, maxW = 880;
  g.font = `800 ${size}px ${FONT}`;
  // el reparto en líneas usa toda la página para que las palabras no salten
  const lines = [[]];
  let wide = 0;
  for (const w of page) {
    const width = g.measureText(w.w).width;
    if (wide + width > maxW && lines.at(-1).length) { lines.push([]); wide = 0; }
    lines.at(-1).push({ ...w, width });
    wide += width + space;
  }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const current = shown.at(-1);
  lines.forEach((line, row) => {
    const total = line.reduce((a, w) => a + w.width, 0) + space * (line.length - 1);
    let x = (W - total) / 2;
    const y = 300 + row * 82;
    for (const w of line) {
      if (T >= w.t - 0.04) {
        const on = w.t === current.t;
        const k = back((T - w.t + 0.04) / 0.2);
        g.save();
        g.translate(x + w.width / 2, y); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.translate(-w.width / 2, 0);
        g.font = `${on ? 800 : 600} ${size}px ${FONT}`;
        // palabra clave: marco de selección con tiradores
        if (w.key && on) {
          const q = out((T - w.t) / 0.22), bw = (w.width + 24) * q;
          g.fillStyle = `rgba(60,110,255,${0.32 * q})`; g.fillRect(-12, -60, bw, 78);
          g.strokeStyle = '#6ea0ff'; g.lineWidth = 3; g.strokeRect(-12, -60, bw, 78);
          g.fillStyle = '#6ea0ff';
          for (const [px, py] of [[-12, -60], [-12 + bw, 18]]) { g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill(); }
        }
        g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 16; g.shadowOffsetY = 4;
        g.fillStyle = on ? '#ffffff' : 'rgba(226,228,245,0.55)';
        g.fillText(w.w, 0, 0, w.width);
        g.restore();
      }
      x += w.width + space;
    }
  });
}
