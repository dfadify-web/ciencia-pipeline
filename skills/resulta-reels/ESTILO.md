# Estilo @resultaaquee (análisis 2026-12-08)

Fuente: 6 reels vistos fotograma a fotograma (hojas cada 0,1-1 s y medición de diferencia entre fotogramas a 30 fps)
y la web del creador, resultaaquee.com.
Cuenta: "Resulta que | Curiosidades", 93,3 mil seguidores, 36 reels, todos en español de España.

## Cómo lo fabrican (según su propia web)
- Claude Code o Codex con un "programa" (skill): investiga con fuentes, escribe el texto, **dibuja y anima por código**,
  pone subtítulos palabra a palabra y "revisa el vídeo tres veces".
- Voz: **ElevenLabs, voz de IA en español de España** (unos 0,25 € por vídeo). Alternativas: voz grabada o clonada.
- Entrega tres archivos: `video.mp4` (1080x1920), `portada.jpg` y `texto-del-post.txt`.
- Duración: entre 30 y 90 s. Los más vistos: 31 s (gancho del metro, 8,7 M) y 87 s (pantalla táctil, 11,8 M).

## Tipos de idea (lo que se viraliza)
Todas arrancan con **"¿Por qué…?"** sobre un objeto o una situación cotidiana que todo el mundo ha visto
y nunca se ha preguntado. El vídeo resuelve el misterio con un mecanismo físico visible.
| Reel | Vistas | Formato |
|---|---|---|
| Por qué la pantalla nota tu dedo y no un boli | 11,8 M | A |
| Por qué el gancho del metro está suelto | 8,7 M | A |
| La lotería (historia de un estafador) | 7,7 M | B |
| Piratas: qué metían en los cañones | 5,2 M | B |
| El truco escondido del teclado del iPhone | 4,1 M | A |
| El sismógrafo chino del dragón y los sapos | 4,0 M | B |
Otras de su web: "El agua que te congela la boca", "Por qué más carriles no quitan atascos",
"Por qué Uber no te manda el coche más cercano".
Regla: **objeto que llevas encima o usas cada día + "parece un fallo, pero es a propósito"**, o una
**historia real con giro** (formato B).

## Estructura del guion (formato A)
1. Gancho en la primera palabra, pregunta directa: "¿Por qué el gancho del metro está suelto?" (0-2,5 s).
2. Negación del mito: "No, no está roto" (3 s).
3. Mecanismo paso a paso, una idea por plano (cada 2-4 s).
4. Prueba visual con números o medidas ("100 100 81 62 85 100" lecturas del sensor).
5. Giro o consecuencia práctica ("por eso no funcionan los guantes… ni con las manos mojadas").
6. Cierre: **"Envíaselo a ese amigo que…"** con una animación de la hoja de compartir de Instagram
   (fila de contactos, un dedo pulsa **Enviar**). Es el CTA de todos los vídeos del formato A.
Ritmo de voz (medido por subtítulos): ~2,8-3 palabras/s, sin pausas largas; frases cortas.

