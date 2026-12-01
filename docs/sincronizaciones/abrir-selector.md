# Abrir el catálogo desde una partida

[Partida](../conceptos/partida.md) · [Consulta del catálogo](../conceptos/consulta-del-catalogo.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador pide añadir un objeto a la mesa o al baúl, o una habilidad a la partida. | La petición conserva el destino y, si procede, el hueco elegido. | El catálogo empieza en la primera página con el héroe de esa partida, sus comunes incluidas y el tipo correspondiente a la zona. |

Al cancelar se vuelve a la mesa. Si el jugador pulsa «Catálogo» en la navegación principal, sale del selector aunque ya esté en esa pantalla. Al limpiar los filtros mientras se elige se recuperan el héroe y el tipo del destino. La decisión de incorporar una carta llega al confirmar en su ficha.

Cuando el destino es la mesa, cada objeto indica si cabe en el hueco pedido o en algún tramo libre contiguo. El jugador puede limitar la consulta a los objetos que caben; limpiar los filtros vuelve a mostrar todos. Los objetos que no caben siguen siendo consultables y se pueden adquirir para el baúl. El aviso del selector y la confirmación usan la misma comprobación de espacio de la Partida.

Implementación en [consulta.cjs](../../app/conceptos/consulta.cjs), [partida.cjs](../../app/conceptos/partida.cjs) y [inicio.js](../../app/composicion/inicio.js).

E-03: `sistema.prepararSelector` contiene el disparador, la consulta del héroe en `donde` y una única actualización de filtros en `entonces`. `consultarCatalogo` proyecta qué objetos caben consultando la colocación de Partida sin cambiarla.
