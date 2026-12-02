# Cierre local de las deudas de Biblias 2.0.0

**30/11/2026.** Alcance: corrección de los diez hallazgos manuales del [informe de arranque](DEUDAS-BIBLIAS-2.0.md) y de los problemas identificados en Rutas. No se ha publicado ni modificado GitHub.

## Arquitectura resultante

| Deuda | Corrección implementada | Evidencia |
|---|---|---|
| A-01 | Ruta recibe capacidad, elección y posesiones proyectadas por ID, clave, variante y zona. No recibe el objeto de Partida. | `sistema.contexto`, `ruta.cjs` |
| A-02 | Ruta propone claves y posiciones; Partida prepara y valida la distribución, conserva lo que cabe y manda el resto al baúl. Confirmación posterior. | `ruta.intenciones`, `partida.preparar`, `sistema.previsualizar/aceptar` |
| A-03 | Carga independiente: una guía o un objetivo obsoleto no invalidan las piezas. Se conserva el tablero válido. | Prueba de carga legada y prueba de cambio de héroe |
| A-04 | Partida, Ruta y Build objetivo tienen estados propios. El formato histórico combinado se reconstruye únicamente al guardar, exportar o leer una proyección. | Prueba de dueños independientes |
| A-05 | Acciones ejecutables identificadas por nombre: editar, seguir, previsualizar, aceptar, fijar objetivo, guardar y cargar. Las vistas no escriben los almacenes. | `app/sincronizaciones/sistema.cjs` |
| A-06 | Banco inmutable, metadatos y efectos proyectados, filtro de huecos consultado a Partida, frecuencia de ganadoras consultada a su dueño, variante de Ficha propia. | Los módulos solo importan primitivas comunes o datos del mismo concepto. |
| A-07 | Diez conceptos declarados con dueño y módulo propio. Las tres builds ganadoras enlazan por ID estable. Las vistas y el montaje quedan en composición. | [Registro](../conceptos/REGISTRO.md), [configuración vigente](../../.biblia.json) |
| A-08 | Cada ejecución de sincronización genera un ID de flujo; registra pasos, concepto, acción y resultado en una traza temporal acotada. | Prueba de ID común en confirmar propuesta |
| A-09 | Entradas identificadas y resultados `{ok,...}` / `{ok:false,codigo,mensaje}`. Primero se valida y guarda; solo entonces se actualiza la memoria. Caducidad de propuestas por cambio de partida u oferta. | Pruebas de fallo de guardado, sustitución y propuesta caducada. |
| A-10 | Panel Tus datos: descargar mesa y archivo de builds, borrar ambas claves con confirmación explícita, restablecer estados propios y limpiar ofertas. | Prueba de exportación y borrado confirmado. |

La arquitectura no depende de ámbitos globales de scripts clásicos. Las unidades de dominio conservan ámbitos privados en CommonJS; el ensamblado para navegador se genera de forma determinista, sin dependencias externas. El comprobador analiza los ficheros fuente reales, no las copias generadas. Las claves de almacenamiento y la exportación `banco-mesa-1` se han mantenido; la nueva exportación conjunta se llama `banco-datos-2` y no sustituye la importación de mesa individual.

## Pantalla Rutas

- Cabecera persistente con acceso a Catálogo, Mi mesa, Builds y Rutas. Se ajustan los márgenes de desplazamiento para no ocultar los destinos.
- Cabecera más compacta. Mesa recomendada y primera compra prioritaria aparecen antes de la mesa real. Acceso directo a alternativas.
- La mesa real vacía se describe sin ocupar otra cuadrícula completa; la acción Editar mi mesa sigue disponible.
- Se cambia «Buscar» a «Por conseguir» y se identifica la consulta de ficha con etiqueta accesible.
- Se suprime la repetición rama/título y el botón redundante de Mi mesa en la cabecera.
- Conserva la previsualización, la decisión de registrar al baúl o colocar, el seguimiento de etapas y las habilidades. Las cuadrículas mantienen desplazamiento horizontal propio cuando no caben.

Se verificó la estructura de renderizado por pruebas automáticas. No se ha podido obtener una captura gráfica real de la web local: los intentos con Chrome y Firefox en modo headless no generaron imagen. La comprobación visual de posiciones, foco y lectura en móvil/escritorio permanece pendiente de revisión en el navegador del usuario. No se ha utilizado la publicación como método de prueba.

## Comprobación local

- `node .github/biblias/comprobar.js arquitectura`: 0 errores, 0 deudas apuntadas, 0 avisos.
- `node .github/biblias/comprobar.js arquitectura --deudas`: `[]`.
- Prueba negativa aislada del comprobador: un `require("./partida.cjs")` dentro de Ruta produce ARQ-002 y salida 1. Así se acredita que las dependencias CommonJS ahora son visibles; no se añadió esa importación al proyecto.
- Pruebas de regresión: ejecución de los 28 casos originales más 11 casos nuevos (39 en total), incluidos arranque de las cuatro secciones del bundle y arranque del HTML portátil.
- `node --check app/aplicacion.js`: sintaxis válida.
- `node .github/biblias/comprobar.js revision`: no ejecutable con éxito en este directorio; PRO-056 (no hay HEAD accesible). No se ha simulado un commit de revisión.

## Límites conservados

No se simulan combates ni precios; las variantes de guía pendientes de verificar siguen marcadas como tales. Los IDs de cartas que hayan desaparecido del banco actual siguen siendo incompatibles: no se inventan equivalencias entre versiones. Las trazas son temporales y contienen nombres de acciones y resultados, no copias de inventario. La exportación completa permite descargar los datos; la importación continúa admitiendo una mesa individual. No se ha activado protección remota ni publicado el workflow. La verificación oficial de revisión y la revisión visual se realizarán cuando exista un entorno local con historial Git y navegador operativo.

