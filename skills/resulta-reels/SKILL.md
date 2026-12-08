---
name: resulta-reels
description: Fabrica los vídeos explicativos de curiosidades/ciencia del canal PorQueTePasa con el estilo aprobado (dic 2026) — 3D low poly (Sculta + Three.js) pasado a pixel art de 64 colores, fondos pixel art por escena, algo nuevo en cada palabra, y una escena principal ultra detallada y fiel a la realidad (corte del cuerpo, interior de una máquina…). Basado en el análisis de @resultaaquee. Usar para cualquier vídeo "¿Por qué…?" de ese canal.
---

# resulta-reels — estilo aprobado ("completamente perfecto", 2026-12-08)

Vídeo de referencia: `TheProducer/studio/ciencia/boli` (¿Por qué la tapa del boli BIC tiene un agujero?).
Análisis del canal original en **ESTILO.md**. El motor es `ciencia-reels` (voz, tiempos, render); esta skill dice
**cómo tiene que verse** y qué piezas usar.

```
cd ~/Desktop/TheProducer/studio
node ~/.claude/skills/ciencia-reels/make.mjs ciencia/<slug> --stills 1,5,9,14,20   # revisar SIEMPRE antes
node ~/.claude/skills/ciencia-reels/make.mjs ciencia/<slug>                       # render final
cp ciencia/<slug>/video.mp4 ciencia/<slug>/video_vN.mp4  # abrir siempre la COPIA (el reproductor bloquea video.mp4)
```

## 0. Estilo 8bit (nuevo, 2026-12-08)
Para el aspecto idéntico a @8bitengineering usar `"estilo": "resulta-8bit"` (ver **ESTILO8.md**): píxel 4 px (270x480),
contorno 1 px, tramado Bayer marcado, paleta apagada `PAL8`, bloom en luces de color, pasos numerados (`paso`) y etiquetas
en caja. Los textos de arriba (subtítulos) se quedan como en "resulta": el usuario quitó título, caja a máquina e insignia de velocidad. `"resulta"` sigue dando el estilo anterior.

## 1. La regla principal: el "momento estrella"
Cada vídeo tiene **una escena principal** que explica el porqué. Esa escena se hace **súper desarrollada, con
muchísimo detalle y fiel a la realidad**, y es lo que más tiempo de trabajo se lleva:
- **Cuerpo humano** → el modelo se parte por la mitad y la cara del corte muestra la anatomía real (sección sagital,
  transversal…), con los órganos en su sitio y a su escala. Ejemplo: `anatomia.mjs` + `escenaCorte` en `bic3d.mjs`.
- **Máquina, aparato, objeto** → se abre, se corta o se vuelve transparente y se ve **cómo funciona por dentro** con sus
  piezas reales (engranajes, muelles, circuitos, válvulas, cables…), moviéndose como de verdad.
- **Fenómeno natural** (agua, aire, luz, calor…) → corte o zoom a escala microscópica con partículas que siguen el
  camino físico real.
Antes de dibujarla, **documentarse**: buscar diagramas reales (anatomía, despieces, esquemas de patente) y anotar
las piezas, posiciones y proporciones. Si algo no coincide con la realidad, se corrige o se quita.
No hace falta que salga el cuerpo humano: lo principal es **lo que explique el vídeo**, sea lo que sea.
El resto de escenas también con bastante detalle (objetos con volumen, manos que actúan, fondos con vida).

## 2. Aspecto visual
- **3D low poly** modelado con **Sculta** (`~/.claude/skills/sculta`). Personajes low poly visibles (sombreado plano,
  formas angulosas pero no toscas). Objetos protagonistas con más polígonos (segs 14-20) pero facetados.
  Modelos en `TheProducer/studio/modelos/*.sculta → *.glb` (ejemplos: `lowpoly.sculta`, `persona.sculta`).
  `node ~/.claude/skills/sculta/bin/sculta.mjs eval --strict --scene --out X.glb --render X.png --view front < X.sculta`
  Revisar el `.png` de Sculta antes de usar el modelo (caras con bultos, pelo tapando la cara, etc.).
- **Pixel art de 64 colores** sobre TODO el fotograma (`lib/pixel.mjs`): escena a 1/5 de resolución, textos y etiquetas
  en capa aparte a 1/3 para que se lean. Paleta: `BASE16` × 4 tonos; si un tema necesita colores que no están (p. ej.
  verdes de planta), ampliar `BASE16` sin pasar de 16 bases.
