// Escenas del boli en 3D real (Three.js). Sustituyen a las versiones 2D de bic.mjs con el mismo nombre.
import { W, H, TAU, clamp, lerp, smooth, out, back, hash, FONT } from './kit.mjs';
import * as R from './resulta.mjs';
import { THREE, stage, group, only, orbit, paint, toScreen, MAT, MODELOS, pieza } from './tres.mjs';
import { medidor } from './bic_acc.mjs';
import { SAG, AIRE, TAPA, PUNTOS, dibujaSagital } from './anatomia.mjs';
import { tramo, codo, makeMano, matPiel, interiorTexto, corteTexturado } from './kit3d.mjs';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cueK = (p, w, fb, dur = 0.35) => clamp((p.t - p.cue(w, fb)) / dur);
const cut = (p, w, fb) => p.t >= p.cue(w, fb);
const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

// ---------- modelos ----------
function makeCap(conAgujero = true) {
  if (MODELOS.tapa) {
    const cap = new THREE.Group(), a = pieza('tapa'), b = pieza('tapa_sin', -0.3);
    cap.add(a, b); cap.userData.setHole = (v) => { a.visible = v; b.visible = !v; }; cap.userData.setHole(conAgujero);
    return cap;
  }
  const cap = new THREE.Group();
  const prof = [[0, 0.3305], [0.022, 0.33], [0.04, 0.322], [0.047, 0.305], [0.048, 0.02], [0.05, 0.012], [0.05, 0], [0.042, 0], [0.042, 0.29], [0, 0.295]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), MAT.plasticoAzul()); cap.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0485, 0.0025, 8, 64), MAT.plasticoAzul()); ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; cap.add(ring);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 24), MAT.negro()); hole.position.y = 0.3305; hole.name = 'hole'; hole.visible = conAgujero; cap.add(hole);
  cap.userData.setHole = (v) => (hole.visible = v);
  // clip con su bolita
  const clipShape = new THREE.Shape(); clipShape.moveTo(0, 0); clipShape.lineTo(0.012, 0); clipShape.lineTo(0.012, 0.21); clipShape.quadraticCurveTo(0.006, 0.235, 0, 0.21); clipShape.lineTo(0, 0);
  const clip = new THREE.Mesh(new THREE.ExtrudeGeometry(clipShape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3 }), MAT.plasticoAzul());
  clip.position.set(0.05, 0.08, -0.009); cap.add(clip);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.012, 24, 16), MAT.plasticoAzul()); bola.position.set(0.057, 0.085, 0); cap.add(bola);
  shadowAll(cap); return cap;
}
function makePen({ capa = true } = {}) {
  if (MODELOS.cuerpo) {
    const pen = new THREE.Group();
    for (const n of ['cuerpo', 'tinta', 'punta', 'bola', 'tapon']) pen.add(pieza(n, -0.6));
    const cu = pen.getObjectByName('cuerpo'); cu.castShadow = false; cu.material.transparent = true; cu.material.opacity = 0.28; cu.material.color.set(0xdfeaff); cu.material.depthWrite = false;
    const ink = pen.getObjectByName('tinta');
    const ag = new THREE.Mesh(new THREE.CircleGeometry(0.008, 6), MAT.negro()); ag.position.set(0.0372, 0.55, 0); ag.rotation.y = Math.PI / 2; ag.name = 'agujerito'; pen.add(ag);
    if (capa) { const cap = makeCap(); cap.position.y = 0.79; cap.name = 'cap'; pen.add(cap); }
    pen.userData.setInk = (k) => { ink.scale.y = Math.max(0.01, k); };
    return pen;
  }
  const pen = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.86, 6, 1, true), MAT.cristal()); barrel.position.y = 0.43; pen.add(barrel);
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.84, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.45 })); tubo.position.y = 0.44; pen.add(tubo);
  const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 1, 24), MAT.tinta()); ink.name = 'ink'; pen.add(ink);
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.05, 6), MAT.plasticoAzul()); plug.position.y = -0.005; pen.add(plug);
  const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.04, 0.1, 6), new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.3, transparent: true, opacity: 0.85 })); cono.position.y = 0.91; pen.add(cono);
  const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.009, 0.035, 24), MAT.metal()); punta.position.y = 0.975; pen.add(punta);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 16, 12), MAT.metal()); bola.position.y = 0.994; pen.add(bola);
  // agujerito lateral en una cara del hexágono
  const ap = 0.042 * Math.cos(Math.PI / 6) + 0.0012, th = Math.PI / 6;
  const ag = new THREE.Mesh(new THREE.CircleGeometry(0.0065, 24), MAT.negro()); ag.position.set(Math.sin(th) * ap, 0.55, Math.cos(th) * ap); ag.rotation.y = th; ag.name = 'agujerito'; pen.add(ag);
  if (capa) { const cap = makeCap(); cap.position.y = 0.79; cap.name = 'cap'; pen.add(cap); }
  shadowAll(pen); barrel.castShadow = false;
  pen.userData.setInk = (k) => { ink.scale.y = 0.8 * k; ink.position.y = 0.04 + 0.4 * k; };
  pen.userData.setInk(1);
  return pen;
}
function aire(n) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), MAT.aire(), n); m.name = 'aire';
  return m;
}
const dummy = new THREE.Object3D();

