# Iteración local — Rutas: alternativas y registro durante la partida

Fecha: 30/11/2026. Sigue la separación de conceptos establecida en el [registro](../conceptos/REGISTRO.md). No modifica el banco de cartas, no añade un concepto ni un almacén y no publica la web.

## Principio operativo

El jugador tiene Disco de Relojería y Mira Giroscópica en mesa, y un Ornitóptero en el baúl. La guía de cuatro huecos sigue pidiendo el Simulador de Caída Libre, pero muestra el Ornitóptero como alternativa disponible. Al elegir «Organizar lo que tengo», se previsualiza la colocación del Ornitóptero en el tramo del Simulador. Solo al confirmar se modifica Partida. El Simulador sigue pendiente; la alternativa no falsifica el progreso hacia la mesa objetivo.

En la tienda, el jugador puede añadir una carta ofrecida directamente desde la lista de alternativas o reservas. La comparación avisa si ya tiene un sustituto para ese tramo, y no recomienda volver a comprar una copia igual por encima de un objetivo pendiente. Si compra una copia inferior de una alternativa, se conserva la mejor copia en la mesa propuesta. Al adquirir una habilidad, puede abrir su ficha desde la ruta, elegir la rareza real y registrarla allí mismo.

## Decisiones y trazabilidad

| Regla | Aplicación |
|---|---|
| ARQ-001, ARQ-002, ARQ-039 | Ruta calcula una proyección efímera de coincidencias exactas y alternativas compatibles, sin leer ni escribir el estado interno de Partida. No se persiste una segunda mesa. |
| ARQ-007, ARQ-035, ARQ-016, ARQ-017 | Se reutilizan las sincronizaciones documentadas de previsualización y aplicación de piezas. La validación y aplicación finales siguen perteneciendo a Partida. |
| ARQ-040, COD-016 | Un único propietario del límite de ofertas; la vista lee ese valor. Una única regla filtra sustitutos por tamaño y asigna instancias. |
| UI-007, UI-008, UI-017, UI-019 | La etiqueta «Alternativa disponible» no equivale a objetivo conseguido. «Me lo ofrecen» no compra nada. «Registrar habilidad» abre la ficha y la incorporación exige confirmación. |
| UI-028, UI-032, ACC-003, ACC-007, ACC-010 | Se muestran nombre, zona y rareza de la alternativa, además del estado textual y color. Los botones de oferta tienen nombre accesible y tamaño mínimo. |
| PRO-001, PRO-048, PRO-026 | Se ampliaron las especificaciones de Ruta y las sincronizaciones existentes antes de modificar el código. Los casos de regresión se incorporaron a la suite. |

## Verificación

- 51 pruebas automáticas superadas, incluidas 39 anteriores y 12 nuevas para posesiones alternativas, compatibilidad, orden, duplicados, ofertas, recorrido de ficha y guías inactivas.
- Comprobador de arquitectura Biblias 2.0.0: cero errores, cero deudas, cero avisos.
- Bundle reproducido a partir de fuentes y HTML autónomo regenerado.
- No se certifica validación visual en un navegador real: la apertura local fue bloqueada por la política del navegador integrado; Firefox local estaba minimizado y no se pudo activar con el control disponible. Las pruebas de estructura y flujo simulado sí se ejecutaron. No se modificó el sitio publicado.
- No se ha ejecutado la revisión de PR ni se ha fusionado nada: este trabajo es una versión local para probar.

## Segunda iteración — comparar la mesa antes de comprar

Versión local `0bb5b389`. El usuario ve la mesa actual y la mesa que obtendría al confirmar. La comparación de posiciones y ocupación es una consulta pura de Partida (`compararDisposicion`); la cobertura de objetivos colocados se deriva de Ruta con las posesiones que están efectivamente en mesa. Se usa el mismo objetivo de etapa para ambas columnas, incluso si la compra abre otra rama; se avisa de ese cambio y no se deduce rendimiento de combate.

- **ARQ-001, ARQ-002, ARQ-039, COD-016:** no se crea otro inventario. Partida calcula las diferencias por identidad de instancia, incluyendo las nuevas piezas al baúl; la vista consume su resultado.
- **UI-007, UI-017, ACC-003, ACC-010:** se muestran entradas, salidas, movimientos de hueco y rarezas; la opción visible de colocación o de baúl se confirma con un botón que describe ese destino. Se distingue una compra de una reorganización conjunta, aunque la pieza comprada quede en el baúl.
- **UI-019, ARQ-035:** alternar vista o cancelar no escribe; una reorganización sin diferencias no confirma ni guarda. La aceptación valida el candidato antes de comparar y preserva el comportamiento ante errores de guardado.
- **ACC-008, ACC-010, ACC-011:** navegación por teclado prevista mediante controles con estado pulsado, foco en el título al abrir y devolución al control de origen al cancelar. No se afirma certificación WCAG ni comprobación visual real.
- **PRO-001, PRO-048, PRO-026, PRO-056:** se actualizaron Partida, Ruta y el contrato de previsualización antes de implementar; cinco pruebas iniciales reprodujeron las carencias y se añadieron otros seis casos de regresión.