- **Fondos pixel art por escena**, dibujados por código en `resulta.mjs` (`fondoTaller`, `fondoAula`). En el guion:
  `"fondo": "aula"` general y `"fondo": "taller"` en la escena que toque. Para lugares nuevos (cocina, calle, laboratorio,
  hospital, espacio…) escribir `fondoX` con detalle y vida (algo se mueve: luces, nubes, engranajes) y colores apagados
  para que el protagonista destaque.
- Subtítulos arriba palabra a palabra con caja de selección azul en las `*claves*`; etiquetas técnicas con línea guía.

## 3. Movimiento (nada quieto)
- Algo nuevo en **cada palabra**: golpe de cámara automático (`scene.mjs`) + cambio de plano, animación o etiqueta en las
  palabras clave (`p.cue('palabra')`).
- Escenas con **acción concreta**: personas y manos haciendo la cosa (alguien se mete la tapa en la boca, la sujeta con
  la mano, se atraganta, respira). Brazo por cinemática inversa (`codo()`), mano en pinza (`makeMano(r)`) colocada en el
  marco del objeto que sujeta → el agarre siempre coincide.
- **Precisión**: contactos calculados con las medidas del modelo (la broca toca justo la tapa, la cinta se para bajo la
  herramienta, la tapa cabe en la tráquea). Objetos a escala real entre sí. Nada flotando: si no encaja, se quita.
- Transiciones de 0,13-0,4 s (zoom a través, entrada con estela, zoom rápido, enfoque).

## 4. Piezas de código (`~/.claude/skills/ciencia-reels/lib/`)
| Archivo | Para qué |
|---|---|
| `tres.mjs` | Three.js: `stage`, `group/only`, `orbit`, `paint`, `toScreen`, `MAT`, `MODELOS`, `pieza(nombre, dx)` |
| `kit3d.mjs` | `codo`, `tramo`, `makeMano`, `matPiel`, `interiorTexto(rect, pinta)`, `corteTexturado(mallas, plano, tex, rect)` |
| `anatomia.mjs` | Sección sagital de cabeza-cuello-pecho + caminos del aire/objeto en coordenadas de `persona.sculta` |
| `resulta.mjs` | fondos, subtítulos, `etiqueta`, `flecha`, `lecturas`, transiciones, `hojaCompartir` (CTA) |
| `pixel.mjs` | pixel art 64 colores (escena y capa de textos) |
| `bic3d.mjs`, `bic_acc.mjs` | ejemplo completo: persona con brazo, fábrica, corte respiratorio, tubo con medidor, rayos X |
Para un vídeo nuevo: `lib/<tema>.mjs` con sus escenas (copiar la estructura de `bic3d.mjs`), registrarlo en `scene.mjs`
(`ALL`) y en la lista de archivos que copia `make.mjs`.

### Cómo hacer un corte por dentro (cuerpo o máquina)
1. Modelos cerrados (watertight) de Sculta → `pieza()`.
2. `const PLANO = new THREE.Plane(normal, 0)`; animar `PLANO.constant` para que el corte "se abra".
3. Dibujar el interior en un canvas en coordenadas del modelo: `interiorTexto({x0,x1,y0,y1,ppu}, (ctx, X, Y, S) => …)`.
   Dibujar como lámina de libro de texto: capas (piel, hueso, músculo / carcasa, piezas, cables), colores reales.
4. `corteTexturado(mallas, PLANO, tex, rect)` → la textura solo aparece dentro de la silueta del modelo cortado.
5. Partículas (aire, líquido, corriente) y objetos en 3D delante de la cara del corte, siguiendo caminos definidos en
   las mismas coordenadas que el dibujo. Etiquetas con `toScreen()` sobre puntos de ese dibujo.

## 5. Guion e ideas
- Objeto o situación cotidiana con un "parece un fallo, pero es a propósito" o un mecanismo oculto. Primera frase =
  "¿Por qué…?". Datos comprobados con fuente (en `fuentes`).
- Estructura: gancho (≤2,5 s) → "No, no es…" → mecanismo con el momento estrella → prueba con números → consecuencia →
  "Envíaselo a ese amigo que…". 45-70 s, ~2,8 palabras/s.
- Guion propio: nunca copiar textos, personajes ni logo de @resultaaquee.

## 6. Voz
Ver `ciencia-reels/tts.py` y la nota de voces en memoria (`reference_voces_tts.md`). La voz debe sonar humana y en
español de España; elegida por el usuario de oído.

## 7. Control antes de entregar
- Hoja de fotogramas: cada escena revisada; recortar a tamaño real la escena principal y comprobar que se entiende.
- Que nada flote, que los agarres y contactos coincidan, que las etiquetas apunten a la pieza correcta.
- Comprobar que `video.mp4` se ha regenerado (hora del archivo) y abrir una copia nueva.
