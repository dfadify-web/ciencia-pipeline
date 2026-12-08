// Genera cerradura.sculta a partir de las medidas de lib/cerradura_geo.mjs (mismas cifras que usa la animación).
// node modelos/gen_cerradura.mjs > modelos/cerradura.sculta
import * as G from '../../skills/ciencia-reels/lib/cerradura_geo.mjs';

const f = (v) => +v.toFixed(4);
const pts = (a) => '[' + a.map(([x, y]) => `(${f(x)},${f(y)})`).join(',') + ']';
const L = [];
const o = (s) => L.push(s);
o('# Cilindro de pines (corte por la mitad). 1 = 1 cm. X = eje del rotor, Z arriba. Mitades: _tras (y>0, se queda) y _del (y<0, se retira).');
o('# Referencias: cilindro estándar (rotor Ø12,7 mm, pines cada 3,96 mm, 5 pilas: pin de llave + pin superior + muelle).');
o(`def mitad_tras() = box(6, 3, 6, at=(0, 1.5, 0))`);
o(`def mitad_del() = box(6, 3, 6, at=(0, -1.5, 0))`);
// cuerpo: tubo + torre de las cámaras, ceja frontal, taladro del rotor y cámaras de los pines
const camaras = G.PIN_X.map((x) => `cut(cyl(${G.R_PIN + 0.012}, 1.72, segs=16, at=(${f(x)}, 0, 1.06)))`).join(' | ');
o(`def cuerpo() = cyl(${G.R_CUERPO}, ${G.LARGO}, segs=40, axis=x) | add(box(${G.LARGO}, 0.86, ${f(G.TORRE + 0.12)}, at=(0, 0, ${f((G.TORRE + 0.12) / 2)}))) | bevel(sharp, 0.03) | add(pipe(1.08, ${G.R_ROTOR + 0.02}, 0.12, segs=40) | rot(0, 90, 0) | move(${f(G.X0 - 0.06)}, 0, 0)) | cut(cyl(${G.R_ROTOR + 0.004}, 3.2, segs=40, axis=x)) | ${camaras}`);
o(`cer_cuerpo_tras = cuerpo() | intersect(mitad_tras()) | mat("niquel", color=(0.42,0.46,0.55), metallic=0.7, roughness=0.45)`);
o(`cer_cuerpo_del = cuerpo() | intersect(mitad_del()) | mat("niquel2", color=(0.42,0.46,0.55), metallic=0.7, roughness=0.45)`);
// rotor: cilindro de latón con la ranura de la llave y los agujeros de los pines; cara con collar
const agujeros = G.PIN_X.map((x) => `cut(cyl(${G.R_PIN + 0.012}, 1.2, segs=16, at=(${f(x)}, 0, 0.6)))`).join(' | ');
o(`def rotor() = cyl(${G.R_ROTOR}, ${G.LARGO}, segs=40, axis=x) | add(cyl(${G.R_ROTOR + 0.05}, 0.06, segs=40, axis=x, at=(${f(G.X0 - 0.03)}, 0, 0))) | cut(box(3.2, ${G.CANAL.ancho}, ${f(G.CANAL.z1 - G.CANAL.z0)}, at=(0, 0, ${f((G.CANAL.z1 + G.CANAL.z0) / 2)}))) | cut(box(3.2, 0.34, 0.16, at=(0, 0.06, -0.3))) | ${agujeros} | cut(box(0.1, 0.12, 0.14, at=(${f(G.X0 - 0.03)}, 0, ${f(G.R_ROTOR + 0.02)})))`);
// forro oscuro del fondo de la ranura (para que la llave y los pines se lean dentro del canal)
o(`cer_canal = box(${G.LARGO}, 0.02, ${f(G.CANAL.z1 - G.CANAL.z0)}, at=(0, ${f(G.CANAL.ancho / 2 + 0.012)}, ${f((G.CANAL.z1 + G.CANAL.z0) / 2)})) | mat("canal", color=(0.16,0.12,0.1), roughness=0.9)`);
o(`cer_rotor_tras = rotor() | intersect(mitad_tras()) | mat("laton", color=(0.62,0.40,0.2), metallic=0.4, roughness=0.55)`);
o(`cer_rotor_del = rotor() | intersect(mitad_del()) | mat("laton2", color=(0.62,0.40,0.2), metallic=0.4, roughness=0.55)`);
// leva trasera (gira con el rotor y mueve el pestillo)
o(`cer_leva = cyl(0.5, 0.14, segs=32, axis=x) | add(box(0.14, 0.34, 0.5, at=(0, 0, -0.55))) | add(cyl(0.25, 0.12, segs=24, axis=x, at=(-0.1, 0, 0))) | mat("acero", color=(0.45,0.47,0.52), metallic=0.9, roughness=0.4) | move(${f(G.X0 + G.LARGO + 0.08)}, 0, 0)`);
// pines de llave (latón, punta cónica), uno por largo; base en z=0
G.L_LLAVE.forEach((l, i) => o(`cer_pinA${i} = revolve([(0,0),(0.05,0),(${G.R_PIN},0.05),(${G.R_PIN},${f(l - 0.012)}),(${f(G.R_PIN - 0.012)},${f(l)}),(0,${f(l)})], segs=14) | mat("pinA", color=(0.32,0.46,0.78), metallic=0.3, roughness=0.45) | move(${f(5 + i)}, 0, 0)`));
// pin superior (acero), base en z=0
o(`cer_pinB = cyl(${G.R_PIN}, ${G.L_SUP}, segs=14, at=(0, 0, ${G.L_SUP / 2})) | bevel(top_rim, 0.015) | mat("pinB", color=(0.78,0.8,0.84), metallic=0.4, roughness=0.35) | move(11, 0, 0)`);
// muelle: hélice de alto 1 (se escala en Z), 7 espiras
const hel = []; for (let i = 0; i <= 7 * 16; i++) { const a = (i / 16) * Math.PI * 2; hel.push(`(${f(Math.cos(a) * 0.075)},${f(Math.sin(a) * 0.075)},${f(0.02 + (i / (7 * 16)) * 0.96)})`); }
o(`cer_muelle = tube([${hel.join(',')}], r=0.018) | mat("muelle", color=(0.7,0.72,0.78), metallic=0.9, roughness=0.35) | move(12, 0, 0)`);
// llaves: hoja con el perfil de cortes + cabeza con agujero; hombro en x = 0
const llave = (cortes, nom, dx) => {
  const top = G.perfil(cortes), hoja = [...top, [G.HOJA.punta - 0.16, G.HOJA.z0], [-0.05, G.HOJA.z0]];
  o(`${nom} = extrude2d(${pts(hoja)}, -0.1, 0.1) | rot(90, 0, 0) | add(box(0.5, 0.24, 1.0, at=(-0.27, 0, -0.17)) | bevel(sharp, 0.05)) | add(cyl(0.78, 0.24, segs=28, axis=y, at=(-1.15, 0, -0.17)) | cut(cyl(0.2, 1, segs=20, axis=y, at=(-1.55, 0, -0.17))) | bevel(sharp, 0.04)) | cut(box(2.4, 0.06, 0.08, at=(1.2, -0.1, -0.3))) | mat("llave", color=(0.9,0.76,0.42), metallic=0.4, roughness=0.4) | move(0, 0, ${dx})`);
};
llave(G.CORTES, 'cer_llave', 4);
llave(G.CORTES_MAL, 'cer_llave_mala', 6);
console.log(L.join('\n'));
