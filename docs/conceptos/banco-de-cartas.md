# Banco de cartas

Consultar los datos de juego en castellano para una versión identificable.

## Estado

El ID del juego identifica tanto objetos como habilidades. Una carta puede pertenecer a varios héroes o al fondo común. El banco conserva nombre ES/EN, tamaño, etiquetas, rareza inicial, variantes disponibles, referencias de texto, efectos resueltos, encantamientos e ilustración. La procedencia del arte identifica el paquete, la textura y el WebP obtenido cuando está disponible. Los hashes de datos y traducción identifican el lote de origen; la huella `data-build` del índice identifica la selección y la proyección web generadas.

## Acciones

Preparar banco web (JSON, imágenes) → versión y cartas de consulta. La preparación falla si falta una ilustración referenciada. Generar portátil (banco, destino) → HTML con datos, código e imágenes integrados. El README describe la actualización disponible en el repositorio.

Actualizar lote (caché local verificada, manifiesto de colecciones) → datos y traducciones del mismo lote para todas las colecciones declaradas. Se conservan los IDs, el arte y las notas editoriales. Las variantes retiradas se proyectan como históricas con su fecha para poder abrir las partidas guardadas. La rareza de aparición siempre procede del lote nuevo.

## Prueba de comportamiento

Al consultar Arrocera en plata aparecen 4,0 s de enfriamiento y 2 segundos de prisa. En oro, el efecto da 3 segundos. Ambas variantes comparten identidad e ilustración.

## Alcance

Las etiquetas se solapan como en CAT-A14. Su asignación procede del juego. Una edición del jugador pertenece a su partida. La versión derivada procede de los hashes de datos y traducción, que no identifican por sí solos un parche comercial ni una revisión del arte.

## Casos y límites actuales

La captura del 30 de noviembre de 2026 contiene 824 IDs distintos. De ellos, 672 son normales y 152 especiales. Un ID con disponibilidad `GuidOnly` puede figurar en una consulta de especiales aunque se desconozca su vía de obtención. El proceso versionado parte de la extracción ya normalizada. El documento de traspaso identifica como fuentes `GameData.db`, `translations/es-ES.bytes` y los paquetes de recursos del cliente.

## Sincronizaciones

- [Preparar consulta](../sincronizaciones/preparar-consulta.md)
- [Mostrar variante](../sincronizaciones/mostrar-variante.md)

### Comprobación contra el cliente instalado (30/11/2026)

La base actualizada del juego se consulta en la caché local `prod/cache/GameData.db`, no en la base inicial incluida en Steam. Su SHA-256 coincide con `sha256_datos` del lote; la traducción `prod/cache/translations/es-ES.bytes` coincide con `sha256_traduccion`. Se comprobó que los 824 IDs existen, que los huecos de los 515 objetos coinciden con Size y que las 824 imágenes conservan su huella de extracción. El cliente contiene 3.445 registros de cartas/eventos y 9.263 entradas de traducción española. La selección histórica del 30/11 contiene objetos/habilidades de Stelle, Jules y comunes, no la totalidad de héroes, eventos ni textos. Los archivos originales de marco se identifican en cardframes_assets_all.bundle; el marco grande tiene márgenes transparentes en su rectángulo de textura de 1024×512, con una parte visible de aproximadamente 726×498. Los objetos no adquieren tamaño de mesa a partir de su textura cuadrada.

**Contrato de variante (E-03).** Banco suministra el validador puro del lote inmutable: ID, rareza existente y encantamiento vacío o disponible para esa rareza. La composición da esa regla a Partida, Build objetivo, Ruta y Ficha; no comparten estado mutable ni se llaman unos a otros. La consulta de variante emplea la rareza inicial cuando no hay una variante concreta; si se solicita una instancia, requisito o rareza concreta, se valida la variante exacta sin sustituirla automáticamente.

### Ampliación de Dooley (01/12/2026)

