---
name: ciencia-pipeline
description: Proceso completo y automático para hacer un vídeo del canal de ciencia (y solo de ese canal por ahora) - busca temas, elige el de más gancho, investiga hooks y técnicas de retención, escribe el guion con plan de planos, modela en 3D con mucho detalle, renderiza pixelado con color grading, hace grading final y audio, revisa animaciones, lanza un agente revisor de modelos 3D, puntúa el vídeo y lo mejora hasta llegar a 9/10, todo visible en vivo en una web (localhost:5340). Usar siempre que el usuario pida "haz un vídeo de ciencia", "nuevo vídeo del canal de ciencia", "otro vídeo de curiosidades" o similar.
---

# ciencia-pipeline

Orquesta `ciencia-reels` (motor), `resulta-reels` (estilo visual) y `sculta` (modelos). Estilo por defecto:
`"estilo": "resulta-8bit"` (pixel art de @8bitengineering, ver `resulta-reels/ESTILO8.md`), subtítulos de arriba como en
"resulta" y textos casi sin pixelar. Responder al usuario en español, mensajes cortos.

```
P=~/.claude/skills/ciencia-reels/pipeline
S=<slug>                                   # carpeta en ~/Desktop/TheProducer/studio/ciencia/<slug>
node $P/seg.mjs start $S                   # 1º SIEMPRE: crea la carpeta, arranca la web y la abre
node $P/seg.mjs $S <etapa> <estado> "<msg>" [--img f] [--glb f] [--datos '<json>'] [--archivo f]
```
**Ahorro (misma calidad, menos tiempo y créditos):**
- Búsquedas en `standard`, todas las de una etapa en el mismo turno: temas 2, retención 1 (solo si `RETENCION.md` tiene más de 30 días; si no, usarlo tal cual).
- Para revisar imágenes, leer SIEMPRE la hoja (`stills/sheet.png`, `qa_hoja.png`), no fotogramas sueltos; solo recortes ampliados de un problema concreto.
- Previas con 9-14 tiempos en una sola llamada; no repetir previas de escenas que no han cambiado (`--stills` solo con sus tiempos).
- Reutilizar modelos de `studio/modelos/` si sirven; generar `.sculta` con un script de medidas (ej. `gen_cerradura.mjs`) para que modelo y animación compartan cifras.
- **Un solo agente por iteración** (revisor 3D + crítico juntos, `AGENTES.md §3`), con `model: "sonnet"`, la hoja y ≤ 6 fotogramas.
- Máximo 3 iteraciones; parar si la nota llega a 9 o sube menos de 0,3 respecto a la anterior.
- El render 8bit ya dibuja el 3D a media resolución (`ESTILO.escala = 0.5`, mismo resultado tras pixelar).

**Regla del seguimiento:** cada paso de este documento deja su evento (`inicio` al empezar, `progreso` si tarda, `ok`/`aviso`/`error`
al acabar). Lo que se investiga, decide o puntúa va en `--datos` con los formatos de abajo, para que la web lo dibuje.
`make.mjs`, `modelo.mjs`, `qa.mjs` y `final.mjs` ya emiten sus eventos solos (voz, render con fps, modelos 3D, QA, grading).

## Etapas

### 1. temas — buscar 10-15 candidatos
WebSearch (varias búsquedas en el mismo turno): "por qué" cotidianos, mecanismos ocultos, objetos de uso diario, preguntas
frecuentes de Google/Reddit/Quora, ideas virales de canales parecidos (@resultaaquee, @8bitengineering, Zack D. Films…)
sin copiar su guion. Puntuar cada uno 1-10 en: **gancho** (curiosidad inmediata, "parece un fallo pero es a propósito"),
**audiencia** (cuánta gente lo usa/ha visto en España), **visual** (¿hay un mecanismo que se pueda abrir/cortar en 3D?),
**verificable** (fuentes serias), **retencion** (¿tiene giro o pago final?). `total` = suma.
`seg $S temas ok "N temas" --datos '[{"tema":"…","gancho":9,"audiencia":8,"visual":9,"verificable":9,"retencion":8,"total":43,"por_que":"…"}]'`
Evitar temas ya hechos (`ls ciencia/`) y consejos médicos.

