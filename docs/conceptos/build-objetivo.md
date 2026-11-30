# Build objetivo

Saber qué piezas faltan para reunir una composición elegida.

## Estado

El objetivo conserva nombre y una lista de variantes requeridas. Cada entrada contiene ID de carta, rareza y encantamiento solicitado, y admite repeticiones. Se obtiene de los objetos de la mesa de referencia en orden y sus habilidades. El baúl de la referencia queda fuera de esa selección.

## Acciones

Fijar (composición) → objetivo o aviso si no contiene piezas. Comparar (objetivo, posesiones) → estado por requisito y recuentos de completas, por mejorar y por conseguir, agrupados en cartas y habilidades. Localizar (requisito emparejado) → selección de la instancia en su zona. Cambiar (referencia) → sustitución de los requisitos.

## Prueba de comportamiento

Si el objetivo pide dos Sorbetes y se posee uno, se cuenta uno. Un Sorbete de diamante satisface un requisito de oro. Si el objetivo exige un encantamiento concreto, la coincidencia completa requiere ese encantamiento.

## Alcance

El objetivo mide progreso como CAT-A26, aquí mediante piezas adquiridas. Cada copia se usa a lo sumo una vez. Se reservan primero las coincidencias completas. Una copia en el baúl puede satisfacer el requisito. El orden físico actual de la mesa no interviene en la puntuación.

## Casos y límites actuales

El objetivo se copia al fijarlo y se conserva como estado independiente asociado a la partida aunque el jugador mueva su inventario o consulte otra referencia. Cargar otra partida carga su propio objetivo, si lo tiene. «Mejorar» indica posesión sin alcanzar la rareza o encantamiento requeridos. Se muestran la variante buscada y la actual. El recuento es derivado (CAT-S12).

## Sincronizaciones

- [Fijar objetivo](../sincronizaciones/fijar-objetivo.md)
- [Comparar objetivo](../sincronizaciones/comparar-objetivo.md)
