# Cargar una composición conservando la partida anterior

[Archivo de builds](../conceptos/archivo-de-builds.md) · [Partida](../conceptos/partida.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador usa una build ganadora, recupera una guardada o importa una partida. | La composición pasa la validación contra el banco actual. La importación, además, requiere el formato de intercambio admitido. | La aplicación abre la composición en la mesa. Si difiere de la activa, conserva primero la anterior cuando contiene trabajo según el criterio de la aplicación y aún no existe una copia idéntica. |

El criterio actual mira piezas, habilidades, notas, objetivo y nombre distinto del inicial. Cambiar únicamente día, nivel, héroe, capacidad o temperaturas no activa esa conservación. Si el archivo no puede guardar la copia previa, la sustitución se detiene.

Implementación en [mesa.js](../../app/mesa.js) y [inicio.js](../../app/inicio.js).
