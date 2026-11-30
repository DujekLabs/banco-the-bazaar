# Guardar una copia de la partida

[Partida](../conceptos/partida.md) · [Archivo de builds](../conceptos/archivo-de-builds.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador pulsa «Guardar build». | Hay una partida activa válida y el navegador acepta la escritura. | El archivo asigna una nueva clave e incorpora una copia independiente al principio de la lista. |

El guardado explícito puede repetirse. Si falla la escritura, el archivo conserva su lista en memoria y la web ofrece exportar la mesa. La copia tiene identidad propia y no se sincroniza con ediciones posteriores (distinción con CAT-A24).

Antes de escribir cualquiera de las claves de mesa o archivo se comparan las dos cadenas guardadas con las leídas en esta sesión. El valor vigente del navegador manda; si alguna cadena difiere, se rechaza la operación y la sesión debe recargar. Tras cada escritura propia se actualiza la base de comparación. Antes de confirmar una propuesta, sustituir mesa o borrar se hace la misma comprobación. El evento de almacenamiento solo anticipa el aviso, y no reemplaza la comprobación al escribir. Web Storage no ofrece una operación atómica de comparación y escritura entre pestañas; esta protección evita sobrescribir una edición ya observada, no garantiza exclusión mutua de cambios exactamente simultáneos.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acción guardarBuild, y [archivo.cjs](../../app/conceptos/archivo.cjs).
