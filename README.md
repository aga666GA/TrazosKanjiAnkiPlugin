# Trazos japoneses

Complemento para [Anki](https://apps.ankiweb.net) con el que practicar la escritura de kanji y kana de memoria, trazo a trazo y en el orden correcto.

![Anverso y reverso de la tarjeta en Anki](capturas/portada.png)

## Qué hace

- **Dibujas de memoria**, sin plantilla: solo ves el significado, la lectura y una cuadrícula.
- **Comprueba cada trazo al momento**: posición, dirección, longitud, forma y orden. Si es correcto, se ajusta a la forma buena; si no, se borra en rojo.
- **Da una pista** tras tres fallos en el mismo trazo.
- **En el reverso**, el kanji se dibuja solo, trazo a trazo, con una viñeta de cada paso.
- **Crea las tarjetas** a partir de una lista de kanji, kana o palabras, con lectura y significado, sin conexión.

| Corrección | Pista | Creación |
|---|---|---|
| ![Trazo incorrecto en rojo](capturas/correccion.png) | ![Pista tras tres fallos](capturas/pista.png) | ![Ventana para crear tarjetas](capturas/lista.png) |

## Instalación

1. Descarga `trazos_japoneses.ankiaddon` desde la sección **Releases**, o genéralo como se explica abajo.
2. Ábrelo con doble clic, acepta la instalación y reinicia Anki.
3. Ve a **Herramientas > Trazos japoneses…**, escribe tu lista y pulsa **Crear**.

Usa su propio tipo de nota; no modifica las tarjetas ni los tipos de nota que ya tengas.

## Limitaciones

- Probado en Anki 26.9 para Windows y en el móvil. El complemento se instala en el ordenador; al sincronizar, las tarjetas funcionan también en el móvil.
- El complemento crea tarjetas nuevas; no convierte las que ya existen.
- Si no hay traducción al español, el significado sale en inglés con «(en)». Se puede corregir antes de crear la tarjeta.
- Con líneas paralelas muy juntas, a veces puede aceptar un trazo fuera de orden.

## Cómo está hecho

| Ruta | Contenido |
|---|---|
| `complemento/__init__.py` | Menú y ventana de Anki |
| `complemento/nucleo.py` | Búsqueda de trazos y significados, tipo de nota |
| `complemento/tarjeta/` | Código de la tarjeta: validación, dibujo y animación |
| `complemento/datos/` | Trazos y diccionarios compactados |
| `herramientas/` | Guiones para regenerar los datos y el paquete |

La validación es geométrica: el trazo dibujado y el modelo se reducen a 32 puntos cada uno y se comparan.

Para generar el paquete instalable (solo necesita Python 3):

```
python herramientas/empaqueta.py
```

## Créditos y licencias de los datos

- **Trazos:** [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Convertidos a un formato compacto.
- **Significados y lecturas:** [JMdict y KANJIDIC2](https://www.edrdg.org/edrdg/licence.html), © Electronic Dictionary Research and Development Group, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Resumidos a partir de [jmdict-simplified](https://github.com/scriptin/jmdict-simplified).

Los archivos de `complemento/datos/` se distribuyen con esas mismas licencias.
