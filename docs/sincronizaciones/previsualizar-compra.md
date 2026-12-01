# Previsualizar y registrar una compra

[Ruta de build](../conceptos/ruta-de-build.md) · [Partida](../conceptos/partida.md)

| Cuando | Donde | Entonces |
|---|---|---|
| Jorge elige una oferta anotada o pide ordenar sus posesiones | Se conoce la variante, la partida y el objetivo de etapa | Se calcula una copia válida con la propuesta, sin persistir ni añadir otras piezas hipotéticas. Ruta reserva primero los objetivos exactos y propone alternativas poseídas para los tramos pendientes que correspondan. Partida valida toda la distribución. Se consulta a Partida la diferencia por instancia y a Ruta la cobertura de la misma etapa de referencia. Se muestran las dos mesas y los cambios de posición, entradas y salidas; la opción solo baúl muestra la mesa intacta y la compra en baúl. La propuesta no modifica la guía ni el progreso hacia objetivos exactos. |
| Confirma después de comprar en el juego, o confirma la reorganización | La partida y la oferta de origen no han cambiado, la opción visible es válida y la propuesta tiene una adquisición o una diferencia real en la disposición | Se conserva el nuevo estado y se vuelve a leer la ruta. No se vende ninguna instancia. |

La oferta es una copia adquirida, no una mejora automática de otra. Las ofertas no registradas no modifican la partida. Las piezas de futuro pueden registrarse directamente en el baúl.

Contrato: `PrevisualizarCompra` proyecta los candidatos a Ruta, recibe intenciones, pide a Partida preparar la compra y la colocación y conserva una propuesta validada con revisión del origen. `ConfirmarCompra` vuelve a validar la revisión y Partida, guarda antes de aplicar; solo después comunica éxito y retira la oferta. `CancelarPropuesta` no altera las posesiones. Todas las acciones de cada petición comparten un identificador de flujo. Un fallo de persistencia devuelve un error nombrado y conserva el estado anterior.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acciones previsualizar y aceptar.

E-03: `previsualizarCompra` declara el resultado de preparar la compra (`cuando`), la consulta de etapa y alternativa (`donde`) y la preparación de la distribución (`entonces`). `aceptar` valida vigencia, oferta y propuesta antes de guardar. Las acciones de UI que escriben usan el bloqueo de origen descrito en Guardar build; el núcleo de los conceptos no conoce Web Locks.
