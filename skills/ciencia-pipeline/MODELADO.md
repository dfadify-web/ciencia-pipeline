# Listón de calidad de los modelos 3D (Sculta → Three.js → pixel art 270x480)

Se ven a 270x480 con contorno de 1 px: lo que cuenta es **silueta, proporciones y piezas legibles**, no micro-detalle.
Pero los modelos de la **escena estrella** y de donde ocurre la acción deben aguantar un primer plano.

## Antes de modelar
- Buscar 2-3 referencias reales (fotos, despieces, planos de patente, láminas de anatomía). Anotar medidas en mm y
  proporciones en un comentario al principio del `.sculta`. Escala del mundo: 1 unidad = 1 m.

## Reglas
- **Proporciones reales** entre objetos (una tapa cabe en una tráquea; una mano agarra un boli de 8 mm).
- **Piezas separadas y con nombre** para todo lo que se mueve, se corta o se etiqueta (`tapa`, `muelle`, `piston`…).
- **Watertight** (`--strict`), sin caras degeneradas; lint sin avisos o justificados.
- Objetos protagonistas: segs 16-24, bisel en aristas visibles (1 segmento), pero facetados (flatShading).
- Personajes low poly reconocibles: cabeza, nariz, orejas, pelo que no tape la cara, **manos con dedos** (pinza al menos),
  cuello y hombros proporcionados; ropa en piezas aparte para dar color.
- Interior de máquinas: las piezas reales en su sitio (engranajes con dientes, muelles con espiras, cables, juntas),
  colores distintos por función para que se lean tras el pixelado.
- Materiales: color base claro de cada pieza (la paleta y el grading hacen el resto); nada de negro puro ni blanco puro.

## Revisión (cada versión)
1. Mirar el `.png` de 4 vistas: siluetas limpias, nada atravesando, simetría donde toca.
2. ¿Se reconoce el objeto en la vista que usará la cámara a 270x480? Si no, exagerar la forma distintiva.
3. Comparar con la referencia real: piezas que falten o sobren, proporciones.
4. Versión nueva con `--nota "vN: qué cambia"` (la web guarda el historial).
