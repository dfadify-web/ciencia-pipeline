# Estilo 8bit (@8bitengineering, analizado 2026-12-08)

Medido sobre 3 reels (minigun, Harley, Subaru) a 1080x1920, fotograma a fotograma en el navegador
(canvas → getImageData; yt-dlp no entra sin sesión).

## Píxel
- Rejilla de **4 px a 1080** → escena interna **270x480** (autocorrelación del gradiente: pico claro en k=4, fase 0).
- **Contorno oscuro de 1 píxel** en siluetas y entre piezas (casi negro teñido del color de la pieza).
- Sombreado suave (no plano) cuantizado con **tramado Bayer muy visible**: damero de dos tonos en todas las superficies y el fondo.
- **Paleta apagada y corta** (~16-24 colores por vídeo): marinos #141c34-#1c243c o marrones #372212, grises #4f4845/#9a9490,
  crema #e5deca, latón #c1813f; acentos saturados: naranja #f07820, amarillo #ffc94a, cian brillante con halo (bloom).
- Textos en **fuente bitmap** (rejilla de 2 px), siempre en **caja negra con borde crema** de 2 px.

## Formato
- Un único plano 3D continuo del mecanismo (corte / despiece) que gira y se acerca despacio; sin cortes duros.
- Insignia arriba-izquierda: `▶ REAL SPEED` (naranja) → `SLOWING...` → `‖ SLOW-MO 1/24` (cian). La velocidad cambia con la explicación.
- Tarjeta de título 0,7-3,7 s: "WHY DOES A / *HARLEY* / GO POTATO?" (palabra clave grande en naranja) + cajita con el dato.
- Caja de texto arriba que se escribe a máquina; etiquetas con borde de color y línea guía ("CAM TRACK", "BOLT").
- Pasos numerados abajo-izquierda (cuadro naranja con número + texto), medidor/HUD abajo-derecha (RPM, disparos/min).
- Efectos pixel: chispas, humo en bloques, "BANG!" en amarillo, "X2".

## En nuestro motor
`"estilo": "resulta-8bit"` en guion.json → `lib/pixel8.mjs` (`pixelArt8`, `texto8`, `caja8`, `subtitulos8`, `titulo8`,
`velocidad8`, `paso8`, `etiqueta8`). Guion: `titulo` con `*CLAVE*` en su propia línea, `subtitulo` (dato bajo el título);
por escena `vel` ("1", "frenando", "1/24") y `paso` ("SALVA VIDAS"). `R.etiqueta` se convierte sola en `etiqueta8`.
**Decisión del usuario (2026-12-08):** los textos de arriba se quedan como antes (subtítulos palabra a palabra con caja azul);
textos casi sin pixelar (capa a 1,5 px); sin tarjeta de título, sin caja a máquina y sin insignia de velocidad (`titulo8`, `subtitulos8`, `velocidad8` existen pero no se usan).
Prueba: `TheProducer/studio/ciencia/boli8/video_8bit_v1.mp4`.
