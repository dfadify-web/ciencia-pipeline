// Vídeo "¿Cómo sabe tu cerradura que es tu llave?" — cilindro de pines en 3D (modelos cerradura.glb y egipto.glb de Sculta).
// La posición de cada pin sale del perfil real de la llave (cerradura_geo.mjs): nada se coloca a ojo.
import { W, H, TAU, clamp, lerp, smooth, out, back, hash, FONT } from './kit.mjs';
import * as R from './resulta.mjs';
import { THREE, group, only, orbit, paint, toScreen, MODELOS, pieza } from './tres.mjs';
import { tramo, makeMano, matPiel } from './kit3d.mjs';
import { texto8, caja8, ancho8, C8 } from './pixel8.mjs';
import * as G from './cerradura_geo.mjs';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cueK = (p, w, fb, dur = 0.35) => clamp((p.t - p.cue(w, fb)) / dur);
const pasado = (p, w, fb) => p.t >= p.cue(w, fb);
const TECHO = 1.92;                       // techo de las cámaras (muelles apoyan aquí)
const PERFIL = G.perfil(G.CORTES), PERFIL_MAL = G.perfil(G.CORTES_MAL);
const hud = (f) => R.hud8.push(f);         // dibujo nítido encima del pixel art (fuente bitmap)
const PULSO = (g, k, color = '232,80,58') => { if (k <= 0) return; const v = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.72); v.addColorStop(0, `rgba(${color},0)`); v.addColorStop(1, `rgba(${color},${k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); };

// ---------- montaje de la cerradura ----------
function brillo(m, color, k) { // tinte emisivo para señalar una pieza
  m.traverse((o) => { if (o.isMesh) { o.material.emissive ??= new THREE.Color(0); o.material.emissive.set(color); o.material.emissiveIntensity = k; } });
}
function cerradura() {
  return group('cer', (gr) => {
    const cuerpoT = pieza('cer_cuerpo_tras'), cuerpoD = pieza('cer_cuerpo_del');
    const rotor = new THREE.Group(); rotor.name = 'rotor';
    const rotorT = pieza('cer_rotor_tras'), rotorD = pieza('cer_rotor_del'), leva = pieza('cer_leva');
    rotor.add(rotorT, rotorD, leva, pieza('cer_canal'));
    const pinsA = G.L_LLAVE.map((_, i) => { const m = pieza('cer_pinA' + i, -(5 + i)); rotor.add(m); return m; });
    const pinsB = G.PIN_X.map(() => { const m = pieza('cer_pinB', -11); gr.add(m); return m; });
    const muelles = G.PIN_X.map(() => { const m = pieza('cer_muelle', -12); gr.add(m); return m; });
    const llave = new THREE.Group(); llave.name = 'llave';
    const kb = pieza('cer_llave', 0, -4), km = pieza('cer_llave_mala', 0, -6); llave.add(kb, km); rotor.add(llave);
    // mano que sujeta la cabeza de la llave (pinza entre pulgar e índice, muñeca hacia abajo-izquierda)
    // mano a escala real (makeMano está en metros; aquí 1 = 1 cm → ×100), yemas apretando la cabeza de la llave
    const mano = makeMano(0.0028, 0xd99066); mano.scale.setScalar(60); mano.position.set(-1.45, -0.17, 0);
    // pinza que aprieta la cabeza plana: pulgar delante (+Z, hacia la cámara), dedos hacia la cerradura (+X), muñeca atrás
    mano.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(1, 0, 0), V(0, -1, 0))); mano.rotateX(0.35);
    const manga = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 1, 12), new THREE.MeshStandardMaterial({ color: 0x2a48c8, roughness: 0.8, flatShading: true }));
    const brazo = new THREE.Group(); brazo.add(mano, manga); brazo.name = 'mano'; llave.add(brazo);
    gr.add(cuerpoT, cuerpoD, rotor);
    gr.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    gr.userData = { cuerpoT, cuerpoD, rotor, rotorT, rotorD, leva, pinsA, pinsB, muelles, llave, kb, km, brazo, mano, manga };
  });
}
// coloca todo: entra 0..1 (llave), mala (llave equivocada), giro (rad del rotor), corte 0..1 (mitad delantera fuera),
// sinPines (ocultar), caidaPines/caidaMuelles 0..1 (aparecen cayendo), conMano
function pose(st = {}) {
  const gr = cerradura(); only('cer');
  gr.traverse((o) => { if (o.isMesh && o.material.emissive) o.material.emissiveIntensity = 0; });
  const u = gr.userData, { entra = 0, mala = false, giro = 0, corte = 0, sinPines = false, caida = 1, conMano = false, llave = true } = st;
  // mitad delantera: sale hacia la cámara y desaparece
  // se separa un poco hacia la cámara y cae fuera del plano (sin desaparecer de golpe)
  for (const m of [u.cuerpoD, u.rotorD]) { const k = clamp(corte); m.position.set(0, -6 * k * k, 1.2 * smooth(k)); m.rotation.x = 0.5 * k * k; m.visible = k < 1; }
  u.rotor.rotation.x = giro;
  u.llave.visible = llave; u.kb.visible = !mala; u.km.visible = mala;
  const kx = G.X0 - (1 - entra) * (G.HOJA.punta + 0.2);
  u.llave.position.set(kx, 0, 0);
  u.brazo.visible = conMano;
  if (conMano) { const w = u.mano.localToWorld(u.mano.userData.muneca.clone()); u.llave.worldToLocal(w); tramo(u.manga, w, w.clone().add(V(-7, -9, 5))); }
  const bases = llave ? G.basesPines(entra, mala ? G.CORTES_MAL : G.CORTES, mala ? PERFIL_MAL : PERFIL) : G.basesPines(0);
  G.PIN_X.forEach((x, i) => {
    const d = clamp((caida - i * 0.12) / 0.4), cae = (1 - out(d)) * 1.6;   // caen en orden
    const a = u.pinsA[i], b = u.pinsB[i], m = u.muelles[i];
    a.visible = b.visible = m.visible = !sinPines && d > 0;
    a.position.set(x, bases[i] + cae, 0);
    const bb = bases[i] + G.L_LLAVE[i] + cae;                 // el pin superior apoya en el de llave…
    // …salvo con el rotor girado: entonces se queda en el cuerpo, justo encima de la línea de corte
    b.position.set(x, giro > 0.02 ? Math.max(bb, G.R_ROTOR) : bb, 0);
    const top = b.position.y + G.L_SUP; m.position.set(x, top, 0); m.scale.set(1, Math.max(0.05, TECHO - top), 1);
  });
  return { gr, u, bases, kx };
}
const P2 = (x, y, z = 0) => toScreen(V(x, y, z));
// línea de corte (discontinua o encendida) en pantalla
function lineaCorte(g, k, { solida = false, color = '#ffc94a', x0 = G.X0, x1 = G.X0 + G.LARGO } = {}) {
  if (k <= 0) return;
  const [ax, ay] = P2(x0, G.R_ROTOR), [bx, by] = P2(lerp(x0, x1, out(k)), G.R_ROTOR);
  g.save(); g.strokeStyle = color; g.lineWidth = solida ? 10 : 7; g.setLineDash(solida ? [] : [26, 16]);
  if (solida) { g.shadowColor = color; g.shadowBlur = 30; }
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.restore();
}
const camLado = (p, { x = 0, y = 0.6, d = 7.2, yaw = 0, pitch = 0.08 } = {}) => orbit(V(x, y, 0), yaw + Math.sin(p.T * 0.4) * 0.03, pitch, d - p.t * 0.06);
const FLOOR = { floorY: -1.0 };

// llaves con cortes al azar (para la escena de las 100.000)
function llaveRandom(seed) {
  const cortes = G.CORTES.map((_, i) => -0.3 + Math.floor(hash(seed * 7 + i) * 10) * 0.035);
  const pts = G.perfil(cortes), s = new THREE.Shape();
  s.moveTo(-0.05, G.HOJA.z0); s.lineTo(G.HOJA.punta - 0.16, G.HOJA.z0);
  for (const [x, z] of [...pts].reverse()) s.lineTo(x, z);
  s.closePath();
  const hoja = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xf2d06b, metalness: 0.6, roughness: 0.3, flatShading: true }));
  hoja.position.z = -0.1;
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.24, 20), hoja.material); cab.rotation.x = Math.PI / 2; cab.position.set(-1.15, -0.17, 0);
  const hombro = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.24), hoja.material); hombro.position.set(-0.27, -0.17, 0);
  const ag = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0x161c30 })); ag.rotation.x = Math.PI / 2; ag.position.set(-1.55, -0.17, 0);
  const k = new THREE.Group(); k.add(hoja, cab, hombro, ag); return k;
}

// ---------- cerrojo egipcio ----------
function egipto() {
  return group('egipto', (gr) => {
    const puerta = pieza('eg_puerta'), soporte = pieza('eg_soporte'), grapa = pieza('eg_grapa');
    const movil = new THREE.Group(); movil.name = 'movil';
    const cerrojo = pieza('eg_cerrojo'); movil.add(cerrojo);
    const llave = pieza('eg_llave'); llave.name = 'llave'; gr.add(llave);
    const pins = [-1.2, -0.6, 0, 0.6].map((x) => { const m = pieza('eg_pin', 0, 6, 0); m.position.x = x; gr.add(m); return m; });
    gr.add(puerta, soporte, grapa, movil);
    gr.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    gr.userData = { movil, llave, pins };
  });
}

// ---------- escenas ----------
export const ANIM_CER = {
  // 1. la mano mete la llave en la cerradura; "cerradura" empuja la cámara a la ranura
  cer_gancho(g, p) {
    R.fondo(g, p.T);
    const entra = smooth(clamp((p.t - 0.15) / 1.5)), z = cueK(p, 'cerradura', 0.8, 0.5);
    const giro = 0;
    pose({ entra, conMano: true, giro });
    orbit(V(lerp(-2.6, -1.5, z), lerp(-0.6, 0.05, z), 0), lerp(-2.2, -2.05, z) - p.t * 0.04, 0.2, lerp(22, 10, out(z)) - p.t * 0.25);
    paint(g, FLOOR);
    const k = cueK(p, 'tu', 1.6, 0.3);
    if (k > 0) { const [x, y] = P2(G.X0, 0.1); g.save(); g.strokeStyle = '#ffc94a'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 150 * back(k), 0, TAU * out(k)); g.stroke(); g.restore(); }
    g.globalAlpha = 1 - out(p.t / 0.3); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  },
  // 2. la llave sale y se mide; en "cortarla" un láser parte la cerradura y la mitad delantera sale
  cer_mide(g, p) {
    R.fondo(g, p.T);
    // la llave sale entera, sube por encima de la torre y se coloca encima para medirla
    const sale = smooth(clamp(p.t / 0.5)), sube = smooth(clamp((p.t - 0.45) / 0.45)), corte = cueK(p, 'cortarla', 2.6, 0.9), laser = cueK(p, 'cortarla', 2.6, 0.35);
    const { u } = pose({ entra: 1 - sale, corte });
    u.llave.position.x = lerp(u.llave.position.x, G.X0, sube); u.llave.position.y = sube * 2.8;
    camLado(p, { x: -0.2, y: 1.2, d: 15.5, yaw: lerp(-0.7, 0, smooth(clamp(p.t / 1.2))) });
    paint(g, FLOOR);
    // regla con las alturas de los dientes (en "mide")
    const m = cueK(p, 'mide', 0.8, 0.5);
    if (m > 0 && corte < 0.6) {
      const kx = u.llave.position.x, ky = u.llave.position.y;
      g.save(); g.globalAlpha = 1 - corte;
      G.PIN_XK.forEach((xk, i) => {
        const q = clamp(m * 5 - i); if (q <= 0) return;
        const [ax, ay] = P2(kx + xk, ky + G.CORTES[i]), [bx, by] = P2(kx + xk, ky + 0.42);
        g.strokeStyle = '#7ee8ff'; g.lineWidth = 6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax, lerp(ay, by, q)); g.stroke();
        g.fillStyle = '#7ee8ff'; g.fillRect(ax - 14, ay - 3, 28, 6);
        hud((c) => texto8(c, String(Math.round((G.CORTES[i] + 0.5) * 10)), bx, by - 46, { s: 5, color: C8.cianClaro, align: 'center' }));
      });
      g.restore();
    }
    if (laser > 0 && laser < 1) { // láser que baja por el plano de corte
      const [, y0] = P2(0, 2.6), [, y1] = P2(0, -1.2), y = lerp(y0, y1, laser);
      g.save(); g.fillStyle = '#ff5040'; g.shadowColor = '#ff5040'; g.shadowBlur = 40; g.fillRect(60, y - 6, W - 120, 12); g.restore();
    }
  },
  // 3. rotor y cuerpo
  cer_partes(g, p) {
    R.fondo(g, p.T);
    const { u } = pose({ corte: 1, llave: false, sinPines: true });
    const kr = cueK(p, 'rotor', 1.4), kc = cueK(p, 'cuerpo', 2.6);
    brillo(u.rotor, 0xffa040, 0.55 * kr * (0.6 + 0.4 * Math.sin(p.T * 6)) * (1 - kc * 0.7));
    brillo(u.cuerpoT, 0x7ee8ff, 0.35 * kc * (0.6 + 0.4 * Math.sin(p.T * 6)));
    u.rotor.rotation.x = 0; // el rotor vacío sí podría girar: se marca su eje
    camLado(p, { x: 0, y: 0.5, d: 15 });
    paint(g, FLOOR);
    if (kr > 0) { const [x, y] = P2(0.9, -0.2); const [tx, ty] = P2(0.4, 0.1); R.etiqueta(g, 'Rotor', x + 120, y + 260, tx, ty, kr); }
    if (kc > 0) { const [tx, ty] = P2(-0.2, 1.5); R.etiqueta(g, 'Cuerpo', tx - 170, ty - 300, tx, ty, kc); }
    if (kr > 0) { // flechas de giro alrededor del eje
      const [cx, cy] = P2(G.X0 + G.LARGO + 0.1, 0); g.save(); g.globalAlpha = kr * (1 - kc); g.strokeStyle = '#ffa040'; g.lineWidth = 8;
      g.beginPath(); g.ellipse(cx, cy, 60, 150, 0, -1.2 + p.T * 3, 1.6 + p.T * 3); g.stroke(); g.restore();
    }
  },
  // 4. cinco agujeros, los pines caen, los muelles empujan
  cer_pines(g, p) {
    R.fondo(g, p.T);
    const kp = clamp((p.t - p.cue('pines', 2.2) + 0.1) / 0.9), km = cueK(p, 'muelle', 3.2, 0.5);
    const { u } = pose({ corte: 1, llave: false, caida: kp });
    u.muelles.forEach((m, i) => { m.visible = km > 0 && kp > 0; m.scale.y *= lerp(1.6, 1, out(km)); if (km < 1) m.position.y = u.pinsB[i].position.y + G.L_SUP; });
    camLado(p, { x: -0.05, y: 0.95, d: lerp(13, 10.5, smooth(clamp(p.t / 2))) });
    paint(g, FLOOR);
    const ka = cueK(p, 'agujeros', 0.9, 0.8);
    G.PIN_X.forEach((x, i) => {
      const q = clamp(ka * 5 - i) * (1 - kp); if (q <= 0) return;
      const [sx, sy] = P2(x, 1.1); g.save(); g.strokeStyle = '#ffc94a'; g.lineWidth = 6; g.strokeRect(sx - 34, sy - 170 * q, 68, 340 * q); g.restore();
      hud((c) => texto8(c, String(i + 1), sx, sy - 210, { s: 6, color: C8.amarillo, align: 'center' }));
    });
    if (km > 0) { const [tx, ty] = P2(G.PIN_X[4], 1.65); R.etiqueta(g, 'Muelle', tx + 150, ty - 260, tx + 10, ty, km); }
    if (kp > 0.6) { const [tx, ty] = P2(G.PIN_X[0], 0.3); R.etiqueta(g, 'Pines', tx - 120, ty + 330, tx, ty, clamp((kp - 0.6) / 0.3)); }
  },
  // 5. sin llave: los pines de arriba cruzan la línea → el rotor no gira
  cer_bloqueo(g, p) {
    R.fondo(g, p.T);
    const kc = cueK(p, 'caballo', 1.6, 0.5), kg = p.t - p.cue('gira', 3.2);
    const amago = kg > 0 ? Math.sin(clamp(kg / 0.5) * Math.PI) * 0.045 * (kg < 1 ? 1 : 0) : 0;
    const { u } = pose({ corte: 1, llave: false });
    u.rotor.rotation.x = amago;
    u.pinsB.forEach((b) => brillo(b, 0xe8503a, 0.7 * kc));
    camLado(p, { x: -0.05, y: 0.75, d: lerp(12, 10.5, smooth(clamp(p.t / 3))) });
    paint(g, FLOOR);
    lineaCorte(g, kc);
    if (kc > 0) { const [tx, ty] = P2(G.X0 + G.LARGO, G.R_ROTOR); R.etiqueta(g, 'Línea de corte', 760, ty + 300, tx - 30, ty, kc); }
    if (kg > 0 && kg < 0.7) { const [cx, cy] = P2(G.PIN_X[2], G.R_ROTOR); g.save(); g.strokeStyle = '#e8503a'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, 90 + kg * 160, 0, TAU); g.stroke(); g.restore(); }
    PULSO(g, kg > 0 && kg < 0.8 ? 0.35 * (1 - kg / 0.8) : 0);
  },
  // 6. ESTRELLA: la llave entra y cada pin sube y baja por las rampas de verdad
  cer_llave(g, p) {
    R.fondo(g, p.T);
    const entra = smooth(clamp((p.t - 0.1) / (p.d - 0.25)));
    const { u, bases, kx } = pose({ corte: 1, entra });
    const punta = kx + G.HOJA.punta;
    const zd = Math.sin(clamp((p.t - p.cue('diente', 0.6)) / 0.6) * Math.PI);
    camLado(p, { x: clamp(punta - 0.5, -0.9, 0.3), y: lerp(0.6, 0.2, zd), d: 10.5 - zd * 3.5, yaw: 0.1 });
    paint(g, FLOOR);
    lineaCorte(g, 1);
    // el pin que más sube en este momento, señalado
    const kd = cueK(p, 'diente', 0.6, 0.3);
    if (kd > 0) {
      let i = 0, best = -1; G.PIN_X.forEach((x, j) => { const v = Math.abs(x - punta + 0.3); if (punta > x && (best < 0 || v < best)) { best = v; i = j; } });
      const [sx, sy] = P2(G.PIN_X[i], bases[i]); g.save(); g.globalAlpha = kd; g.strokeStyle = '#7ee8ff'; g.lineWidth = 7; g.beginPath(); g.arc(sx, sy, 60, 0, TAU); g.stroke(); g.restore();
    }
  },
  // 7. los cinco huecos quedan en la línea de corte
  cer_linea(g, p) {
    R.fondo(g, p.T);
    const kj = cueK(p, 'justo', 1.6, 0.4), kl = cueK(p, 'línea', 2.4, 0.6);
    pose({ corte: 1, entra: 1 });
    camLado(p, { x: -0.02, y: G.R_ROTOR, d: lerp(11.5, 10, smooth(clamp(p.t / 2.5))) - 3 * out(kj) * (1 - kl * 0.6), pitch: 0.04 });
    paint(g, FLOOR);
    lineaCorte(g, 1, { solida: kl > 0, color: kl > 0 ? '#ffe680' : '#ffc94a' });
    G.PIN_X.forEach((x, i) => {
      const q = clamp(kj * 5 - i); if (q <= 0) return;
      const [sx, sy] = P2(x, G.R_ROTOR); g.save(); g.fillStyle = '#ffffff'; g.shadowColor = '#7ee8ff'; g.shadowBlur = 40; g.fillRect(sx - 40 * q, sy - 6, 80 * q, 12); g.restore();
    });
  },
  // 8. cinco de cinco → el rotor gira con la llave (vista de la cara, mano girando)
  cer_gira(g, p) {
    R.fondo(g, p.T);
    const tg = p.cue('gira', 1.4), kgi = clamp((p.t - tg) / 0.55), clac = cueK(p, 'clac', 2.0, 0.25);
    const n = Math.min(5, Math.floor(p.t / 0.2) + 1);
    if (p.t < tg - 0.05) {
      // corte: cada hueco se enciende en la línea con el contador
      pose({ corte: 1, entra: 1 });
      camLado(p, { x: -0.02, y: G.R_ROTOR, d: 10.5, pitch: 0.04 });
      paint(g, FLOOR); lineaCorte(g, 1, { solida: n === 5, color: n === 5 ? '#4ec060' : '#ffc94a' });
      G.PIN_X.slice(0, n).forEach((x) => { const [sx, sy] = P2(x, G.R_ROTOR); g.save(); g.fillStyle = '#ffffff'; g.shadowColor = '#4ec060'; g.shadowBlur = 40; g.fillRect(sx - 40, sy - 6, 80, 12); g.restore(); });
      hud((c) => { caja8(c, 760, 360, 220, 90); texto8(c, `${n}/5`, 870, 384, { s: 8, color: n === 5 ? '#4ec060' : C8.amarillo, align: 'center' }); });
      return;
    }
    // cara de la cerradura: la mano gira la llave y el rotor (con su muesca) gira 90° con ella
    pose({ entra: 1, giro: -out(kgi) * Math.PI / 2 });
    orbit(V(-1.5, 0.1, 0), -1.75 - p.t * 0.03, 0.42, 13 - clac * 0.8 + (clac > 0 ? Math.sin(clamp(clac) * Math.PI) * 0.4 : 0));
    paint(g, FLOOR);
    if (kgi > 0 && kgi < 1) { const [cx, cy] = P2(G.X0, 0); g.save(); g.strokeStyle = '#4ec060'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, 220, -Math.PI / 2 - out(kgi) * Math.PI / 2, -Math.PI / 2); g.stroke(); g.restore(); }
    if (clac > 0 && clac < 1) hud((c) => texto8(c, '¡CLAC!', 540, 1160, { s: 14, color: C8.amarillo, align: 'center', sombra: C8.negro }));
  },
  // 9. llave mala: el tercer pin se pasa 0,7 mm y cruza la línea → bloqueo
  cer_falla(g, p) {
    R.fondo(g, p.T);
    const entra = smooth(clamp(p.t / 1.3)), kd = cueK(p, 'décimas', 1.8, 0.5), kb = p.t - p.cue('bloquea', 4.2);
    const amago = kb > 0 && kb < 1 ? Math.sin(clamp(kb / 0.45) * Math.PI) * 0.04 : 0;
    const { u, bases } = pose({ corte: 1, entra, mala: true });
    u.rotor.rotation.x = amago;
    brillo(u.pinsA[2], 0xe8503a, kd * 0.8);
    brillo(u.km, 0xe8503a, 0.25 * (1 - kd));
    camLado(p, { x: lerp(-0.05, G.PIN_X[2], smooth(kd)), y: lerp(0.7, G.R_ROTOR, smooth(kd)), d: lerp(11.5, 5.5, smooth(kd)) });
    paint(g, FLOOR);
    lineaCorte(g, 1, { color: kb > 0 ? '#e8503a' : '#ffc94a' });
    if (kd < 1) { // marca el diente que se pasa mientras la llave entra
      const [dx, dy] = P2(u.llave.position.x + G.PIN_XK[2], G.CORTES_MAL[2]);
      g.save(); g.globalAlpha = 1 - kd; g.strokeStyle = '#e8503a'; g.lineWidth = 8; g.beginPath(); g.arc(dx, dy, 46, 0, TAU); g.stroke();
      g.fillStyle = '#e8503a'; g.beginPath(); g.moveTo(dx, dy + 60); g.lineTo(dx - 22, dy + 100); g.lineTo(dx + 22, dy + 100); g.fill(); g.restore();
    }
    if (kd > 0) {
      const [sx, sy] = P2(G.PIN_X[2], G.R_ROTOR + 0.035), [tx] = P2(G.PIN_X[2] + 0.35, 0);
      g.save(); g.globalAlpha = kd; g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.arc(sx, sy, 130, 0, TAU); g.stroke(); g.restore();
      R.etiqueta(g, '+0,7 mm', tx + 120, sy - 330, sx + 40, sy - 20, kd);
    }
    PULSO(g, kb > 0 && kb < 0.9 ? 0.4 * (1 - kb / 0.9) : 0);
  },
  // 10. cien mil llaves distintas
  cer_cuenta(g, p) {
    R.fondo(g, p.T);
    const Gk = group('llaves', (gr) => { for (let i = 0; i < 30; i++) { const k = llaveRandom(i + 1); k.name = 'k' + i; gr.add(k); } });
    only('llaves');
    const visibles = Math.min(30, Math.floor(1 + p.t * 9));
    Gk.children.forEach((k, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      k.visible = i < visibles; k.position.set(col ? 3.0 : -2.6, 7 - row * 2.1 + p.t * 1.5, 0); k.rotation.set(0, 0, col ? 0.06 : -0.06);
      const s = i === visibles - 1 ? back(clamp((p.t * 9 - i) / 1)) : 1; k.scale.setScalar(Math.max(0.01, s));
    });
    orbit(V(0.2, 0, 0), 0.0, 0.0, 40, 28);
    paint(g, { shadow: false });
    const kc = clamp((p.t - p.cue('cien', 2.6) + 1.6) / 1.6), n = Math.round(Math.pow(kc, 3) * 100000);
    const kx = clamp((p.t - 0.3) / 1.2);
    g.save(); const sb = g.createLinearGradient(0, 0, 0, 340); sb.addColorStop(0, 'rgba(7,8,13,0.95)'); sb.addColorStop(1, 'rgba(7,8,13,0)'); g.fillStyle = sb; g.fillRect(0, 0, W, 340); g.restore();
    hud((c) => { caja8(c, 90, 960, 900, 110); for (let j = 0; j < 5; j++) { const on = kx * 5 > j; texto8(c, '10', 170 + j * 180, 990, { s: 8, color: on ? C8.amarillo : '#3e4864', align: 'center' }); if (j < 4) texto8(c, '×', 260 + j * 180, 994, { s: 6, color: on ? C8.crema : '#3e4864', align: 'center' }); } });
    hud((c) => { const txt = n.toLocaleString('es-ES'), s = 14, w = ancho8(txt, s) + 80; caja8(c, 540 - w / 2, 1180, w, 160); texto8(c, txt, 540, 1236, { s, color: kc >= 1 ? '#4ec060' : C8.amarillo, align: 'center' }); texto8(c, 'LLAVES DISTINTAS', 540, 1370, { s: 5, align: 'center' }); });
  },
  // 11. el cerrojo egipcio de madera
  cer_egipto(g, p) {
    R.fondo(g, p.T);
    const E = egipto(); only('egipto'); const u = E.userData;
    const ke = cueK(p, 'egipcios', 2.4, 0.5), entra = smooth(clamp((p.t - p.cue('egipcios', 2.4)) / 1.0)), sube = cueK(p, 'madera', 4.0, 0.45), abre = smooth(clamp((p.t - p.cue('madera', 4.0) - 0.5) / 0.8));
    const dx = (1 - entra) * 5;
    u.llave.position.set(dx + abre * 1.6, sube * 0.36, 0);
    u.movil.position.x = abre * 1.6;
    const ped = [-1.2, -0.6, 0, 0.6];
    // sin llave debajo, los pines caen 0,35 dentro del cerrojo; las clavijas los empujan hasta su cara de arriba
    u.pins.forEach((m, i) => m.position.set(ped[i], 0.15 + (dx < 0.05 ? sube * 0.36 : 0), 0));
    orbit(V(-0.6 + abre * 0.5, 0.9, 0), Math.sin(p.T * 0.3) * 0.08, 0.06, lerp(36, 30, smooth(ke)) - p.t * 0.1);
    paint(g, { floorY: -3.3 });
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(255,224,170,${0.08 * ke})`; g.fillRect(0, 0, W, H); g.restore(); // tono antiguo
    if (ke > 0) hud((c) => { const txt = 'HACE MILES DE AÑOS', s = 6, w = ancho8(txt, s) + 60, q = out(ke); caja8(c, 540 - w * q / 2, 1240, w * q, 80); texto8(c, txt, 540, 1268, { s, color: C8.amarillo, align: 'center', chars: Math.ceil(q * txt.length) }); });
    if (sube > 0) { const [tx, ty] = P2(-0.6, 1.3); R.etiqueta(g, 'Pines de madera', 540, ty - 420, tx, ty, sube); const [lx, ly] = P2(3.5, -0.35); R.etiqueta(g, 'Llave', lx, ly + 300, lx, ly, sube); }
  },
  // 12. CTA + vuelta al plano inicial
  cer_cierre(g, p) {
    const fin = p.d - 0.85;
    if (p.t >= fin) { const q = { ...p, t: (p.t - fin) * 0.8 + 0.35, cue: () => 9 }; return ANIM_CER.cer_gancho(g, q); }
    R.fondo(g, p.T);
    pose({ entra: 1, conMano: true });
    orbit(V(-2.6, -0.6, 0), -2.2, 0.2, 22); paint(g, FLOOR);
    R.hojaCompartir(g, p.t);
    const kl = clamp((p.t - p.cue('llaves', 1.2) + 0.15) / 0.5);
    if (kl > 0) { // una llave cae y rebota sobre el primer contacto
      const y = lerp(-120, 1205, Math.min(1, kl * kl)) - (kl >= 1 ? 0 : 0), bote = kl >= 1 ? Math.abs(Math.sin((p.t - p.cue('llaves', 1.2) - 0.35) * 9)) * 30 * Math.exp(-(p.t - p.cue('llaves', 1.2)) * 4) : 0;
      g.save(); g.translate(250, y - bote); g.rotate(-0.6 + kl * 0.9); g.fillStyle = '#f2d06b'; g.strokeStyle = '#0e0a09'; g.lineWidth = 6;
      g.beginPath(); g.arc(-60, 0, 42, 0, TAU); g.rect(-24, -12, 120, 24); g.fill(); g.stroke();
      g.fillRect(40, 12, 14, 18); g.fillRect(70, 12, 14, 12); g.fillStyle = '#161c30'; g.beginPath(); g.arc(-72, 0, 13, 0, TAU); g.fill(); g.restore();
    }
  },
};
