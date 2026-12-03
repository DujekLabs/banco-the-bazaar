| Concepto | Propósito (una frase) | Datos de los que es dueño | Dónde está su especificación |
|---|---|---|---|
| Banco de cartas | Consultar los datos de juego en castellano para una versión identificable. | Identidad de la carta, pertenencias, rarezas, efectos, encantamientos, arte y procedencia del lote. | [Banco de cartas](banco-de-cartas.md) |
| Consulta del catálogo | Encontrar cartas por héroe, texto, tipo o mecánica. | Filtros activos, búsqueda, orden y página. | [Consulta del catálogo](consulta-del-catalogo.md) |
| Ficha de carta | Leer qué hace una carta con una rareza y un encantamiento concretos. | Carta y variante en consulta, contexto de apertura y selección temporal del diálogo. | [Ficha de carta](ficha-de-carta.md) |
| Partida | Mantener la mesa que se está jugando y las piezas disponibles. | Héroe, nombre, día, nivel, capacidad, instancias, zonas, posiciones, temperaturas anotadas, notas y versión declarada. | [Partida](partida.md) |
| Lectura de mesa | Explicar qué piezas interactúan dada su colocación. | Reglas de interpretación. Vecindad, temperatura efectiva y explicaciones son derivadas. | [Lectura de mesa](lectura-de-mesa.md) |
| Build ganadora | Consultar una partida de referencia con su resultado y sus incertidumbres. | Identificador editorial, resultado, composición documentada, portada, notas y datos confirmados. | [Build ganadora](build-ganadora.md) |
| Archivo de builds | Conservar una copia de una partida que se pueda recuperar. | Clave de la copia e instantánea independiente con el estado de la partida al guardarla. | [Archivo de builds](archivo-de-builds.md) |
| Intercambio de build | Transportar una composición por un código. | Formato de intercambio y validación de huecos pendientes. | [Intercambio de build](intercambio-de-build.md) |
| Banco de builds | Compartir y consultar builds públicas. | Identidad, estado de publicación y código de la instantánea. | [Banco de builds](banco-de-builds.md) |
| Build objetivo | Saber qué piezas faltan para reunir una composición elegida. | Nombre y lista de variantes buscadas, incluidas sus repeticiones. | [Build objetivo](build-objetivo.md) |
| Ruta de build | Orientar las compras, mejoras y disposición durante una partida. | Guía editorial, etapas por huecos, ramas, objetivos, alternativas y prioridades; selección de ruta y variante. | [Ruta de build](ruta-de-build.md) |
| Parches oficiales | Consultar los parches recientes del juego y abrir las notas de Tempo. | Proyección derivada del RSS oficial de Steam y fecha de consulta. | [Parches oficiales](parches-oficiales.md) |
| Tus datos | Permitir exportar y borrar todos los datos propios. | Ninguna copia persistente; petición y confirmación temporales. | [Tus datos](tus-datos.md) |

## Dónde vive en el código

| Concepto | Módulo dueño | Almacén o cálculo |
|---|---|---|
| Banco de cartas | [banco.cjs](../../app/conceptos/banco.cjs), [datos.js](../../app/datos.js) | Lote inmutable de [colecciones.json](../../banco/colecciones.json), con un único registro por ID entre sus colecciones; arte por ID. |
| Consulta del catálogo | [consulta.cjs](../../app/conceptos/consulta.cjs) | Filtros temporales propios; índice, resultados y orden derivados. |
| Ficha de carta | [ficha.cjs](../../app/conceptos/ficha.cjs) | Selección temporal de variante y contexto. |
| Partida | [partida.cjs](../../app/conceptos/partida.cjs) | Estado de inventario independiente. Guardado compatible con la clave local `banco-the-bazaar-v1-mesa`. |
| Lectura de mesa | [lectura.cjs](../../app/conceptos/lectura.cjs) | Reglas, relaciones y temperaturas derivadas de la disposición proyectada. |
| Build ganadora | [ganadoras.cjs](../../app/conceptos/ganadoras.cjs) | Definiciones editoriales enlazadas por ID estable del banco. |
| Archivo de builds | [archivo.cjs](../../app/conceptos/archivo.cjs) | Instantáneas independientes, clave local `banco-the-bazaar-v1-builds`. |
| Intercambio de build | [intercambio-build.cjs](../../app/conceptos/intercambio-build.cjs), [codigo_build.cjs](../../tools/codigo_build.cjs) | Transformación reproducible sin almacén. |
| Banco de builds | [banco-builds.cjs](../../app/conceptos/banco-builds.cjs) | Publicaciones en GitHub. Sesión del publicador en memoria. |
| Build objetivo | [objetivo.cjs](../../app/conceptos/objetivo.cjs) | Requisitos propios; progreso derivado de las posesiones proyectadas. |
| Ruta de build | [ruta.cjs](../../app/conceptos/ruta.cjs), [ruta-datos.cjs](../../app/conceptos/ruta-datos.cjs) | Guía editorial, elección y ofertas; etapa, prioridades e intenciones derivadas. |
| Parches oficiales | [parches.cjs](../../app/conceptos/parches.cjs), [actualizar_parches.py](../../tools/actualizar_parches.py) | Copia pública generada desde el RSS de Steam. |
| Tus datos | [tus-datos.cjs](../../app/conceptos/tus-datos.cjs) | Exportación conjunta y autorización explícita de borrado; sin almacén duplicado. |

## Biblia 3.2.0

[Configuración de arquitectura](../../.biblia.json). Cada concepto tiene módulos con responsabilidad exclusiva. La [sincronización ejecutable](../../app/sincronizaciones/sistema.cjs) recibe las interfaces de los dueños y coordina persistencia, selección y acciones con resultado nombrado e identificador de flujo. La raíz de composición [app/composicion](../../app/composicion) monta las instancias, proyecta los datos para las vistas y traduce los eventos de la interfaz en acciones. [base.cjs](../../app/comunes/base.cjs) solo contiene primitivas genéricas.

El archivo `app/aplicacion.js` es un artefacto generado reproducible por [ensamblar_web.py](../../tools/ensamblar_web.py). Mantiene cada módulo en su propio ámbito y permite abrir la web desde un fichero local. En el alcance de código fuente, la comprobación de arquitectura excluye el ensamblado generado y el código de pruebas. La configuración no registra excepciones de deuda automática. El comprobador incluye controles básicos de seguridad. Los hallazgos manuales siguen documentados en el [informe vigente](../auditoria/AUDITORIA-2026-12-01.md).

La [auditoría de arranque](../arquitectura/DEUDAS-BIBLIAS-2.0.md) conserva las evidencias históricas. El [cierre local](../arquitectura/CIERRE-BIBLIAS-2.0.md) documenta los cambios y las verificaciones.
