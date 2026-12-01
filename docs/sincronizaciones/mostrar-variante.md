# Mostrar la variante correspondiente

[Consulta del catálogo](../conceptos/consulta-del-catalogo.md) · [Ficha de carta](../conceptos/ficha-de-carta.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador consulta una carta mediante puntero, teclado o toque. | La carta procede de resultados, de una pieza concreta o de un requisito del objetivo. | La ficha resuelve su ID y muestra el nivel que corresponda. En resultados usa la rareza inicial. La rareza de aparición solo filtra resultados. Una pieza y un requisito aportan su rareza y encantamiento propios. |

Consultar Arrocera de plata conserva los mismos segundos en la vista rápida y en el detalle. Cambiar de variante en el diálogo actualiza el panel. La mesa se edita entrando en el detalle de la pieza seleccionada.

Implementación en [ficha.cjs](../../app/conceptos/ficha.cjs) y [fichas.js](../../app/composicion/fichas.js).

E-03: `sistema.resolverVariante` lee la rareza inicial del banco o la variante concreta de instancia/requisito mediante una petición de origen común. `fichas.js` traduce sus atributos una sola vez. La consulta no abre/modifica Ficha; el disparador de diálogo invoca `abrirFicha` directamente con la variante resuelta. Confirmar una edición o alta correctamente cierra Ficha en el mismo flujo, y un cierre de consulta sin escritura invoca la acción `cerrar` una única vez.