### 2. eleccion — el de mayor total (desempate: visual)
`seg $S eleccion ok "<tema>" --datos '{"razon":"…"}'`. Verificar cada dato con 2+ fuentes antes de seguir.

### 3. retencion — hooks y técnicas
1. Leer `RETENCION.md` (técnicas base) y buscar en la web técnicas actuales de retención de Reels/Shorts/TikTok (2-3 búsquedas).
2. Escribir 5-8 hooks distintos (pregunta, dato chocante, reto "seguro que no sabes…", visual imposible, negación del mito),
   puntuarlos 1-10 y elegir el mejor (debe entenderse sin sonido y en <2 s, con el objeto en pantalla desde el fotograma 1).
3. Plan de retención: qué pasa en cada tramo (bucle abierto, re-hook a mitad, giro, pago final, CTA).
`seg $S retencion ok "…" --datos '{"hooks":[{"texto":"…","nota":9,"tipo":"pregunta","elegido":true}],"tecnicas":[{"nombre":"…","fuente":"…"}],"aplicadas":[{"t":"0-2 s","que":"…"}]}'`

### 4. guion — `ciencia/<slug>/guion.json`
Formato de `ciencia-reels` + estos campos: `"estilo":"resulta-8bit"`, `"grade":"calido|frio|cine|laboratorio|neutro"`,
`"gradeFinal":"suave|calido|frio|cine"`, **`"voz":"it-IT-GiuseppeMultilingualNeural"`** (voz por defecto elegida por el usuario: Giuseppe multilingüe, lee el texto en español), `"fondo"`, `"titulo"`, `"fuentes"`, `"post"`, `"hashtags"`. 140-175 palabras, 45-65 s.
Por escena: `texto` (con `*claves*`, una cada 2-3 s), `anim`, `paso` opcional ("SALVA VIDAS"), `grade` opcional,
`retencion` (qué técnica aplica esa escena) y **`plano`** (siguiente etapa). `seg $S guion ok "Guion v1" --archivo ciencia/$S/guion.json`

### 5. plan — qué se ve y qué se dice en cada momento
Para cada escena, en `plano`: `{"camara":"…","accion":"…","modelos":["…"],"cues":{"palabra":"qué cambia"},"detalle":"…"}`.
Regla: algo nuevo en **cada palabra** (cue), una **escena estrella** que explica el porqué con un corte/despiece muy fiel
a la realidad (ver resulta-reels §1), nada quieto más de 0,8 s, objetos a escala real. `seg $S plan ok "N planos"`.

### 6. modelos — 3D muy detallado (Sculta)
Leer `MODELADO.md`. Documentarse con imágenes/diagramas reales (despieces, patentes, anatomía) y anotar medidas.
Por cada modelo: escribir `~/Desktop/TheProducer/studio/modelos/<nombre>.sculta` y construirlo con
`cd ~/Desktop/TheProducer/studio && node $P/modelo.mjs $S modelos/<nombre>.sculta --nota "v1: forma base"` (sale en la web en 3D girando).
Mirar el `.png` de 4 vistas, corregir, y repetir con `--nota "v2: …"` hasta que esté bien. Mínimo 2 pasadas de mejora en los
modelos de la escena estrella.

### 7. animacion — `lib/<tema>.mjs`
Copiar la estructura de `bic3d.mjs`; registrar en `scene.mjs` (`ALL`) y en la lista de archivos de `make.mjs`.
Contactos calculados con medidas, mano en el marco del objeto, nada atravesando nada. `seg $S animacion ok "…"`.

### 8-9. voz, previa
`cd ~/Desktop/TheProducer/studio && node ~/.claude/skills/ciencia-reels/make.mjs ciencia/$S --stills 1,4,8,12,16,20,25,30,40`
Revisar la hoja (Read de `stills/sheet.png`): todo en su sitio, texto legible, nada flotando. Corregir antes de renderizar.

