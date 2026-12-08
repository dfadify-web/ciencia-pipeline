// Motor 3D para los vídeos: Three.js renderizado a un canvas WebGL y pegado en el canvas 2D del vídeo.
// Todo es función de t: cada fotograma se recoloca la escena entera (los workers renderizan desordenados).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { THREE, RoundedBoxGeometry };
const W = 1080, H = 1920;
let ST = null;
// estilo: pixel = tamaño del píxel (1 = sin pixelar); se fija antes del primer stage()
export const ESTILO = { pixel: 1, niveles: 7, escala: 1 }; // escala < 1: el 3D se dibuja más pequeño (el pixel art lo baja igual a 270x480) // el pixel art se aplica al fotograma entero (pixel.mjs)
// modelos .glb (hechos con Sculta) cargados antes de pintar
export const MODELOS = {};
export async function preload(files) {
  const L = new GLTFLoader();
  for (const f of files) {
    const g = await L.loadAsync(f);
    g.scene.traverse((o) => { if (o.isMesh) { MODELOS[o.name] = o; o.material.flatShading = true; o.material.needsUpdate = true; } });
  }
}
// copia de una pieza (malla), desplazada para quitar su posición en la hoja de modelado
export function pieza(name, dx = 0, dy = 0, dz = 0) {
  const src = MODELOS[name]; if (!src) throw new Error('falta el modelo ' + name);
  const m = new THREE.Mesh(src.geometry.clone().applyMatrix4(src.matrixWorld).translate(dx, dy, dz), src.material.clone());
  m.castShadow = true; m.receiveShadow = true; m.name = name; return m;
}
// tramado ordenado 4x4 (Bayer) para el aspecto 8 bits
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);

export function stage() {
  if (ST) return ST;
  const px = ESTILO.pixel === 1 ? 1 / ESTILO.escala : ESTILO.pixel, w = Math.round(W / px), h = Math.round(H / px);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: px === 1, alpha: true, preserveDrawingBuffer: true, stencil: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  const small = document.createElement('canvas'); small.width = w; small.height = h;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0); renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(28, W / H, 0.01, 100);
  // luz principal con sombras, contraluz cálido y relleno frío (como sus renders)
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2.5, 4, 3); key.castShadow = true;
  key.shadow.mapSize.set(ESTILO.escala < 1 ? 1024 : 2048, ESTILO.escala < 1 ? 1024 : 2048); key.shadow.radius = 6; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 15 });
  const rim = new THREE.DirectionalLight(0xffb066, 1.6); rim.position.set(-3, 2, -3);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.5); fill.position.set(-2, -1, 3);
  scene.add(key, rim, fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.38 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  ST = { renderer, scene, camera, key, floor, canvas, small, sg: small.getContext('2d', { willReadFrequently: true }), groups: {} };
  return ST;
}

// enseña solo el grupo pedido (los demás se quedan cargados pero ocultos)
export function only(name) { for (const [k, g] of Object.entries(stage().groups)) g.visible = k === name; }
export function group(name, build) {
  const st = stage();
  if (!st.groups[name]) { const g = new THREE.Group(); build(g); st.scene.add(g); st.groups[name] = g; }
  return st.groups[name];
}
// cámara mirando a target desde una órbita (yaw, pitch en radianes, dist)
export function orbit(target, yaw, pitch, dist, fov = 28) {
  const c = stage().camera; c.fov = fov; c.updateProjectionMatrix();
  c.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  c.lookAt(target);
}
export function paint(g, { floorY = 0, shadow = true } = {}) {
  const st = stage(); st.floor.position.y = floorY; st.floor.visible = shadow;
  st.renderer.render(st.scene, st.camera);
  if (ESTILO.pixel === 1) { g.drawImage(st.canvas, 0, 0, W, H); return; }
  // paleta reducida + tramado, y se amplía sin suavizar (píxeles nítidos)
  const { sg, small } = st, w = small.width, h = small.height;
  sg.clearRect(0, 0, w, h); sg.drawImage(st.canvas, 0, 0);
  const img = sg.getImageData(0, 0, w, h), d = img.data, n = ESTILO.niveles - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!d[i + 3]) continue;
    const b = BAYER[(y & 3) * 4 + (x & 3)];
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(Math.min(n, Math.max(0, d[i + c] / 255 * n + b))) * 255 / n;
    d[i + 3] = Math.round(d[i + 3] / 85) * 85;
  }
  sg.putImageData(img, 0, 0);
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H); g.imageSmoothingEnabled = sm;
}
// de mundo a píxeles de pantalla (para colocar etiquetas 2D encima)
export function toScreen(v) {
  const p = v.clone().project(stage().camera);  // independiente del tamaño del píxel
  return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H];
}

// ---------- materiales ----------
export const MAT = {
  plasticoAzul: () => new THREE.MeshPhysicalMaterial({ color: 0x1f4fe0, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  cristal: () => new THREE.MeshPhysicalMaterial({ color: 0xeef4ff, roughness: 0.06, transmission: 1, thickness: 0.02, ior: 1.45, specularIntensity: 1, side: THREE.DoubleSide }),
  metal: () => new THREE.MeshStandardMaterial({ color: 0xd9dde4, metalness: 1, roughness: 0.18 }),
  laton: () => new THREE.MeshStandardMaterial({ color: 0xe2b453, metalness: 1, roughness: 0.25 }),
  tinta: () => new THREE.MeshStandardMaterial({ color: 0x1238c8, roughness: 0.15, emissive: 0x061a66, emissiveIntensity: 0.4 }),
  blanco: () => new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.45 }),
  negro: () => new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.9 }),
  goma: (c = 0x2a2f3a) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }),
  carne: () => new THREE.MeshPhysicalMaterial({ color: 0xd8707e, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(0xffc0c8) }),
  aire: () => new THREE.MeshBasicMaterial({ color: 0x8ff0ff }),
};
