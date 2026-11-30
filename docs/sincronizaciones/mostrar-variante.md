# Mostrar la variante correspondiente

[Consulta del catálogo](../conceptos/consulta-del-catalogo.md) · [Ficha de carta](../conceptos/ficha-de-carta.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador consulta una carta mediante puntero, teclado o toque. | La carta procede de resultados, de una pieza concreta o de un requisito del objetivo. | La ficha resuelve su ID y muestra el nivel que corresponda. En resultados usa la rareza filtrada disponible o la inicial. Una pieza y un requisito aportan su rareza y encantamiento propios. |

Consultar Arrocera de plata conserva los mismos segundos en la vista rápida y en el detalle. Cambiar de variante en el diálogo actualiza el panel. La mesa se edita entrando en el detalle de la pieza seleccionada.

Implementación en [ficha.cjs](../../app/conceptos/ficha.cjs) y [fichas.js](../../app/composicion/fichas.js).
