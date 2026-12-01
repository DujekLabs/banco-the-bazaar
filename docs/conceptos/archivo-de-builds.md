# Archivo de builds

Conservar una copia de una partida que se pueda recuperar.

## Estado

Cada guardado tiene clave propia y una copia independiente del contenido de una partida, incluida su build objetivo cuando existe. Las entradas recientes se sitúan primero. Abrir una build permite consultar la copia sin modificarla.

## Acciones

Guardar (partida) → copia con clave o aviso si no se puede escribir. Consultar (clave) → composición guardada. Cargar (clave) → sustitución de la partida activa tras comprobar su validez. Fijar como objetivo (clave) → variantes deseadas.

## Prueba de comportamiento

Al guardar una mesa y después mover su Arrocera al baúl, la copia guardada sigue mostrando la Arrocera en la mesa. Dos guardados manuales de la misma disposición crean dos entradas.

## Alcance

El nombre «guardado» comparte con CAT-A15 el propósito de volver a algo. Aquí se conserva el contenido de la partida en el momento del guardado. El guardado explícito y la conservación automática previa a una sustitución usan el mismo archivo.

## Casos y límites actuales

Al recuperar el archivo se presentan las entradas compatibles con el banco actual sin modificar el original. Archivo valida la clave de cada entrada: cadena de 1 a 80 caracteres alfanuméricos, guion o guion bajo, y conserva solo la clave y la composición suministrada. Si hay entradas incompatibles, bloquea el guardado hasta que Jorge decida recuperar las compatibles; las copias válidas permanecen en su orden original y los datos sin filtrar se pueden descargar. El intercambio manual entre dispositivos exporta una partida activa. Tus datos permite descargar la partida activa y todas las copias guardadas en un documento conjunto, así como borrar ambas claves locales previa confirmación.

## Sincronizaciones

- [Guardar build](../sincronizaciones/guardar-build.md)
- [Cargar partida](../sincronizaciones/cargar-partida.md)
- [Fijar objetivo](../sincronizaciones/fijar-objetivo.md)
