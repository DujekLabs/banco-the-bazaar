# Comparar lo que se posee con el objetivo

[Partida](../conceptos/partida.md) · [Build objetivo](../conceptos/build-objetivo.md)

| Cuando | Donde | Entonces |
|---|---|---|
| Se dibuja el objetivo de la partida, también después de cambiar posesiones o variantes. | Hay requisitos y se conocen las instancias en mesa, baúl y habilidades. | La comparación consume cada instancia como máximo una vez. Reserva primero las coincidencias completas, priorizando requisitos con encantamiento y rareza más alta, y después empareja por ID los requisitos restantes. |

Una rareza superior sirve. Un encantamiento vacío en el requisito admite cualquier encantamiento de la pieza. Cuando coinciden solo los IDs, la interfaz señala la variante que falta ajustar. El total se vuelve a calcular según CAT-S12.

Implementación en [mesa.js](../../app/mesa.js) y [modelo.js](../../app/modelo.js).
