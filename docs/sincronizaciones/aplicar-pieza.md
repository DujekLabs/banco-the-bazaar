# Aplicar una pieza o un cambio de variante

[Ficha de carta](../conceptos/ficha-de-carta.md) · [Partida](../conceptos/partida.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador confirma una incorporación o guarda una edición en la ficha. | La variante está disponible y el destino admite ese tipo de carta. Para colocar un objeto se necesita espacio contiguo. | La partida añade una instancia con clave propia, o actualiza rareza y encantamiento de la instancia elegida. La mesa utiliza el hueco solicitado o el primer tramo libre. |

Si el objeto no cabe, la ficha explica que faltan huecos contiguos y desactiva la incorporación a la mesa sin impedir guardarlo en el baúl. La acción vuelve a comprobar el espacio al confirmar. Dos copias del mismo ID de carta mantienen claves distintas.

Implementación en [mesa.js](../../app/mesa.js) y [inicio.js](../../app/inicio.js).
