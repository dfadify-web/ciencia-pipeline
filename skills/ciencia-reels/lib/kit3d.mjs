// Piezas 3D reutilizables para cualquier vídeo (estilo resulta / PorQueTePasa).
// - tramo/codo: brazos y palancas por cinemática inversa de dos huesos.
// - makeMano: mano low poly que sujeta un cilindro en pinza (en el marco del objeto).
// - corteTexturado: corta modelos con un plano y rellena la cara del corte con un dibujo (anatomía, interior de máquina…).
// - interiorTexto: textura de canvas para dibujar el interior en coordenadas del modelo.
import { THREE } from './tres.mjs';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// coloca un cilindro unitario (eje Y, altura 1) entre a y b
export function tramo(mesh, a, b) {
  mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.scale.set(1, a.distanceTo(b), 1);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
}
// articulación intermedia (codo/rodilla) para unir S y W con huesos L1, L2; se dobla hacia "pole"
export function codo(S, Wr, L1, L2, pole) {
  const d = Wr.clone().sub(S), len = Math.min(d.length(), L1 + L2 - 1e-4), dir = d.normalize();
  const cosA = clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const pp = pole.clone().sub(S); pp.addScaledVector(dir, -pp.dot(dir)).normalize();
  return S.clone().addScaledVector(dir, L1 * cosA).addScaledVector(pp, L1 * sinA);
}
export const matPiel = (color = 0xeeb08c) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });

// mano en pinza sobre un cilindro de radio r: +Y a lo largo del objeto, +X = lado del pulgar
export function makeMano(r = 0.01, color = 0xeeb08c) {
  const m = new THREE.Group(), piel = matPiel(color);
  const palma = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.05, 0.048), piel); palma.position.set(-0.03, -0.036, 0.018); palma.rotation.z = 0.35; m.add(palma);
  const dedo = (pts, rr) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.05, 1, 6), piel); tramo(c, V(...pts[i]), V(...pts[i + 1])); m.add(c);
      const k = new THREE.Mesh(new THREE.SphereGeometry(rr * 1.08, 6, 4), piel); k.position.set(...pts[i + 1]); m.add(k);
    }
  };
  dedo([[-0.012, -0.028, 0.036], [0.004, -0.006, 0.026], [r + 0.005, 0.012, 0.008]], 0.0072);
  dedo([[-0.042, -0.012, 0.032], [-0.03, 0.006, 0.024], [-(r + 0.005), 0.016, 0.01]], 0.0066);
  for (const [z, l] of [[0.016, 0.026], [0.002, 0.024], [-0.011, 0.02]]) dedo([[-0.046, -0.016, z], [-0.05, 0.0, z], [-0.04, l * 0.2 - 0.01, z]], 0.006);
  m.userData.muneca = V(-0.04, -0.072, 0.024);
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return m;
}

// textura en coordenadas del modelo: rect = { x0, x1, y0, y1, ppu } ; pinta(ctx, X, Y, S) dibuja con esas conversiones
export function interiorTexto(rect, pinta) {
  const cv = document.createElement('canvas');
  cv.width = Math.round((rect.x1 - rect.x0) * rect.ppu); cv.height = Math.round((rect.y1 - rect.y0) * rect.ppu);
  const X = (x) => (x - rect.x0) * rect.ppu, Y = (y) => (rect.y1 - y) * rect.ppu, S = (v) => v * rect.ppu;
  pinta(cv.getContext('2d'), X, Y, S);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Corta las mallas con "plano" (se ve la mitad del fondo) y rellena el hueco SOLO dentro de su silueta con la textura.
// mallas: Mesh cerradas (watertight, p. ej. de Sculta). Devuelve { grupo, cara } ; mover cara.position.z con el plano.
export function corteTexturado(mallas, plano, tex, rect) {
  const grupo = new THREE.Group();
  const sten = (geo, side, op) => {
    const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side, clippingPlanes: [plano],
      stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
    const s = new THREE.Mesh(geo, m); s.renderOrder = 1; return s;
  };
  for (const m of mallas) {
    m.material = m.material.clone(); m.material.clippingPlanes = [plano]; m.material.clipShadows = true; grupo.add(m);
    if (m.userData.relleno !== false) grupo.add(sten(m.geometry, THREE.BackSide, THREE.IncrementWrapStencilOp), sten(m.geometry, THREE.FrontSide, THREE.DecrementWrapStencilOp));
  }
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(rect.x1 - rect.x0, rect.y1 - rect.y0), new THREE.MeshBasicMaterial({ map: tex,
    stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }));
  cara.position.set((rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2, 0); cara.renderOrder = 2;
  cara.onAfterRender = (r) => r.clearStencil();
  grupo.add(cara);
  return { grupo, cara };
}
