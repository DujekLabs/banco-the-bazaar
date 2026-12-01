# Cargar una composición conservando la partida anterior

[Archivo de builds](../conceptos/archivo-de-builds.md) · [Partida](../conceptos/partida.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador inicia una partida, usa una build ganadora, recupera una guardada o importa una partida. | La composición pasa la validación contra el banco actual. La importación, además, requiere el formato de intercambio admitido. | La aplicación abre la composición en la mesa. Si difiere de la activa, conserva primero la anterior cuando contiene trabajo y aún no existe una copia idéntica. |

El criterio mira piezas, habilidades, notas, objetivo, temperaturas y diferencias respecto a los valores iniciales de nombre, héroe, día, nivel y capacidad. Si el archivo no puede guardar la copia previa o falla la escritura de la nueva partida, la sustitución se detiene.

Al abrir o recargar, la ausencia real de una clave es distinta de un JSON ilegible, una incompatibilidad del banco o un fallo de acceso. Los tres últimos se explican con un aviso persistente y bloquean la escritura. Se conservan las entradas compatibles para consulta, sin alterar los originales del navegador; solo la recuperación confirmada puede reemplazar las claves incompatibles. Recargar vuelve a leer los originales actuales, invalida las ofertas pendientes y nunca guarda.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acción cargar.

E-03: las decisiones se organizan como `cuando` (petición y estado de guardado vigente), `donde` (validar/proyectar instantánea y consultar copia de la anterior), `entonces` (archivar si procede, guardar, aplicar y limpiar ofertas/cerrar ficha). No cambia el formato ni las precauciones de recuperación de E-02.