### 10. render — pixel + grading de escena
`node ~/.claude/skills/ciencia-reels/make.mjs ciencia/$S` (grading `grade` aplicado antes de pixelar; progreso con fps en la web).

### 11. grading — final y audio
`node $P/final.mjs $S` → `video_final.mp4` (curvas + viraje `gradeFinal`, audio a -14 LUFS) y antes/después en la web.

### 12. qa — animaciones precisas y con sentido
1. `node $P/qa.mjs $S video_final.mp4` → quieto, parpadeos, saltos, tembleque, negros, subtítulos largos + `qa_hoja.png`.
2. Revisar a ojo `qa_hoja.png` y fotogramas sueltos de cada problema (`ffmpeg -ss T -i video_final.mp4 -frames:v 1 x.png` + Read)
   con esta lista: ¿todo está donde tiene que estar? ¿manos tocan lo que agarran? ¿algo atraviesa o flota? ¿movimientos raros
   (giros bruscos, escalas que saltan, objetos que teletransportan)? ¿cada animación tiene sentido con lo que se dice?
   `seg $S qa ok|aviso "…" --datos '{"revision":["…"]}'`. Arreglar los graves antes de seguir.

### 13-14. revision3d + puntuacion — UN agente (AGENTES.md §3)
Por defecto se lanza un solo agente con `AGENTES.md §3` (`model: "sonnet"`) que devuelve las dos cosas; registrar
`revision3d` y `puntuacion` con su JSON. Los §1 y §2 por separado solo si el usuario pide más rigor.

#### (detalle) revisor de modelos
Lanzar un agente (Agent, subagent_type general-purpose) con el prompt de `AGENTES.md §1`. Le pasa: lista de modelos importantes
(los de la escena estrella y donde ocurre la acción), rutas de sus `.png`/`.sculta`, fotogramas donde salen y el tema.
Devuelve JSON `{modelos:[{nombre,nota,problemas[]}]}` → `seg $S revision3d ok "…" --datos '<json>'`.
Aplicar las correcciones (modelo.mjs con `--nota`), y volver a render (10-12) si cambió algo visible.

### 14. puntuacion — agente crítico
Lanzar otro agente con `AGENTES.md §2` y `RUBRICA.md`: ve `qa_hoja.png`, fotogramas clave, guion, qa.json y escucha… (lee los
subtítulos). Devuelve `{nota, criterios{…}, mejoras[]}` → `seg $S puntuacion ok "<nota>/10" --datos '{"nota":…,"iteracion":N,…}'`.

### 15. mejora — bucle hasta ≥ 9
Si `nota < 9`: `seg $S mejora inicio "Iteración N: …"`, aplicar TODAS las mejoras (guion, modelos, animaciones, grading),
volver a 10 → 14. Máximo 3 iteraciones (o parar si sube < 0,3); si no llega, entregar la mejor y decir qué falta. Cada mejora aplicada:
`seg $S mejora progreso "<qué se cambió>"` (con `--img` del antes/después si es visual).

### 16. entrega
`node $P/final.mjs $S --entregar` → `video_final.mp4`, `portada.jpg`, `subtitulos.srt`, `post.txt` (+ fuentes).
Copiar a `video_vN.mp4` y abrir la COPIA (el reproductor bloquea el original). Decir al usuario nota final y ruta.
No publicar en ninguna red sin que el usuario lo pida.

## Archivos
| | |
|---|---|
| `RETENCION.md` | técnicas de gancho y retención (base; ampliar con lo que se investigue) |
| `RUBRICA.md` | criterios y pesos de la puntuación |
| `MODELADO.md` | listón de calidad de los modelos 3D |
| `AGENTES.md` | prompts de los agentes revisor 3D y crítico |
| `ciencia-reels/pipeline/` | `seg.mjs` (eventos + web), `server.mjs`, `web/`, `modelo.mjs`, `qa.mjs`, `final.mjs` |
