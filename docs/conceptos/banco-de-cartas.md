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
