# Seguir una ruta

[Ruta de build](../conceptos/ruta-de-build.md) · [Partida](../conceptos/partida.md) · [Banco de cartas](../conceptos/banco-de-cartas.md)

| Cuando | Donde | Entonces |
|---|---|---|
| Jorge elige seguir una ruta | La partida tiene el héroe compatible | Se conserva la selección, sin cambiar el inventario ni el objetivo estático. |
| Cambian los huecos, la rama o el inventario | Hay una ruta seleccionada | Se deriva de nuevo la etapa y sus prioridades. Los huecos de los objetos vienen del banco. Una variante que ya no corresponde a la etapa se ignora. |
| Jorge cambia de héroe | La ruta anterior no es compatible | La ruta deja de aplicarse; las posesiones no cambian. |

El día, el nivel y los huecos son independientes. El usuario confirma los cambios manuales de rama; `auto` muestra la recomendación editorial según las adquisiciones.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acciones seguir y editar.

Cuando Jorge pulsa el incremento de un contador, y ese contador conocido todavía está dentro de los límites de Partida, se cambia solo ese dato mediante la acción existente y se vuelve a derivar la etapa. Un día o nivel desconocidos requieren anotación explícita en su campo; no se inventa su siguiente valor.

E-03: tras una selección guardada, limpiar ofertas es consecuencia de entrar o salir de la guía, no de cambiar rama o variante. Cambiar héroe o cargar una partida limpia una sola vez en la sincronización de origen; las vistas solo reinician sus búsquedas y propuesta visible. El mismo ID acompaña la escritura de almacenamiento, las acciones de los dueños y la limpieza resultante.