## Formato A: "objeto explicado" (el principal)
**Fondo:** negro azulado (#0b0d12 → #141821), viñeta, a veces resplandor cálido radial detrás del objeto
(ámbar muy tenue) y polvo/estrellas finas que flotan.
**Protagonista:** un único objeto en 3D (render con luz suave, sombras de contacto, bisel, reflejos dorados en
tornillos) centrado en el tercio medio; el resto del cuadro vacío. Se reutiliza el mismo objeto todo el
vídeo y solo cambian el ángulo, el zoom y los props que entran.
**Recursos visuales que repiten:**
- Pieza en foco **tintada de color** (gris → rojo coral #ff6b6b) cuando el texto habla de ella.
- **Rayos X / corte**: el objeto se vuelve cristal translúcido cian y se ve el interior.
- **Planos de medida**: rectángulo cian translúcido con un "0" encima, flechas blancas que indican el movimiento.
- **Etiquetas técnicas**: texto MAYÚSCULAS pequeño, espaciado ancho, blanco, con línea guía fina hasta la pieza
  (CRISTAL, CABLES, CARGA, FILA, COLUMNA). Aparecen una a una.
- **Lecturas numéricas** en monoespaciada blanca debajo del objeto (100 100 81 62 85 100) que cambian en vivo.
- **Campos de energía** en dorado brillante (arcos de luz con glow) y tiras de píxeles RGB.
- Manos/dedos realistas (piel con sombreado) y guantes de punto, móvil con UI real (pantalla de bloqueo, llamada).
**Subtítulos (arriba, ~9 % de la altura):** fuente sans geométrica bold (Figtree/Inter), blanca, 1-2 líneas
centradas, máx. ~4 palabras por línea. Aparecen **palabra a palabra**: la palabra que suena en blanco puro,
las anteriores en gris (~45 % opacidad). La palabra clave lleva **caja de selección azul** (#2f6bff, fondo azul
oscuro translúcido y tiradores cuadrados en las esquinas, como en Figma) y a veces un emoji delante (⚡ 💧 🟣).
Al terminar la frase el bloque se vacía y empieza el siguiente.
**Cámara (nunca quieta):** medido a 30 fps, menos del 20 % de los fotogramas son casi idénticos al anterior.
- Deriva continua: empuje lento (zoom +2-4 %/s) o giro orbital suave del objeto.
- Cambio de idea cada 2-4 s con **transición animada de 4-6 fotogramas (0,13-0,2 s)**, nunca un corte seco:
  1. **Zoom a través** (el más usado): la cámara se zambulle en el objeto (pantalla del móvil) hasta llenar el
     cuadro y aparece la capa interior (rejilla de cables), con fundido cruzado y desenfoque radial.
  2. **Entrada con desenfoque de movimiento**: props (tabla de madera, pared) entran desde un borde con motion
     blur fuerte y frenan con ease-out; los que sobran salen igual.
  3. **Zoom rápido con desenfoque** (whip zoom): de plano general a detalle en 3-4 fotogramas, el objeto borroso
     en el fotograma intermedio.
  4. **Desenfoque de foco**: el objeto nuevo entra desenfocado y se enfoca (rack focus).
**Sonido:** voz seca y cercana, música ambiental suave, "whoosh" en cada transición y clics/pops cuando aparece
una etiqueta (se deduce del montaje; no se ha podido escuchar el audio).

## Formato B: "historia en dibujos"
**Dibujo:** muñecos de cabeza redonda blanca y grande, ojos de punto, contorno negro grueso, cuerpo pequeño
(estilo cómic tipo "Cyanide & Happiness"/Zack D. Films). Fondos planos muy coloridos con textura y luz cálida
(lámparas, ventanas), objetos con rótulos legibles ("PESCA EL GORDO", "METRALLA", "PÓLVORA").
**Texto:** subtítulos pequeños **en el centro-abajo** (~70 % de la altura), blanco bold con contorno negro,
1-3 palabras a la vez.
**Montaje:** cortes secos cada **1,2-1,5 s**, cada plano con empuje lento; primer término desenfocado
(hombro/cabeza de otro personaje, efecto de profundidad), primeros planos de objetos clave, un desenfoque de
barrido para saltos de tiempo ("Semanas después"). Narración en 2ª persona o en pasado ("Escaneó el boleto…"),
con giro final y a menudo cierre en bucle (el final enlaza con la primera frase).

## Lo que hay que copiar sí o sí
- Primera palabra = gancho. Nada de intros, logos ni saludos.
- Movimiento en el 100 % del vídeo, cambio visual cada 2-4 s (A) o 1,2-1,5 s (B).
- Subtítulos sincronizados por palabra con la clave destacada.
- Un único objeto protagonista con un fondo limpio y oscuro (A).
- CTA final "Envíaselo a ese amigo que…" con la hoja de compartir animada.
- Copiar el estilo, nunca sus guiones, personajes ni logo.
