# ciencia-pipeline

Skills de **Claude Code** que fabrican vídeos verticales de divulgación científica de principio a fin, en español:
buscan el tema, escriben el guion, modelan en 3D, animan, renderizan en **pixel art 8-bit**, revisan su propio
trabajo con agentes, se ponen nota y se mejoran hasta llegar a 9/10. Todo el proceso se ve **en vivo en una web**.

![Seguimiento en vivo](docs/seguimiento.jpg)

![Fotogramas del vídeo de ejemplo](docs/fotogramas.png)

## Qué hace

| # | Etapa | Cómo |
|---|---|---|
| 1-2 | Buscar temas y elegir el de más gancho | búsqueda web + puntuación (gancho, audiencia, visual, verificable, retención) |
| 3 | Hooks y retención | 5-8 hooks puntuados + plan de retención por tramos (`RETENCION.md`) |
| 4-5 | Guion y plan de planos | qué se dice y qué se ve en cada palabra, con fuentes verificadas |
| 6 | Modelos 3D | [Sculta](https://github.com/wrong-nebula/sculta) con medidas reales, versionados (`modelo.mjs`) |
| 7 | Animaciones | Three.js, función pura del tiempo; contactos calculados (nada flota ni atraviesa) |
| 8-10 | Voz, previa y render | edge-tts, subtítulos palabra a palabra, [turbo-render](https://github.com/dfadify-web/turbo-render) |
| 10 | Pixel art 8-bit | 270x480, contorno 1 px, tramado Bayer, paleta apagada, bloom, color grading antes de cuantizar (`pixel8.mjs`) |
| 11 | Grading final y audio | curvas + audio a -14 LUFS en dos pasadas (`final.mjs`) |
| 12 | QA de animaciones | detecta momentos quietos, parpadeos, saltos, tembleques y negros (`qa.mjs`) |
| 13-15 | Agentes revisores | revisor de modelos 3D + crítico con rúbrica → nota y mejoras; bucle hasta ≥ 9 |
| 16 | Entrega | `video_final.mp4`, `portada.jpg`, `subtitulos.srt`, `post.txt` con fuentes |

## Instalación

Requisitos: Node 20+, ffmpeg, Python 3 con `edge-tts` (`pip install edge-tts`), Chrome (para turbo-render) y Claude Code.

```bash
git clone https://github.com/dfadify-web/ciencia-pipeline
cp -r ciencia-pipeline/skills/* ~/.claude/skills/
# dependencias externas
git clone https://github.com/dfadify-web/turbo-render ~/.claude/skills/turbo-render && (cd ~/.claude/skills/turbo-render && npm i)
# Sculta (modelado 3D): https://github.com/wrong-nebula/sculta  → ~/.claude/skills/sculta
# carpeta de trabajo con three.js
mkdir -p ~/Desktop/TheProducer/studio && cd ~/Desktop/TheProducer/studio && npm i three
```

La carpeta de vídeos por defecto es `~/Desktop/TheProducer/studio/ciencia` (cámbiala con `CIENCIA_RAIZ`).

## Uso

En Claude Code: **"haz un vídeo de ciencia"**. La skill `ciencia-pipeline` arranca la web de seguimiento
(`http://localhost:5340`) y va dejando cada paso: temas puntuados, hooks, guion con plan, modelos 3D girando,
onda del audio, render con fps, comparador de grading, gráfica de movimiento, informes de los agentes y la nota.

A mano:
```bash
P=~/.claude/skills/ciencia-reels/pipeline
node $P/seg.mjs start mi-video                        # web en vivo
node $P/modelo.mjs mi-video modelos/pieza.sculta --nota "v1"
node ~/.claude/skills/ciencia-reels/make.mjs ciencia/mi-video --stills 1,5,10   # previa
node ~/.claude/skills/ciencia-reels/make.mjs ciencia/mi-video                   # render
node $P/final.mjs mi-video && node $P/qa.mjs mi-video video_final.mp4
node $P/final.mjs mi-video --entregar
```

## Ejemplo incluido

`ejemplos/cerradura`: *¿Cómo sabe tu cerradura que es tu llave?* — guion, generador del modelo
(`node ejemplos/cerradura/gen_cerradura.mjs > cerradura.sculta`) con las mismas medidas que usa la animación
(`lib/cerradura_geo.mjs`), cerrojo egipcio y escenas en `skills/ciencia-reels/lib/cerradura.mjs`.

## Rendimiento y coste

- El 3D se dibuja a media resolución (el pixel art baja igual a 270x480): misma imagen, menos trabajo de GPU.
- La capa de textos se escala en un lienzo directo, sin leer píxeles.
- Un solo agente revisor por iteración (modelo más barato), revisión con hojas de contacto en lugar de fotogramas
  sueltos, máximo 3 iteraciones y parada si la nota deja de subir.

## Estructura

```
skills/ciencia-pipeline/   orquestación (SKILL.md, RETENCION.md, RUBRICA.md, MODELADO.md, AGENTES.md)
skills/ciencia-reels/      motor: make.mjs, lib/ (escenas, pixel8, tres, kit3d…), pipeline/ (web en vivo, QA, final)
skills/resulta-reels/      guía de estilo visual (ESTILO.md, ESTILO8.md)
ejemplos/cerradura/        vídeo de ejemplo completo
```

Licencia MIT. Los guiones generados citan sus fuentes; revisa siempre los datos antes de publicar.
