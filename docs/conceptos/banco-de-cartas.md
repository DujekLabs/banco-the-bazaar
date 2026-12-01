# Banco de cartas

Consultar los datos de juego en castellano para una versión identificable.

## Estado

El ID del juego identifica tanto objetos como habilidades. Una carta puede pertenecer a varios héroes o al fondo común. El banco conserva nombre ES/EN, tamaño, etiquetas, rareza inicial, variantes disponibles, textos originales, efectos resueltos, encantamientos e ilustración. La procedencia del arte identifica el paquete, la textura y el WebP obtenido. Los hashes del lote de datos y de traducción identifican la versión de la proyección web.

## Acciones

Preparar banco web (JSON, imágenes) → versión y cartas de consulta. La preparación falla si falta una ilustración referenciada. Generar portátil (banco, destino) → HTML con datos, código e imágenes integrados. El README describe la actualización disponible en el repositorio.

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

La base actualizada del juego se consulta en la caché local `prod/cache/GameData.db`, no en la base inicial incluida en Steam. Su SHA-256 coincide con `sha256_datos` del lote; la traducción `prod/cache/translations/es-ES.bytes` coincide con `sha256_traduccion`. Se comprobó que los 824 IDs existen, que los huecos de los 515 objetos coinciden con Size y que las 824 imágenes conservan su huella de extracción. El cliente contiene 3.445 registros de cartas/eventos y 9.263 entradas de traducción española. El catálogo actual es una selección de objetos/habilidades de Stelle, Jules y comunes, no la totalidad de héroes, eventos ni textos. Los archivos originales de marco se identifican en cardframes_assets_all.bundle; el marco grande tiene márgenes transparentes en su rectángulo de textura de 1024×512, con una parte visible de aproximadamente 726×498. Los objetos no adquieren tamaño de mesa a partir de su textura cuadrada.

**Contrato de variante (E-03).** Banco suministra el validador puro del lote inmutable: ID, rareza existente y encantamiento vacío o disponible para esa rareza. La composición da esa regla a Partida, Build objetivo, Ruta y Ficha; no comparten estado mutable ni se llaman unos a otros. La consulta de variante emplea la rareza filtrada disponible cuando no hay una variante concreta; si se solicita una instancia, requisito o rareza concreta, se valida la variante exacta sin sustituirla automáticamente.
