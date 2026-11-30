# Cargar una composición conservando la partida anterior

[Archivo de builds](../conceptos/archivo-de-builds.md) · [Partida](../conceptos/partida.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador inicia una partida, usa una build ganadora, recupera una guardada o importa una partida. | La composición pasa la validación contra el banco actual. La importación, además, requiere el formato de intercambio admitido. | La aplicación abre la composición en la mesa. Si difiere de la activa, conserva primero la anterior cuando contiene trabajo y aún no existe una copia idéntica. |

El criterio mira piezas, habilidades, notas, objetivo, temperaturas y diferencias respecto a los valores iniciales de nombre, héroe, día, nivel y capacidad. Si el archivo no puede guardar la copia previa o falla la escritura de la nueva partida, la sustitución se detiene.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acción cargar.
