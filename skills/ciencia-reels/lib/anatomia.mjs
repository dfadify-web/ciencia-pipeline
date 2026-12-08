// Sección sagital (corte por la mitad) de cabeza, cuello y pecho, dibujada en coordenadas del modelo low poly
// (persona.sculta: cráneo centrado en (0, 1.58), cara hacia +X, boca en (0.108, 1.52), cuello x ±0.055).
// Se usa como textura del plano de corte: solo se ve dentro de la silueta del modelo cortado (stencil).

export const SAG = { x0: -0.2, x1: 0.25, y0: 0.95, y1: 1.85, ppu: 2000 }; // píxeles por unidad
const X = (x) => (x - SAG.x0) * SAG.ppu, Y = (y) => (SAG.y1 - y) * SAG.ppu, S = (v) => v * SAG.ppu;

// camino del aire: nariz → cavidad nasal → nasofaringe → laringe (entre las cuerdas) → tráquea → carina
export const AIRE = [[0.13, 1.598], [0.09, 1.606], [0.05, 1.607], [0.015, 1.598], [-0.002, 1.578], [-0.004, 1.54], [-0.002, 1.5],
  [0.012, 1.474], [0.026, 1.448], [0.031, 1.42], [0.032, 1.38], [0.032, 1.25], [0.031, 1.12], [0.03, 1.07]];
// camino de la tapa: labios → sobre la lengua → orofaringe → laringe → se atasca bajo las cuerdas vocales
export const TAPA = [[0.11, 1.53], [0.08, 1.548], [0.045, 1.554], [0.015, 1.545], [0.0, 1.52], [0.004, 1.49], [0.018, 1.465], [0.028, 1.44], [0.032, 1.41], [0.032, 1.36]];
export const PUNTOS = { traquea: [0.032, 1.3], esofago: [0.002, 1.33], epiglotis: [0.014, 1.49], laringe: [0.04, 1.43], lengua: [0.06, 1.525], nariz: [0.07, 1.61], cuerdas: [0.032, 1.43], columna: [-0.035, 1.42] };

