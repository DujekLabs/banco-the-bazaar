# Abrir el catálogo desde una partida

[Partida](../conceptos/partida.md) · [Consulta del catálogo](../conceptos/consulta-del-catalogo.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador pide añadir un objeto a la mesa o al baúl, o una habilidad a la partida. | La petición conserva el destino y, si procede, el hueco elegido. | El catálogo empieza en la primera página con el héroe de esa partida, sus comunes incluidas y el tipo correspondiente a la zona. |

Al cancelar se vuelve a la mesa. Al limpiar los filtros mientras se elige se recuperan el héroe y el tipo del destino. La decisión de incorporar una carta llega al confirmar en su ficha.

Implementación en [inicio.js](../../app/inicio.js) y [catalogo.js](../../app/catalogo.js).
