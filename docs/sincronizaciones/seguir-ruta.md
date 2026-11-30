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