function poly(g, pts, close = true) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); if (close) g.closePath(); }
function curva(g, pts, close = true) {
  // Catmull-Rom → Bézier, para formas orgánicas suaves
  const P = pts.map(([x, y]) => [X(x), Y(y)]), n = P.length, at = (i) => P[close ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  g.beginPath(); g.moveTo(...P[0]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (close) g.closePath();
}
const elipse = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(X(x), Y(y), S(rx), S(ry), rot, 0, Math.PI * 2); };

export function dibujaSagital(g) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  // pelo (fuera del cráneo) y tejido base: músculo y grasa del cuello y la cara
  g.fillStyle = '#3a2418'; elipse(g, -0.008, 1.6, 0.13, 0.158); g.fill();
  g.fillStyle = '#e8a48c'; g.fillRect(0, 0, g.canvas.width, Y(1.6));
  g.fillStyle = '#d98a78'; g.fillRect(0, Y(1.6), g.canvas.width, g.canvas.height);
  g.fillStyle = '#3a2418'; elipse(g, -0.008, 1.6, 0.13, 0.158); g.fill();
  // piel de la cabeza y hueso del cráneo
  g.fillStyle = '#f0b898'; elipse(g, 0, 1.58, 0.12, 0.156); g.fill();
  g.fillStyle = '#efe4c8'; elipse(g, -0.004, 1.615, 0.112, 0.123); g.fill();
  g.fillStyle = '#e0cfa6'; elipse(g, -0.004, 1.615, 0.106, 0.117); g.fill();
  // cerebro con circunvoluciones
  const cer = g.createRadialGradient(X(0), Y(1.66), 10, X(0), Y(1.66), S(0.11)); cer.addColorStop(0, '#f2c6c6'); cer.addColorStop(1, '#d99aa4');
  g.fillStyle = cer; curva(g, [[0.095, 1.62], [0.085, 1.69], [0.03, 1.728], [-0.04, 1.725], [-0.09, 1.69], [-0.1, 1.62], [-0.07, 1.58], [-0.02, 1.585], [0.03, 1.6], [0.07, 1.6]]); g.fill();
  g.strokeStyle = 'rgba(150,70,85,0.55)'; g.lineWidth = 5;
  for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.3; g.beginPath(); g.moveTo(X(-0.005 + Math.cos(a) * 0.04), Y(1.655 + Math.sin(a) * 0.025)); g.quadraticCurveTo(X(-0.005 + Math.cos(a) * 0.075), Y(1.655 + Math.sin(a) * 0.06), X(-0.005 + Math.cos(a + 0.12) * 0.09), Y(1.655 + Math.sin(a + 0.12) * 0.065)); g.stroke(); }
  g.strokeStyle = 'rgba(150,70,85,0.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(0.06), Y(1.6)); g.quadraticCurveTo(X(0.0), Y(1.64), X(-0.07), Y(1.6)); g.stroke(); // cuerpo calloso
  // cerebelo (hojas) y tronco del encéfalo
  g.fillStyle = '#d58c98'; elipse(g, -0.062, 1.572, 0.04, 0.026, -0.2); g.fill();
  g.strokeStyle = 'rgba(140,60,75,0.7)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const yy = 1.552 + i * 0.007; g.beginPath(); g.moveTo(X(-0.095), Y(yy + 0.006)); g.quadraticCurveTo(X(-0.062), Y(yy - 0.004), X(-0.03), Y(yy + 0.004)); g.stroke(); }
  g.fillStyle = '#e8b4a8'; curva(g, [[-0.018, 1.6], [-0.01, 1.57], [-0.022, 1.53], [-0.036, 1.53], [-0.038, 1.57], [-0.03, 1.6]]); g.fill();
  // columna: médula, vértebras y discos
  g.fillStyle = '#f2d98a'; g.fillRect(X(-0.072), Y(1.535), S(0.012), S(1.535 - 0.95));
  for (let y = 1.525; y > 0.95; y -= 0.03) {
    g.fillStyle = '#efe4c8'; g.beginPath(); g.roundRect(X(-0.058), Y(y), S(0.036), S(0.023), 10); g.fill();
    g.strokeStyle = '#c9b48a'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#9fb3c8'; g.fillRect(X(-0.056), Y(y - 0.023), S(0.032), S(0.006));
  }
  // cavidad nasal con cornetes
  g.fillStyle = '#5a1622'; curva(g, [[0.128, 1.6], [0.105, 1.628], [0.06, 1.645], [0.02, 1.632], [0.002, 1.6], [0.008, 1.575], [0.05, 1.57], [0.1, 1.574]]); g.fill();
  g.fillStyle = '#e48c98'; for (const [y, l] of [[1.628, 0.05], [1.608, 0.06], [1.588, 0.055]]) { curva(g, [[0.1, y], [0.1 - l, y + 0.004], [0.1 - l - 0.006, y - 0.004], [0.1 - l * 0.4, y - 0.008]]); g.fill(); }
  // paladar duro (hueso) y blando con úvula
  g.fillStyle = '#efe4c8'; poly(g, [[0.112, 1.572], [0.035, 1.572], [0.035, 1.563], [0.112, 1.564]]); g.fill();
  g.fillStyle = '#e07a88'; curva(g, [[0.036, 1.572], [0.015, 1.566], [0.004, 1.548], [0.0, 1.536], [0.008, 1.54], [0.018, 1.555], [0.036, 1.562]]); g.fill();
  // nasofaringe y faringe (aire)
  g.fillStyle = '#5a1622'; curva(g, [[0.002, 1.605], [-0.014, 1.59], [-0.016, 1.52], [-0.01, 1.47], [0.006, 1.466], [0.006, 1.5], [0.002, 1.55]]); g.fill();
  // boca: dientes, lengua y mandíbula
  g.fillStyle = '#5a1622'; curva(g, [[0.11, 1.53], [0.08, 1.56], [0.04, 1.562], [0.01, 1.548], [0.02, 1.54], [0.07, 1.548], [0.105, 1.524]]); g.fill();
  g.fillStyle = '#fbf7ea'; poly(g, [[0.1, 1.546], [0.108, 1.546], [0.107, 1.527], [0.101, 1.529]]); g.fill(); poly(g, [[0.098, 1.512], [0.106, 1.512], [0.105, 1.524], [0.099, 1.522]]); g.fill();
  const len = g.createLinearGradient(X(0.06), Y(1.555), X(0.06), Y(1.48)); len.addColorStop(0, '#d9566a'); len.addColorStop(1, '#a83448');
  g.fillStyle = len; curva(g, [[0.098, 1.523], [0.075, 1.54], [0.042, 1.546], [0.02, 1.535], [0.012, 1.508], [0.022, 1.49], [0.05, 1.486], [0.085, 1.502]]); g.fill();
  g.strokeStyle = 'rgba(120,30,45,0.4)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X(0.03 + i * 0.012), Y(1.535)); g.lineTo(X(0.035 + i * 0.012), Y(1.495)); g.stroke(); }
  g.fillStyle = '#efe4c8'; curva(g, [[0.1, 1.508], [0.104, 1.48], [0.09, 1.462], [0.06, 1.46], [0.04, 1.47], [0.06, 1.474], [0.088, 1.48], [0.094, 1.505]]); g.fill(); // mandíbula
  g.fillStyle = '#efe4c8'; elipse(g, 0.045, 1.468, 0.008, 0.004); g.fill(); // hioides
  // esófago (detrás, cerrado, por donde va la comida)
  g.fillStyle = '#c45a66'; g.beginPath(); g.roundRect(X(-0.014), Y(1.47), S(0.024), S(1.47 - 0.95), 12); g.fill();
  g.strokeStyle = '#7a2434'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(-0.002), Y(1.465)); g.lineTo(X(-0.002), Y(0.95)); g.stroke();
  // laringe: epiglotis, cartílago tiroides y cuerdas vocales
  g.fillStyle = '#5a1622'; curva(g, [[0.006, 1.47], [0.022, 1.468], [0.038, 1.44], [0.042, 1.41], [0.022, 1.41], [0.02, 1.44], [0.008, 1.462]]); g.fill();
  g.fillStyle = '#f4c8b8'; curva(g, [[0.024, 1.466], [0.016, 1.482], [0.01, 1.5], [0.006, 1.498], [0.012, 1.478], [0.02, 1.462]]); g.fill(); // epiglotis
  g.strokeStyle = '#efe4c8'; g.lineWidth = S(0.006); g.beginPath(); g.moveTo(X(0.046), Y(1.458)); g.quadraticCurveTo(X(0.056), Y(1.44), X(0.05), Y(1.41)); g.stroke(); // tiroides (nuez)
  g.fillStyle = '#f7e2d6'; poly(g, [[0.022, 1.434], [0.03, 1.43], [0.022, 1.426]]); g.fill(); poly(g, [[0.043, 1.434], [0.035, 1.43], [0.043, 1.426]]); g.fill(); // cuerdas vocales
  // tráquea: luz, mucosa y anillos en C (delante); pared membranosa detrás
  g.fillStyle = '#5a1622'; g.fillRect(X(0.021), Y(1.412), S(0.022), S(1.412 - 1.07));
  g.fillStyle = '#c86a78'; g.fillRect(X(0.019), Y(1.412), S(0.003), S(1.412 - 1.07));
  for (let y = 1.405; y > 1.07; y -= 0.014) { g.fillStyle = '#f3ecd8'; g.beginPath(); g.roundRect(X(0.042), Y(y), S(0.008), S(0.008), 6); g.fill(); }
  // pecho: esternón, pulmón esponjoso con bronquios, corazón delante
  g.fillStyle = '#efe4c8'; g.fillRect(X(0.088), Y(1.27), S(0.012), S(1.27 - 0.97));
  const pul = g.createRadialGradient(X(0.0), Y(1.12), 20, X(0.0), Y(1.12), S(0.14)); pul.addColorStop(0, '#f0a8b4'); pul.addColorStop(1, '#c97888');
  g.fillStyle = pul; curva(g, [[-0.015, 1.26], [0.04, 1.25], [0.08, 1.18], [0.085, 1.06], [0.04, 0.98], [-0.05, 0.98], [-0.085, 1.06], [-0.08, 1.2]]); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 160; i++) { const a = i * 2.4, r = 0.012 + (i % 13) * 0.006; g.beginPath(); g.arc(X(0.0 + Math.cos(a) * r), Y(1.12 + Math.sin(a) * r * 1.1), 5, 0, 7); g.fill(); }
  g.fillStyle = '#b5304a'; curva(g, [[0.03, 1.1], [0.08, 1.08], [0.085, 1.02], [0.06, 0.99], [0.025, 1.01], [0.02, 1.06]]); g.fill(); // corazón
  // árbol bronquial desde la carina
  const rama = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.strokeStyle = '#8a2234'; g.lineWidth = S(w); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x2), Y(y2)); g.stroke(); if (d) { rama(x2, y2, a - 0.45, l * 0.72, w * 0.72, d - 1); rama(x2, y2, a + 0.4, l * 0.72, w * 0.72, d - 1); } };
  rama(0.03, 1.07, -2.2, 0.035, 0.012, 3); rama(0.03, 1.07, -1.1, 0.03, 0.011, 3);
  g.restore();
}
