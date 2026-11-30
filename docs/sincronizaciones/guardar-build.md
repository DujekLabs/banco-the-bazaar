# Guardar una copia de la partida

[Partida](../conceptos/partida.md) · [Archivo de builds](../conceptos/archivo-de-builds.md)

| Cuando | Donde | Entonces |
|---|---|---|
| El jugador pulsa «Guardar build». | Hay una partida activa válida y el navegador acepta la escritura. | El archivo asigna una nueva clave e incorpora una copia independiente al principio de la lista. |

El guardado explícito puede repetirse. Si falla la escritura, el archivo conserva su lista en memoria y la web ofrece exportar la mesa. La copia tiene identidad propia y no se sincroniza con ediciones posteriores (distinción con CAT-A24).

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acción guardarBuild, y [archivo.cjs](../../app/conceptos/archivo.cjs).
