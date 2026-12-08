// Geometría compartida de la cerradura de pines (la usan el generador del modelo y las animaciones).
// Unidades: 1 = 1 cm. Ejes de Sculta: X = eje del rotor (la llave entra hacia +X), Z = arriba, Y = profundidad.
// En Three.js (glTF, Y arriba): (x, y, z)_three = (x, z, -y)_sculta.
// Medidas de referencia (cilindro de pines estándar): rotor Ø12,7 mm, separación entre pines 3,96 mm, pin Ø ~2,9 mm,
// 5 pilas de pines (pin de llave + pin superior + muelle). Aquí el pin se afina a Ø2 mm para que quepa en el canal de 2,2 mm.
export const R_ROTOR = 0.635;          // radio del rotor = altura de la LÍNEA DE CORTE sobre el eje
export const R_CUERPO = 0.95;          // radio exterior del cuerpo
export const LARGO = 2.6;              // largo del rotor (x de -1.3 a 1.3)
export const X0 = -1.3;                // cara frontal
export const PASO = 0.396;             // separación entre pines
export const PIN_X = [0, 1, 2, 3, 4].map((i) => -0.8 + i * PASO);
export const R_PIN = 0.1;
export const CANAL = { ancho: 0.22, z0: -0.55, z1: 0.3 };   // ranura de la llave en el rotor
export const TORRE = 1.9;              // techo de las cámaras de los pines
export const L_SUP = 0.5;              // pin superior (todos iguales)
export const HUECO = 0.12;
export const REPOSO = -0.4;            // sin llave, la punta de cada pin de llave baja hasta aquí (las cimas quedan bajo la línea)
// alturas de los cortes de la llave (cima de la hoja bajo cada pin)
export const CORTES = [-0.08, -0.28, 0.02, -0.2, -0.04];
export const CORTES_MAL = [-0.08, -0.28, 0.09, -0.2, -0.04]; // el 3º se pasa 0,07 (0,7 mm)
export const L_LLAVE = CORTES.map((h) => R_ROTOR - h);       // largo de cada pin de llave: con la llave buena su cima = línea de corte
export const HOJA = { z0: -0.5, top: 0.15, punta: 2.55, hombro: 0 }; // hoja en coordenadas de la llave (hombro en x=0)
export const PIN_XK = PIN_X.map((x) => x - X0);              // posición de cada pin medida desde el hombro, con la llave metida

// perfil superior de la hoja: mesetas de 0,09 bajo cada pin, flancos a 45°, cima plana como mucho a HOJA.top, punta en rampa
export function perfil(cortes = CORTES) {
  const w = 0.045, pts = [[-0.05, HOJA.top]];
  for (let i = 0; i < cortes.length; i++) {
    const x = PIN_XK[i], h = cortes[i];
    // subida/bajada desde el corte anterior
    if (i === 0) { pts.push([x - w - (HOJA.top - h), HOJA.top]); }
    else {
      const xa = PIN_XK[i - 1] + w, ha = cortes[i - 1], xb = x - w;
      const zc = (ha + h + (xb - xa)) / 2;            // donde se cruzan los dos flancos de 45°
      if (zc >= HOJA.top) { pts.push([xa + (HOJA.top - ha), HOJA.top], [xb - (HOJA.top - h), HOJA.top]); }
      else pts.push([xa + (zc - ha), zc]);
    }
    pts.push([x - w, h], [x + w, h]);
  }
  const xl = PIN_XK.at(-1) + w, hl = cortes.at(-1);
  pts.push([xl + (HOJA.top - hl) * 0.6, Math.min(HOJA.top, hl + 0.1)]);
  pts.push([HOJA.punta - 0.22, HOJA.top - 0.05], [HOJA.punta, -0.42]);
  return pts;
}
// altura de la hoja en x (coordenada de la llave); -inf fuera de la hoja
export function alturaHoja(x, pts) {
  if (x < pts[0][0] || x > pts.at(-1)[0]) return -Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [xa, za] = pts[i], [xb, zb] = pts[i + 1];
    if (x >= xa && x <= xb) return xb === xa ? Math.max(za, zb) : za + (zb - za) * (x - xa) / (xb - xa);
  }
  return -Infinity;
}
// base de cada pin de llave con la llave metida "entra" (0 = fuera, 1 = hombro tocando la cara): la punta cónica del pin
// apoya en lo más alto de la hoja bajo ella (±0,03), y nunca baja de su reposo
export function basesPines(entra, cortes = CORTES, pts = perfil(cortes)) {
  const kx = X0 - (1 - entra) * (HOJA.punta + 0.2);   // x del hombro de la llave en coordenadas de la cerradura
  return PIN_X.map((x, i) => {
    // sin llave, cada pin de llave baja hasta el fondo de su recorrido: todas las puntas a la misma altura
    const reposo = REPOSO;
    let top = -Infinity; for (const d of [-0.03, 0, 0.03]) top = Math.max(top, alturaHoja(x + d - kx, pts));
    return Math.max(reposo, top);
  });
}