La selección de héroes consultables procede del manifiesto `banco/colecciones.json`, no de las pantallas. `catalogo-es.json` conserva el lote anterior íntegro y `catalogo-dooley-es.json` solo incorpora IDs inéditos: son colecciones disjuntas del mismo Banco, no dos fuentes del mismo dato. La preparación rechaza duplicados o huellas de otro lote. Se incorporan los objetos y habilidades de Dooley de aparición `Always` o `GuidOnly` del mismo lote local, deduplicados por ID. No se incorporan registros internos `Never`. Cada ficha incluye título castellano verificado, título inglés, tipo, etiquetas, tamaño, rareza inicial, variantes con atributos heredados y resumen factual de efectos enlazados por clave. Los núcleos especiales se consultan como objetos especiales (o por la etiqueta Núcleo); no se inventa una probabilidad de aparición.

El importador solo lee la base y la localización, comprueba los hashes del lote vigente antes de incorporar datos y no altera los archivos del juego. Con la extensión, el banco contiene 1.012 IDs distintos; los 346 que pertenecen a Dooley sin contar el fondo común incluyen 203 objetos y 143 habilidades, incluidas las compartidas. Las descripciones nuevas son resúmenes de reglas mecánicas; un dato dinámico o sin unidad confirmada se identifica, no se sustituye por cero. No se guardan las guías privadas, nombres de rutas locales ni ilustraciones nuevas del cliente sin autorización para su publicación. Una ficha sin arte autorizado muestra un marcador propio explícito; conserva la proporción del tamaño igual que las demás fichas.

**Principio operativo:** Jorge puede seleccionar Dooley, elegir una rareza de aparición, consultar el efecto de cada tier y registrar una instancia en su mesa. El Núcleo Blindado aparece como mediano Plata especial; mejorar una instancia a Oro no hace que su carta pase a aparecer en el filtro Oro. Un objeto de otro héroe que haya conseguido puede registrarlo mediante el catálogo sin alterar su propiedad editorial. Las mesas guardadas conservan identificadores y variantes.

**Límites y seguridad:** importación editorial de solo lectura y sin red, sin credenciales ni datos de usuario. IDs y variantes se validan en Banco/Partida; la plantilla visual escapa los resúmenes. No se infieren compras o resultados de combate.

### Renovación de la caché (02/12/2026)

El Banco contiene 1.013 IDs. El lote actualiza enfriamientos, rarezas, efectos y encantamientos. Se contrastaron, entre otros, Microondas, Control Remoto, Linternas de Tráfico y Lanzacohetes con [Patch 20.3](https://store.steampowered.com/news/app/1617400/view/674012705238027262). La Ficha de Refrescamiento de Pip se incorpora como especial del fondo común, con el marcador de arte pendiente. Las rarezas retiradas de Microondas, Linternas de Tráfico y Control Remoto se distinguen en la ficha como históricas; los guardados conservan su variante exacta.

### Ampliación de Mak (03/12/2026)

El mismo lote contiene 342 cartas jugables de Mak, con 199 objetos y 143 habilidades de aparición normal o especial. De esas cartas, 155 ya estaban registradas por pertenecer a otros héroes o al fondo común. La colección de Mak aporta los 187 ID restantes. El Banco completo suma 1.200 ID. El importador toma las rarezas, los tamaños y los nombres castellanos del mismo lote y conserva la procedencia común.

Las 342 fichas de Mak muestran la ilustración o el icono del cliente instalado. Se incorporaron 204 imágenes que faltaban, 187 de su colección y 17 de cartas compartidas con Dooley. Cada WebP queda ligado al ID de la carta y conserva el paquete, la textura, las dimensiones y la huella de su archivo. El Tomo de Yyahan se enlaza por la referencia directa al material del cliente.

Jorge puede elegir Mak en Catálogo o Mi mesa, consultar Cicuta y Catalizador con sus variantes e importar en Builds una mesa de Mak con sus objetos, baúl y habilidades. Partida y la importación usan la lista de héroes del Banco y validan las mismas referencias y variantes que el resto de héroes.


### Ilustraciones del lote completo

Las 1.200 fichas del Banco tienen una ilustración o un icono del cliente. El control de publicación comprueba la huella y la identificación del recurso por ID en todo el lote. La importación TB1 conserva las referencias a las cartas. El catálogo, la vista previa y la mesa muestran la textura que les corresponde en el Banco.

Se recuperaron 171 recursos pendientes de Dooley y la textura de la Ficha de Refrescamiento de Pip. Sierra usa el material que declara su recurso de carta, compartido con MetalSaw. La prueba de navegador pega un código de cada héroe y comprueba su tablero, sus habilidades y el arte después de recargar.