Verificación local: **62/62** pruebas automáticas, sintaxis de bundle válida, 0 errores/deudas/avisos del comprobador de arquitectura. Se regeneró el HTML portátil. La revisión visual en navegador real sigue pendiente: la política del navegador integrado bloqueó la apertura de archivos locales en la iteración anterior. No se pretende eludirla ni se publica para probar. La revisión formal y fusión no se han realizado.

## Tercera iteración — registrar y editar inventario durante la ruta

Versión local `8ac64e48`. La ruta activa permite anotar objetos ya conseguidos sin simular una oferta, gestionar mesa y baúl, subir rareza, y avanzar día, nivel y huecos por separado. No se añade almacenamiento; se utiliza la misma Partida y sus sincronizaciones. El buscador de inventario y el de ofertas comparten la nueva consulta rápida de nombres de Consulta del catálogo, sin alterar los filtros del catálogo principal.

- **ARQ-001/002/035, COD-016:** se reutiliza el editor de Partida y su validación; la siguiente rareza y los máximos de día, nivel y capacidad son consultas o parámetros de Partida. El progreso de la ruta vuelve a derivarse al editar.
- **UI-007/017/019:** las etiquetas «Ya lo tengo» y «Me lo ofrecen» inician flujos distintos; abrir la ficha no añade objetos. La ficha comienza en la rareza base y confirma el destino. Quitar una pieza exige confirmar el nombre y que no irá al baúl.
- **UI-028/032, ACC-009/010:** el panel de acciones aparece junto a la instancia seleccionada y permite mover sin arrastrar. El baúl completo no depende de que un objeto aparezca en la guía. Los accesos superiores llevan a inventario, ofertas y compras. Los campos y contadores tienen etiquetas y los incrementos quedan inactivos al alcanzar su límite o con un valor desconocido.
- **PRO-001/048/026/056:** primero se ampliaron Ruta, Consulta y los contratos de sincronización. Se añadieron diez pruebas sobre registro, consulta independiente, desplazamiento, rareza, cancelación y avance de etapa.

Verificación: 72 de 72 pruebas automáticas superadas, arquitectura sin errores, deudas ni avisos. No se afirma haber comprobado visualmente la aplicación en un navegador real; sigue vigente el bloqueo de acceso local de la revisión anterior. No se ha publicado, fusionado ni creado un PR.

## Cuarta iteración — grafo global y proporciones correctas de las fichas

Versión local `271db63d`. Jorge señala que la mesa de Corazón de Dragón mostraba los marcos achatados y las ilustraciones recortadas, y solicita un grafo de todas las fichas y sinergias de cada build.

### Decisiones

- El grafo es una consulta de Lectura de mesa: un nodo por instancia de objeto de mesa y habilidad; una arista dirigida por cada par de la relación reconocida. Las agrupaciones y el texto original se conservan en el detalle. Las instancias desconectadas se muestran, el baúl no interviene. No hay un grafo persistido ni datos independientes de Partida.
- Las fichas del grafo conservan rareza y encantamiento, abren una ficha de solo consulta y permiten realzar entradas y salidas sin alterar ningún estado de juego. El panel se comparte entre mesa en edición, build ganadora, build guardada y ruta activa.
- Se amplió el reconocimiento a ciclos propios de vuelo, reacciones a despegue/aterrizaje, prisa y escalado de armas, carga por quemadura o uso de voladores, quemadura, efectos globales explícitos y textos reconocidos de encantamientos. Los destinos no determinados y eventos se señalan como posibles/condicionados; no es una simulación ni cobertura exhaustiva de mecánicas.
- Las medidas de las cinco variantes de los marcos existentes son aproximadamente 112×225, 222×225 y 332×225 px por celda: razones 1:2, 1:1 y 3:2. Se elimina la altura fija que aplanaba el tablero. Las columnas mantienen el ancho por hueco y los marcos su propia proporción. De los 515 objetos del banco, la mayoría tienen ilustración cuadrada, por lo que se usa `object-fit: contain` en el marco; se acepta un margen interior en vez de estirar o recortar el arte. Los nombres y estados van por debajo. Se reutilizan los marcos en catálogo, ficha y grafo.

### Comprobación

