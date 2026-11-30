| Concepto | Propósito (una frase) | Datos de los que es dueño | Dónde está su especificación |
|---|---|---|---|
| Banco de cartas | Consultar los datos de juego en castellano para una versión identificable. | Identidad de la carta, pertenencias, rarezas, efectos, encantamientos, arte y procedencia del lote. | [Banco de cartas](banco-de-cartas.md) |
| Consulta del catálogo | Encontrar cartas por héroe, texto, tipo o mecánica. | Filtros activos, búsqueda, orden y página. | [Consulta del catálogo](consulta-del-catalogo.md) |
| Ficha de carta | Leer qué hace una carta con una rareza y un encantamiento concretos. | Carta y variante en consulta, contexto de apertura y selección temporal del diálogo. | [Ficha de carta](ficha-de-carta.md) |
| Partida | Mantener la mesa que se está jugando y las piezas disponibles. | Héroe, nombre, día, nivel, capacidad, instancias, zonas, posiciones, temperaturas anotadas, notas y versión declarada. | [Partida](partida.md) |
| Lectura de mesa | Explicar qué piezas interactúan dada su colocación. | Reglas de interpretación. Vecindad, temperatura efectiva y explicaciones son derivadas. | [Lectura de mesa](lectura-de-mesa.md) |
| Build ganadora | Consultar una partida de referencia con su resultado y sus incertidumbres. | Identificador editorial, resultado, composición documentada, portada, notas y datos confirmados. | [Build ganadora](build-ganadora.md) |
| Archivo de builds | Conservar una copia de una partida que se pueda recuperar. | Clave de la copia e instantánea independiente con el estado de la partida al guardarla. | [Archivo de builds](archivo-de-builds.md) |
| Build objetivo | Saber qué piezas faltan para reunir una composición elegida. | Nombre y lista de variantes buscadas, incluidas sus repeticiones. | [Build objetivo](build-objetivo.md) |
| Ruta de build | Orientar las compras, mejoras y disposición durante una partida. | Guía editorial, etapas por huecos, ramas, objetivos, alternativas y prioridades; selección de ruta y variante. | [Ruta de build](ruta-de-build.md) |

## Dónde vive en el código

| Concepto | Módulo | Almacén o cálculo | Deuda observada |
|---|---|---|---|
| Banco de cartas | [preparar_web.py](../../tools/preparar_web.py), [modelo.js](../../app/modelo.js) | [catalogo-es.json](../../banco/catalogo-es.json) y [arte por ID](../../banco/imagenes/). El JS de la web, el CSV y el HTML portátil contienen representaciones derivadas. | El repositorio solo reproduce el tramo del JSON a la web. El generador incluido tampoco reconstruye el CSV. |
| Consulta del catálogo | [catalogo.js](../../app/catalogo.js), [inicio.js](../../app/inicio.js) | Estado temporal en memoria. Índice y recuentos derivados del banco. | El vocabulario de mecánicas está repartido entre búsqueda y resaltado de fichas. |
| Ficha de carta | [fichas.js](../../app/fichas.js), [catalogo.js](../../app/catalogo.js), [inicio.js](../../app/inicio.js) | Memoria del navegador. [Recursos de interfaz](../../app/interfaz/) y [estilos del juego](../../app/juego.css). | La rareza inicial se resuelve en dos lugares al abrir la vista rápida y el diálogo. |
| Partida | [modelo.js](../../app/modelo.js), [mesa.js](../../app/mesa.js), [inicio.js](../../app/inicio.js) | Entrada local `banco-the-bazaar-v1-mesa`. Intercambio manual por fichero `banco-mesa-1`. | La recuperación contrasta la partida con las cartas actuales aunque lleve una versión anterior. |
| Lectura de mesa | [lectura.js](../../app/lectura.js), presentada por [mesa.js](../../app/mesa.js) | Reglas de efectos reconocidos, vecinos, temperaturas, relaciones y tiempos base calculados en memoria al dibujar la mesa. | Cobertura parcial de efectos; no se simula el combate ni los encantamientos. |
| Build ganadora | [modelo.js](../../app/modelo.js), [mesa.js](../../app/mesa.js), [catalogo.js](../../app/catalogo.js) | Definiciones `originals` incluidas en la aplicación. La vista se obtiene con `preset`. | Las definiciones enlazan piezas por el nombre inglés. |
| Archivo de builds | [modelo.js](../../app/modelo.js), [mesa.js](../../app/mesa.js) | Entrada local `banco-the-bazaar-v1-builds`. | La aplicación mezcla en la misma lista guardados explícitos y copias de conservación. La exportación abarca la partida activa. |
| Build objetivo | [mesa.js](../../app/mesa.js), [modelo.js](../../app/modelo.js) | `goal` dentro de la partida. El progreso se recalcula en memoria. | El mismo objeto persistido conserva el inventario y describe el objetivo. El progreso se calcula aparte. |
| Ruta de build | [rutas-datos.js](../../app/rutas-datos.js), [rutas.js](../../app/rutas.js), [rutas-vista.js](../../app/rutas-vista.js) | Definición editorial por ID del banco; selección `route` de la partida; ofertas temporales. Recomendación y previsualización derivadas. | Piloto Stelle; no estima probabilidades, precios ni resultado de combate. |
