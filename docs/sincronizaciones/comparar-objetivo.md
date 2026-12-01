# Comparar lo que se posee con el objetivo

[Partida](../conceptos/partida.md) · [Build objetivo](../conceptos/build-objetivo.md)

| Cuando | Donde | Entonces |
|---|---|---|
| Se dibuja el objetivo de la partida, también después de cambiar posesiones o variantes. | Hay requisitos y se conocen las instancias en mesa, baúl y habilidades. | La comparación consume cada instancia como máximo una vez. Reserva primero las coincidencias completas, priorizando requisitos con encantamiento y rareza más alta, y después empareja por ID los requisitos restantes. |

Una rareza superior sirve. Un encantamiento vacío en el requisito admite cualquier encantamiento de la pieza. Cuando coinciden solo los IDs, se muestran la variante actual y la requerida. Cada coincidencia permite localizar y seleccionar la instancia en su zona de la partida. El total y el desglose se vuelven a calcular según CAT-S12.

Implementación en [objetivo.cjs](../../app/conceptos/objetivo.cjs) y la proyección en [entorno.js](../../app/composicion/entorno.js).

E-03: la proyección de posesiones (ID, variante, zona y clave) se construye en `sistema.compararObjetivo`; la vista solamente presenta las coincidencias que devuelve el dueño de la comparación.
