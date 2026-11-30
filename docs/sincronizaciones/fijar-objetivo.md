# Fijar las piezas de una build como objetivo

[Build ganadora](../conceptos/build-ganadora.md) · [Build objetivo](../conceptos/build-objetivo.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador elige «Fijar como objetivo» sobre una build ganadora o guardada. | La referencia contiene objetos en mesa o habilidades. | El objetivo guarda su nombre y las variantes requeridas. Los objetos siguen el orden del tablero de referencia y las habilidades se añaden después. |

El baúl de la referencia no aporta requisitos. La mesa y el baúl de la partida activa conservan su composición. Una referencia sin ninguna pieza elegible deja vigente el objetivo anterior.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acción fijarObjetivo.