- Reglas ARQ-001/002/039 y COD-016: lectura derivada con un único propietario de las relaciones y geometría de marco compartida.
- UI-028/032 y ACC-003/010: grafo visual, leyenda de colores y trazos discontinuos, detalle textual y controles con función, nombre y estado. No se certifica accesibilidad visual sin navegador real.
- PRO-001/048: se actualizan las especificaciones de Lectura, Ficha y la sincronización de lectura antes de implementar.
- 84 pruebas automáticas, 12 nuevas. Se verifican instancias y aristas, cobertura reconocible de las builds, variante, enfoque y consulta, caso sin mesa, recolocación, build guardada y reglas CSS de proporción. La prueba de CSS verifica las reglas de código, no los tamaños computados por un navegador.
- Diagnóstico con los marcos reales: relación 0,498 / 0,987 / 1,476; coincide aproximadamente con los tamaños 0,5 / 1 / 1,5. Vuelo y quemadura: 10 nodos, 59 flechas. Corazón de Dragón: 5 nodos, 37 flechas. Frío, quemadura y veneno: 7 nodos, 13 flechas.
- Comprobador de arquitectura sin errores, deudas ni avisos. La comprobación visual en navegador local permanece bloqueada; no se ha publicado ni fusionado, y el sitio público sigue en su versión anterior.

## Quinta iteración — fuente real del juego y escala única

Versión local `f094f6ec`. No se vuelve a extraer ni se altera la instalación de Steam; se comprueba la procedencia de los datos y se mejora su presentación en la web.

### Evidencia del cliente instalado

| Fuente | Verificación |
|---|---|
| `TheBazaar_Data/StreamingAssets/GameData.db.zip` | Base inicial distribuida con el juego (2.709 filas); no es la fuente actual. |
| Caché activa `prod/cache/GameData.db` | 3.445 filas: SHA-256 `9344d1dc9b749f10eeb0f29d91757bafe0d14d8be6cba53cf0beb47cd3efb236`, exactamente el registrado por el banco. Los 824 IDs están presentes; 0 discrepancias de tamaño en los 515 objetos. |
| Caché activa `prod/cache/translations/es-ES.bytes` | SQLite con 9.263 traducciones; SHA-256 `c7ac8867acffd404b48fce3f8587eecd93418179993e29f42eb9095a7baa493a`, exactamente el del banco. De 2.590 claves localizables de nuestra selección, 2.589 traducidas; falta una descripción de Pirómano de Biblioteca, no hay títulos ausentes. |
| Arte extraído del juego, `fuente_arte` | Los 824 WebP coinciden con la huella registrada; se usan los mismos recursos. Texturas como Dron, Auriculares, Motor de Globo y Corazón de Dragón son cuadradas independientemente de Size. |
| `cardframes_assets_all.bundle` | Metadatos Sprite Silver del juego: Small 256×512; Medium 512×512; Large 1024×512, con márgenes transparentes (parte visible ~726×498); confirmar el tamaño lógico con Size y no con el tamaño de almacenamiento. |

### Implementación

- Una unidad de hueco visual: `--game-slot:clamp(74px,8vw,164px)`, derivada de la captura de juego (diez huecos ocupan aproximadamente el 80 % de su anchura). Las unidades de ancho 1/2/3 y dos unidades de altura coinciden con los tamaños lógicos del juego. En píxeles CSS a anchura 2048: ~164×328, 328×328 y 492×328. No se promete identidad de píxeles físicos entre resoluciones o DPI.
- Catálogo sin cajas iguales: una tarjeta ocupa un ancho proporcional a Size, con nombres y rareza fuera. Mesa, propuesta y baúl conservan la misma unidad independientemente de los huecos desbloqueados; ficha de consulta y grafo también la usan. Los listados compactos usan un único factor de reducción, conservando el aspecto del marco. Las celdas de los strips de marco existentes mantienen su proporción intrínseca.
- Las ilustraciones se ajustan conservando su aspecto original; al ser texturas cuadradas, pueden quedar márgenes internos en marcos rectangulares. No se afirma reproducir exactamente el muestreo de las texturas que hace el renderizador 3D del juego. No se han añadido ni vuelto a extraer recursos audiovisuales.

### Revisión

Se aplican ARQ-039/COD-016 (tamaño propio desde el banco, una geometría común), UI-028/032, ACC-005/006 (lectura, reflujo y scroll interno), PRO-001/048/056. 87 pruebas automáticas aprobadas, sintaxis y arquitectura sin errores/deudas/avisos. Los nuevos casos verifican clases de tamaño, unidades de layout del grafo y CSS compartida; no son mediciones de navegador real. La consulta en navegador integrado de la URL pública mostró aún scripts de la antigua versión `58a13ba0`. La vista previa local HTTP sobre loopback no respondió y se cerró el proceso; sigue pendiente la verificación visual real de los cambios. No se ha publicado ni creado un PR.

