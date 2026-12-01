# Aplicar una pieza o un cambio de variante

[Ficha de carta](../conceptos/ficha-de-carta.md) · [Partida](../conceptos/partida.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador confirma una incorporación o guarda una edición en la ficha. | La variante está disponible y el destino admite ese tipo de carta. Para colocar un objeto se necesita espacio contiguo. | La partida añade una instancia con clave propia, o actualiza rareza y encantamiento de la instancia elegida. La mesa utiliza el hueco solicitado o el primer tramo libre. |

Si el objeto no cabe, la ficha explica que faltan huecos contiguos y desactiva la incorporación a la mesa sin impedir guardarlo en el baúl. La acción vuelve a comprobar el espacio al confirmar. Dos copias del mismo ID de carta mantienen claves distintas.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acción editar, y [partida.cjs](../../app/conceptos/partida.cjs).

Desde una ruta activa, la ficha de una habilidad recomendada permite confirmar su incorporación mediante la misma acción; la consulta sin seguir la ruta es informativa.

Cuando el jugador pulsa «Ya lo tengo» o elige un resultado de «Registrar objeto» en una ruta activa, se abre la ficha en rareza base; únicamente confirmar el destino incorpora una instancia por la acción añadir de Partida. Seleccionar una pieza real de mesa o baúl usa las mismas acciones de mover, editar y subir rareza del editor de Partida. La recomendación se vuelve a derivar sin cambiar la elección de ruta.