// ---------- escenas ----------
const ANIMS = {
  // 1. el boli girando en el aire; en "agujero" la cámara se lanza a la tapa
  bic_gancho(g, p) {
    R.fondo(g, p.T, { glowY: 1000 });
    const G = group('gancho', (gr) => { const pen = makePen(); pen.name = 'pen'; gr.add(pen); });
    only('gancho');
    const pen = G.getObjectByName('pen');
    pen.position.set(0, 0.18 + Math.sin(p.T * 1.5) * 0.01, 0); pen.rotation.set(0.15, p.T * 0.5, -0.5 + Math.sin(p.T) * 0.05);
    const z = cueK(p, 'agujero', 1.6, 0.35), top = pen.localToWorld(V(0, 1.12, 0));
    const mid = pen.localToWorld(V(0, 0.5, 0));
    const tgt = mid.clone().lerp(top, smooth(z));
    orbit(tgt, 0.4 + p.t * 0.12, lerp(0.25, 1.2, smooth(z)), lerp(3.1 - p.t * 0.12, 0.62, smooth(z)));
    paint(g);
    if (z > 0) { R.enfoque(g, 1, () => {}); }
    if (z >= 1) {
      const [hx, hy] = toScreen(top); const k = cueK(p, 'agujero', 1.95, 0.5);
      g.strokeStyle = '#ffc94a'; g.lineWidth = 8; g.shadowColor = '#ffc94a'; g.shadowBlur = 24;
      g.beginPath(); g.arc(hx, hy, 120 * back(k), -1.6, -1.6 + 6.3 * out(k)); g.stroke(); g.shadowBlur = 0;
    }
    g.globalAlpha = 1 - out(p.t / 0.4); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  },
  // 2. "¿FALLO?" → cadena de montaje con taladro
  bic_no(g, p) {
    R.fondo(g, p.T);
    const G = group('fabrica', (gr) => {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 0.7), MAT.goma(0x23262e)); belt.position.y = 0.12; gr.add(belt);
      for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 24), MAT.metal()); r.rotation.x = Math.PI / 2; r.position.set(-2.4 + i * 0.44, 0.05, 0); r.name = 'rodillo'; gr.add(r); }
      for (let i = 0; i < 7; i++) { const c = makeCap(false); c.rotation.z = -Math.PI / 2; c.name = 'tapa' + i; gr.add(c); }
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 32), MAT.metal()); col.name = 'col'; gr.add(col);
      const banda = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.4 })); banda.name = 'banda'; gr.add(banda);
      const broca = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.14, 16), MAT.laton()); broca.rotation.x = Math.PI; broca.name = 'broca'; gr.add(broca);
      const chispas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb347 }), 30); chispas.name = 'chispas'; gr.add(chispas);
      shadowAll(gr);
    });
    if (!cut(p, 'fábrica', 1.2)) {
      // plano corto: la tapa sola con "¿FALLO?" tachado
      const C = group('tapaSola', (gr) => { const c = makeCap(); c.name = 'c'; gr.add(c); });
      only('tapaSola'); const c = C.getObjectByName('c'); c.position.set(0, 0.05, 0); c.rotation.set(0.25, p.T * 0.8, 0.1);
      orbit(V(0, 0.2, 0), 0.3, 0.35, 1.0); paint(g);
      const k = clamp(p.t / 0.5);
      g.save(); g.translate(540, 700); g.rotate(-0.08); g.globalAlpha = k; g.fillStyle = '#ff5a5a'; g.font = `900 120px ${FONT}`; g.textAlign = 'center'; g.fillText('¿FALLO?', 0, 0);
      g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.moveTo(-290, -35); g.lineTo(-290 + 580 * clamp((p.t - 0.4) / 0.3), -35); g.stroke(); g.restore();
      return;
    }
    only('fabrica');
    // cinta que avanza a pasos: cada 1,2 s mueve una tapa (0,62) y se para con una tapa justo bajo la broca
    const t0 = p.cue('fábrica', 1.2), DX = 0.33, PASO = 0.62, CIC = 1.2;
    const ciclo = Math.floor(p.T / CIC), fase = (p.T % CIC) / CIC, mueve = smooth(clamp(fase / 0.4));
    const adv = (ciclo + mueve) * PASO;
    const baja = fase > 0.45 ? Math.max(0, Math.sin(Math.PI * clamp((fase - 0.45) / 0.5))) : 0;
    const hecho = fase > 0.7;
    for (let i = 0; i < 7; i++) {
      const c = G.getObjectByName('tapa' + i), x = (((i * PASO + 0.02 + adv) % 4.34 + 4.34) % 4.34) - 2.17;
      c.position.set(x, 0.15, 0); c.rotation.set(0, 0, 0);
      c.userData.setHole(x > DX + 0.01 || (Math.abs(x - DX) < 0.01 && hecho));
    }
    const rodar = mueve < 1 && fase < 0.4;
    G.children.filter((o) => o.name === 'rodillo').forEach((r) => (r.rotation.y = (ciclo + mueve) * 2.2));
    const y = 0.95 - baja * 0.45; // la punta de la broca (y - 0.01) toca la tapa (0.483) al bajar del todo
    G.getObjectByName('col').position.set(0.33, y + 0.7, 0); G.getObjectByName('banda').position.set(0.33, y + 0.35, 0);
    const br = G.getObjectByName('broca'); br.position.set(0.33, y + 0.06, 0); br.rotation.y = p.T * 30;
    const ch = G.getObjectByName('chispas');
    for (let i = 0; i < 30; i++) {
      const a = hash(i) * TAU, r = baja > 0.6 ? (0.05 + hash(i + 1) * 0.25) * baja : 0;
      dummy.position.set(0.33 + Math.cos(a) * r, 0.49 + hash(i + 2) * 0.12 * baja, Math.sin(a) * r); dummy.scale.setScalar(r > 0 ? 0.008 : 0.0001); dummy.updateMatrix(); ch.setMatrixAt(i, dummy.matrix);
    }
    ch.instanceMatrix.needsUpdate = true;
    const k = clamp((p.t - t0) / 0.5);
    orbit(V(0.5, 0.55, 0), lerp(1.1, 0.5, out(k)) + Math.sin(p.T * 0.3) * 0.05, 0.38, lerp(10, 7.5, out(k)) - p.t * 0.08);
    paint(g, { floorY: 0 });
    const [bx, by] = toScreen(V(0.33, y + 0.35, 0));
    R.etiqueta(g, 'Taladro', 830, by - 160, bx + 30, by, cueK(p, 'propósito', 2.2));
  },
  // 6. sello ISO → tubo con la tapa dentro y medidor
  bic_norma(g, p) {
    R.fondo(g, p.T);
    const m = p.t > p.cue('agujero', 3.5);
    if (!m) return BASE.bic_norma(g, p);
    const G = group('tubo', (gr) => {
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4, 48, 1, true), MAT.cristal()); tubo.rotation.z = Math.PI / 2; tubo.position.y = 0.2; gr.add(tubo);
      const c = makeCap(); c.rotation.z = -Math.PI / 2; c.position.set(-0.16, 0.2, 0); c.name = 'c'; gr.add(c);
      gr.add(aire(80)); shadowAll(gr); tubo.castShadow = false;
    });
    only('tubo');
    const v = 8 * cueK(p, 'ocho', 5, 1.2), A = G.getObjectByName('aire');
    for (let i = 0; i < 80; i++) {
      const x = (((p.T * (0.25 + v * 0.12) + hash(i) * 4) % 4) - 2), sq = Math.exp(-((x - 0.0) ** 2) / 0.03);
      const ry = (hash(i + 3) - 0.5) * 0.16 * (1 - sq), rz = (hash(i + 5) - 0.5) * 0.16 * (1 - sq);
      dummy.position.set(x, 0.2 + ry, rz); dummy.scale.setScalar(0.009 + 0.004 * hash(i + 1)); dummy.updateMatrix(); A.setMatrixAt(i, dummy.matrix);
    }
    A.instanceMatrix.needsUpdate = true;
    const k = clamp((p.t - p.cue('agujero', 3.5)) / 0.4);
    orbit(V(0, 0.2, 0), lerp(1.0, 0.35, out(k)) + p.t * 0.02, 0.28, lerp(4.5, 3.4, out(k)));
    paint(g);
    medidor(g, 540, 640, v);
  },
  // 7. tapa ancha que rebota en la entrada de la garganta
  bic_ancha(g, p) {
    R.fondo(g, p.T);
    const G = group('ancha', (gr) => {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 32, 64), MAT.carne()); aro.rotation.x = Math.PI / 2; aro.position.y = 0.07; gr.add(aro);
      const fondo = new THREE.Mesh(new THREE.CircleGeometry(0.2, 48), MAT.negro()); fondo.rotation.x = -Math.PI / 2; fondo.position.y = 0.02; gr.add(fondo);
      const c = makeCap(); c.name = 'c'; gr.add(c); shadowAll(gr);
    });
    only('ancha');
    const w = 1 + cueK(p, 'ancha', 1.2, 0.6) * 2.2, ciclo = (p.t * 1.3) % 1, reb = Math.abs(Math.sin(ciclo * Math.PI));
    const c = G.getObjectByName('c'); c.scale.set(w, 1, w); c.rotation.set(Math.PI + Math.sin(p.T * 2) * 0.1, p.T, 0);
    c.position.set(0, 0.48 + reb * 0.5 - (1 - reb) * 0.02, 0);
    orbit(V(0, 0.42, 0), 0.5 + p.t * 0.06, 0.4, 4.2 - p.t * 0.08);
    paint(g);
    const mm = cueK(p, 'dieciséis', 2.5, 0.8);
    if (mm > 0) {
      const [x0, y0] = toScreen(V(-0.05 * w, 0.3 + reb * 0.5, 0)), [x1] = toScreen(V(0.05 * w, 0.3 + reb * 0.5, 0));
      g.strokeStyle = '#5fe6e0'; g.lineWidth = 6; g.globalAlpha = mm;
      g.beginPath(); g.moveTo(x0, 640); g.lineTo(x1, 640); g.moveTo(x0, 600); g.lineTo(x0, 680); g.moveTo(x1, 600); g.lineTo(x1, 680); g.stroke();
      g.font = `800 90px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#5fe6e0'; g.fillText(`${Math.round(6 + 10 * mm)} mm`, (x0 + x1) / 2, 570); g.globalAlpha = 1;
    }
  },
  // 8. rayos X del cuerpo: el aire entra por el agujerito y la tinta baja
  bic_cuerpo(g, p) {
    if (!cut(p, 'cuerpo', 0.8)) return BASE.bic_cuerpo(g, p);
    R.fondo(g, p.T, { glowY: 1100 });
    const G = group('xray', (gr) => { const pen = makePen({ capa: false }); pen.name = 'pen'; gr.add(pen); gr.add(aire(40)); });
    only('xray');
    const pen = G.getObjectByName('pen'), pr = cueK(p, 'presión', 2, 0.5), baja = cueK(p, 'baje', 3.5, 1.5), sale = cueK(p, 'salga', 4.5, 0.4);
    pen.position.set(0, 0.05, 0); pen.rotation.set(0, -0.4 + p.t * 0.12, 0.05);
    pen.userData.setInk(1 - 0.3 * baja);
    const hole = pen.localToWorld(V(0.0372, 0.55, 0));
    const out3 = pen.localToWorld(V(0.5, 0.55, 0));
    const A = G.getObjectByName('aire');
    for (let i = 0; i < 40; i++) {
      const u = (p.T * 0.5 + i / 40) % 1, pos = out3.clone().lerp(hole, u); pos.y += Math.sin(i * 3 + p.T * 4) * 0.03 * (1 - u);
      dummy.position.copy(pos); dummy.scale.setScalar(pr > 0 ? 0.008 * pr : 0.0001); dummy.updateMatrix(); A.setMatrixAt(i, dummy.matrix);
    }
    A.instanceMatrix.needsUpdate = true;
    const k = clamp((p.t - p.cue('cuerpo', 0.8)) / 0.35);
    orbit(hole.clone().lerp(V(0, 0.5, 0), 0.6), 0.7 + p.t * 0.05, 0.15, lerp(4.2, 2.8, out(k)) - p.t * 0.05);
    paint(g);
    const [hx, hy] = toScreen(hole);
    R.etiqueta(g, 'Agujerito', 260, hy - 220, hx, hy, k);
    if (pr > 0) R.etiqueta(g, 'Presión', 820, hy + 260, hx + 40, hy + 20, pr);
    if (sale > 0) { g.save(); g.globalAlpha = sale; g.fillStyle = '#4ade80'; g.font = `900 70px ${FONT}`; g.textAlign = 'center'; g.fillText('SIN GOTEOS ✓', 540, 1780); g.restore(); }
  },
};
// ---------- persona low poly con brazo y mano que sujeta la tapa ----------
const LCAP = 0.333 * 0.2, RCAP = 0.05 * 0.2; // tapa a escala real respecto a la cabeza (≈4,5 cm × 1 cm)
function persona3d() {
  return group('persona', (gr) => {
    for (const n of ['torso', 'cuello']) gr.add(pieza(n));
    const cab = new THREE.Group(); cab.name = 'cab'; cab.position.set(0, 1.45, 0);
    for (const n of ['cabeza', 'pelo', 'ojo', 'ojo2', 'boca', 'labios']) if (MODELOS[n]) cab.add(pieza(n, 0, -1.45, 0));
    const hold = new THREE.Group(); hold.name = 'hold'; const tp = makeCap(); tp.scale.setScalar(0.2); tp.name = 'tapaBoca'; hold.add(tp);
    const mh = new THREE.Group(); mh.name = 'manoH'; const mano = makeMano(RCAP); mano.name = 'mano'; mh.add(mano);
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 1, 7), new THREE.MeshStandardMaterial({ color: 0x3554a8, roughness: 0.85, flatShading: true })); brazo.name = 'brazo';
    const ante = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 1, 7), matPiel()); ante.name = 'ante';
    const hombro = new THREE.Mesh(new THREE.SphereGeometry(0.04, 7, 5), brazo.material); hombro.name = 'hombro';
    const cod = new THREE.Mesh(new THREE.SphereGeometry(0.029, 7, 5), brazo.material); cod.name = 'codo';
    gr.add(cab, hold, mh, brazo, ante, hombro, cod);
    gr.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  });
}
const HOMBRO = V(-0.02, 1.255, 0.165), L1 = 0.24, L2 = 0.3;
function escenaPersona(g, p, { mastica = 0, traga = 0, suelta = 0, nod = 0 }) {
  const G = persona3d(); only('persona');
  const cab = G.getObjectByName('cab'), hold = G.getObjectByName('hold'), mh = G.getObjectByName('manoH'), cu = G.getObjectByName('cuello'), bo = cab.getObjectByName('boca');
  const chew = mastica * Math.pow(Math.abs(Math.sin(p.T * 7)), 0.7);
  cab.rotation.z = nod + chew * 0.03; cab.rotation.y = Math.sin(p.T * 0.7) * 0.05;
  if (bo) { bo.scale.set(1, 1 + chew * 2 + traga * 2.5, 1); bo.position.y = -chew * 0.004; }
  const boca = cab.localToWorld(V(0.108, 0.07, 0));
  // la tapa: el capuchón entra en la boca (mordiendo) y al tragar se cuela entera
  hold.rotation.set(0, 0, Math.PI / 2 + chew * 0.08 * (1 - traga));
  const dentro = 0.012 + chew * 0.006 + traga * (LCAP + 0.01);
  hold.position.copy(boca).add(V(LCAP - dentro, -chew * 0.004, 0));
  hold.visible = traga < 0.98;
  // la mano sigue a la tapa mientras la sujeta; al soltar se retira y baja
  // agarre en la boca → reposo delante del pecho (mano relajada)
  const agarre = boca.clone().add(V(LCAP - 0.012 - chew * 0.006, 0, 0)), reposo = V(0.13, 1.17, 0.16), k = smooth(suelta);
  mh.position.copy(agarre).lerp(reposo, k);
  mh.rotation.set(0, 0, Math.PI / 2 - k * 1.3);
  const mano = G.getObjectByName('mano'); mano.position.set(0, 0, 0);
  mh.updateMatrixWorld(true);
  const W0 = mano.localToWorld(mano.userData.muneca.clone());
  const E = codo(HOMBRO, W0, L1, L2, V(0.1, 0.8, 0.32));
  tramo(G.getObjectByName('brazo'), HOMBRO, E); tramo(G.getObjectByName('ante'), E, W0);
  G.getObjectByName('hombro').position.copy(HOMBRO); G.getObjectByName('codo').position.copy(E);
  if (cu) { const b = 1 + 0.3 * Math.sin(Math.PI * clamp(traga * 1.2)); cu.scale.set(b, 1, b); }
  orbit(V(0.07, 1.42, 0), 0.32 + Math.sin(p.T * 0.4) * 0.05, 0.1, 1.9 - p.t * 0.04);
  paint(g, { shadow: false });
  return { boca: toScreen(boca), cuello: toScreen(V(0.03, 1.36, 0.05)) };
}
const ACC2D = {
  bic_traga(g, p) {
    if (!MODELOS.cabeza) return BASE.bic_traga(g, p);
    R.fondo(g, p.T, { glowY: 800 });
    const tr = cueK(p, 'traga', 3, 0.7), su = cueK(p, 'traga', 3, 0.9), m = p.t >= p.cue('muerde', 0.4) ? 1 : 0.25;
    const { boca, cuello } = escenaPersona(g, p, { mastica: m * (1 - tr), traga: tr, suelta: su, nod: -0.06 * Math.sin(Math.PI * tr) });
    const pi = clamp((p.t - p.cue('piensa', 1.5)) / 0.3) * (1 - tr);
    if (pi > 0) { g.save(); g.globalAlpha = pi; g.fillStyle = '#fff'; for (const [x, y, r] of [[boca[0] + 60, boca[1] - 300, 16], [boca[0] + 110, boca[1] - 370, 26]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      g.beginPath(); g.ellipse(boca[0] + 190, boca[1] - 490 + Math.sin(p.T * 2) * 6, 120, 85, 0, 0, TAU); g.fill(); g.fillStyle = '#1a1d24'; g.font = `800 90px ${FONT}`; g.textAlign = 'center'; g.fillText('?', boca[0] + 190, boca[1] - 460 + Math.sin(p.T * 2) * 6); g.restore(); }
    R.etiqueta(g, '¡Glup!', 870, cuello[1] + 150, cuello[0] + 20, cuello[1], cueK(p, 'traga', 3));
  },
  bic_cierre(g, p) {
    const env = p.cue('envíaselo', 2.2);
    if (!MODELOS.cabeza || p.t >= env) return BASE.bic_cierre(g, p);
    R.fondo(g, p.T);
    const { boca } = escenaPersona(g, p, { mastica: 1 });
    const k = clamp((p.t - p.cue('muerdas', 1.6)) / 0.3);
    if (k > 0) { const [x, y] = boca; g.save(); g.globalAlpha = k; g.strokeStyle = '#ff5a5a'; g.lineWidth = 22; g.beginPath(); g.arc(x + 70, y, 160 * back(k), 0, TAU); g.moveTo(x + 70 - 113, y - 113); g.lineTo(x + 70 + 113, y + 113); g.stroke(); g.restore(); }
  },
};

// ---------- corte sagital: el modelo se parte y la cara del corte es anatomía real ----------
const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0); // conserva z <= constante (la mitad del fondo)
const curvaDe = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)));
const VIA_AIRE = curvaDe(AIRE), VIA_TAPA = curvaDe(TAPA);
function seccion3d() {
  return group('seccion', (gr) => {
    const mallas = ['torso', 'cuello', 'cabeza', 'pelo', 'ojo', 'ojo2', 'boca', 'labios'].filter((n) => MODELOS[n]).map((n) => { const m = pieza(n); m.userData.relleno = /torso|cuello|cabeza|pelo/.test(n); return m; });
    const tex = interiorTexto(SAG, (ctx) => dibujaSagital(ctx));
    const { grupo, cara } = corteTexturado(mallas, PLANO, tex, SAG);
    grupo.name = 'cuerpo'; cara.name = 'cara';
    const tc = new THREE.Group(); tc.name = 'tapaC'; const a = pieza('hueca', -0.9), b = pieza('hueca_sin', -1.2);
    for (const m of [a, b]) { m.material = m.material.clone(); tc.add(m); } a.name = 'conAg'; b.name = 'sinAg'; tc.scale.setScalar(0.2);
    const ai = aire(80); ai.name = 'aire'; ai.renderOrder = 3;
    gr.add(grupo, tc, ai);
  });
}
function uDeY(curve, y) { let best = 0, bd = 9; for (let i = 0; i <= 200; i++) { const u = i / 200, d = Math.abs(curve.getPointAt(u).y - y); if (d < bd && curve.getPointAt(u).y <= 1.5) { bd = d; best = u; } } return best; }
const U_TAPA_FIN = 1, U_AIRE_TOPE = uDeY(VIA_AIRE, 1.36 + LCAP + 0.004);
function escenaCorte(g, p, { corte = 1, entra = 1, conTapa = true, agujero = false, ahogo = 0, flujo = 1 }) {
  const G = seccion3d(); only('seccion');
  const c = lerp(0.2, 0, smooth(corte)); PLANO.constant = c;
  const cara = G.getObjectByName('cara'); cara.position.z = c - 0.012; cara.visible = corte > 0.02;
  const cuerpo = G.getObjectByName('cuerpo'); cuerpo.position.x = ahogo * Math.sin(p.T * 38) * 0.003;
  cuerpo.traverse((o) => { if (o.isMesh && /^(cabeza|cuello)$/.test(o.name)) { o.userData.c0 ??= o.material.color.clone(); o.material.color.copy(o.userData.c0).lerp(new THREE.Color(0x7a5cc9), ahogo * 0.6); } });
  // tapa: entra por la boca, pasa sobre la lengua, cae por la faringe y se atasca bajo las cuerdas vocales
  const tc = G.getObjectByName('tapaC'); tc.visible = conTapa;
  if (conTapa) {
    const u = smooth(entra) * U_TAPA_FIN, pt = VIA_TAPA.getPointAt(u), tg = VIA_TAPA.getTangentAt(u);
    tc.position.set(pt.x, pt.y, -0.001); tc.quaternion.setFromUnitVectors(V(0, 1, 0), tg.clone().negate());
    tc.getObjectByName('conAg').visible = agujero; tc.getObjectByName('sinAg').visible = !agujero;
  }
  // aire por el camino real; sin agujero se amontona encima de la tapa
  const A = G.getObjectByName('aire'), tope = conTapa && entra >= 1 && !agujero ? U_AIRE_TOPE : 2;
  const uT = conTapa && entra >= 1 ? uDeY(VIA_AIRE, 1.36 + LCAP / 2) : -1;
  for (let i = 0; i < 80; i++) {
    let u = (p.T * 0.13 * flujo + i / 80) % 1;
    if (u > tope) u = tope - (i % 10) * 0.005;
    const pt = VIA_AIRE.getPointAt(Math.min(u, 1)), cerca = agujero && uT > 0 ? Math.exp(-((u - uT) ** 2) / 0.0008) : 0;
    dummy.position.set(pt.x + (hash(i) - 0.5) * 0.008 * (1 - cerca), pt.y, c + 0.004); dummy.scale.setScalar(0.0032); dummy.updateMatrix(); A.setMatrixAt(i, dummy.matrix);
  }
  A.instanceMatrix.needsUpdate = true;
  orbit(V(0.035, 1.43, 0), 0.03 + Math.sin(p.T * 0.4) * 0.03, 0.03, 1.35 - p.t * 0.02);
  paint(g, { shadow: false });
  const sc = (k) => toScreen(V(PUNTOS[k][0], PUNTOS[k][1], c));
  return { sc, tapa: toScreen(V(0.032, 1.36 + LCAP / 2, c)) };
}
const PULSO = (g, k, color = '255,60,60') => { if (k <= 0) return; const v = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); v.addColorStop(0, `rgba(${color},0)`); v.addColorStop(1, `rgba(${color},${k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };
const CORTE = {
  bic_traquea(g, p) {
    if (!MODELOS.hueca) return BASE.bic_traquea(g, p);
    R.fondo(g, p.T, { calido: false });
    const entra = clamp((p.t - 0.6) / 1.4), nopasa = cueK(p, 'pasa', 2.5, 0.4), ahogo = cueK(p, 'respirar', 3.5, 0.8);
    const s = escenaCorte(g, p, { corte: clamp(p.t / 0.6), entra, agujero: false, ahogo: Math.max(ahogo, nopasa * 0.35) });
    const tq = s.sc('traquea'), es = s.sc('esofago');
    R.etiqueta(g, 'Tráquea', 860, tq[1] + 140, tq[0] + 10, tq[1], cueK(p, 'tráquea', 1));
    R.etiqueta(g, 'Esófago', 210, es[1] + 200, es[0] - 6, es[1], cueK(p, 'tráquea', 1.1));
    if (entra >= 1) R.etiqueta(g, 'Tapa', 860, s.tapa[1] - 150, s.tapa[0] + 12, s.tapa[1], clamp((p.t - 2.1) / 0.3));
    if (nopasa > 0) { const n = s.sc('nariz'); R.etiqueta(g, 'Aire', 230, n[1] - 200, n[0], n[1], nopasa); }
    PULSO(g, ahogo * (0.35 + 0.15 * Math.sin(p.T * 8)));
  },
  bic_aire(g, p) {
    if (!MODELOS.hueca) return BASE.bic_aire(g, p);
    R.fondo(g, p.T, { calido: false });
    const rw = clamp(1 - p.t / 0.6), hole = p.t >= p.cue('agujero', 1.2), flujo = cueK(p, 'sigue', 2, 0.6);
    const s = escenaCorte(g, p, { agujero: hole, ahogo: hole ? 0 : 0.6, flujo: hole ? 1 : 0.2 });
    if (rw > 0) { g.save(); g.globalAlpha = rw; for (let i = 0; i < 9; i++) { const y = (hash(i) * H + p.T * 2400) % H; g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, y, W, 6 + hash(i + 1) * 20); } g.fillStyle = '#fff'; g.font = `900 110px ${FONT}`; g.textAlign = 'center'; g.fillText('◀◀', 540, 1650); g.restore(); }
    if (hole) R.etiqueta(g, 'Agujero', 860, s.tapa[1] - 160, s.tapa[0] + 10, s.tapa[1] - 20, cueK(p, 'agujero', 1.2, 0.4));
    if (flujo > 0) { g.save(); g.globalAlpha = flujo; g.fillStyle = '#4ade80'; g.font = `900 130px ${FONT}`; g.textAlign = 'center'; g.fillText('✓', 860, 760); g.restore(); }
    PULSO(g, flujo * 0.22, '74,222,128');
  },
};

let BASE = {};
export function con3D(base) { BASE = base; return { ...base, ...ANIMS, ...ACC2D, ...CORTE }; }
