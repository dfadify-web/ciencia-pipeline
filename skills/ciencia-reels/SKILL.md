---
name: ciencia-reels
description: Fabrica vídeos explicativos de ciencia en vertical y en español (voz, subtítulos palabra a palabra, ilustraciones animadas, música y efectos) a partir de un guion.json, con control de calidad y fuentes. Usar para el canal de ciencia, vídeos de curiosidades o explicativos tipo Sovera.
---

# ciencia-reels

```
cd ~/Desktop/TheProducer/studio
node ~/.claude/skills/ciencia-reels/make.mjs ciencia/<slug> [--stills 1,10,30] [--no-render]
```
Salida: `video.mp4` (1080x1920@30, ~40 MB por minuto), `audio.wav`, `timeline.json`, `check.json`.
Desde TheProducer (pestaña Ciencia) se editan los textos y se vuelve a fabricar.

## Estilo (obligatorio, pedido por el usuario)
Animación vectorial **100 % por código**, sin fotos ni imágenes generadas (rechazadas: "aburrida, plana y falsa"). Movimiento continuo: cámara que se zambulle entre escalas, elementos que nacen sincronizados con las palabras (`p.cue('palabra')`), texturas procedurales. Subtítulos arriba que se construyen palabra a palabra; `*palabra*` en el guion = marco de selección.

Animaciones en `lib/piel.mjs` (cara, salen, multitud, medir, parpado, noche, mito, genoma, madre, irritar, vuelta) y `lib/ojo.mjs` (prueba, blanco, tuojo, conos, cansan, balanzas, fantasma). Un tema nuevo necesita animaciones nuevas: escribirlas, no reutilizar a la fuerza. Antes de copiar un estilo ajeno, estudiar sus fotogramas cada ~1 s.

## Pasos para un vídeo nuevo
1. **Tema y datos**: verificar cada afirmación en una fuente antes de escribir. Anotarla en `fuentes`. Sin consejos médicos; si el estudio es pequeño o la ciencia no está cerrada, decirlo con cautela.
2. **Guion propio** (nunca copiar el de otro canal): gancho en 2ª persona (≤6 s), prueba o dato, mecanismo, giro, vuelta al primer plano, "envíaselo a…". 155-175 palabras para 62-70 s.
3. **Animaciones**: una por escena en `lib/*.mjs`, función `(g, p)` pura de `p.T`.
4. `--stills` y revisar la hoja antes del render.

## guion.json
`titulo`, `marca` (opcional), `voz` (es-ES-AlvaroNeural / ElviraNeural), `ritmo`, `fuentes[{url,apoya}]`, `escenas[]`: `anim`, `texto` (con `*claves*`), `pausa`, `minimo` (s).

## Notas
- Voz gratis con edge-tts (`boundary="WordBoundary"`); si da 403, `pip install -U edge-tts`. Su licencia para uso comercial no es clara: antes de monetizar, valorar ElevenLabs de pago.
- Todo se dibuja en canvas (`lib/scene.mjs`): turbo-render solo renderiza; Remotion es la preview.
