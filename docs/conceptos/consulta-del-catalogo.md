# Consulta del catálogo

Encontrar cartas por héroe, texto, tipo o mecánica.

## Estado

La consulta conserva texto, héroe, inclusión de comunes, tipo, tamaño, rareza de aparición, etiqueta, efecto, disponibilidad, orden y página. Al recargar, muestra las cartas (objetos) por defecto. Resultados, recuentos e índices son derivados de los IDs del banco.

## Acciones

Filtrar (criterios) → lista, desglose y primera página. Elegir tipo (Cartas, Habilidades, Cartas y habilidades) → grupo o ambos grupos separados, con recuentos según los filtros. Ordenar (criterio) → orden dentro de cada grupo. Paginar (página, grupo) → hasta 24 piezas de un tipo o 12 por grupo cuando se ven ambos. Limpiar → valores de inicio. En el selector para añadir una pieza, limpiar conserva el tipo de la zona y el héroe de la partida.

Consulta rápida por nombre (texto, tipo, máximo) → coincidencias ES/EN sin tildes, ordenadas por comienzo del nombre y después alfabéticamente, sin modificar los filtros del catálogo principal. Rutas la reutiliza para buscar ofertas y objetos reales.

## Prueba de comportamiento

En el banco del 30 de noviembre, al seleccionar Stelle y Cartas con disponibilidad normal aparecen 262 cartas. El desglose indica 126 de Stelle y 136 comunes. Desactivar «Incluir comunes» deja 126. Al elegir Habilidades con las comunes incluidas, aparecen 243. «Cartas y habilidades» muestra ambos grupos con su propia paginación. El Motor de Globo y el Dron de Propulsión a Llama figuran destacados por su presencia en las dos builds ganadoras de Stelle.

## Alcance

La búsqueda tolera tildes, nombres ES/EN, etiquetas y palabras del efecto. «Rareza de aparición» selecciona exclusivamente la rareza inicial del Banco. Una carta que empieza en Bronce no aparece en Plata ni Oro aunque admita esas mejoras. El filtro afecta por igual a objetos y habilidades, y no modifica las variantes de ninguna ficha. La selección de Dooley ofrece acceso directo a las once cartas Núcleo, normales y especiales; se distingue la disponibilidad normal de la especial. «Comunes» se refiere al fondo compartido, independiente de las rarezas Bronce, Plata, Oro, Diamante y Legendaria. Los tamaños se aplican a los objetos de mesa. Al elegir solo habilidades se limpia ese filtro y se oculta el control; el orden por tamaño se vuelve al orden destacado.

## Casos y límites actuales

Las categorías de efecto se infieren del texto del banco. Búsqueda y color de las palabras emplean listas distintas. «Destacadas» deriva un recuento de las builds ganadoras documentadas, con una presencia como máximo por build y carta. Si se selecciona un héroe, cuenta sus builds. Desempata por nombre en castellano y prioriza coincidencias de nombre cuando hay búsqueda. Indica el número de builds junto a las piezas coincidentes. Las piezas sin presencia documentada se muestran por nombre; los guardados del jugador permanecen en su archivo y las habilidades históricas que faltan por identificar no se contabilizan.

Al abrir el selector desde un hueco de la mesa, la disponibilidad de espacio se calcula para esa posición concreta. Si se abre desde el botón «Objeto», se calcula para cualquier tramo libre. La opción temporal «Solo objetos que caben» afecta a los objetos, no a las habilidades ni al catálogo fuera del selector.

## Sincronizaciones

- [Preparar consulta](../sincronizaciones/preparar-consulta.md)
- [Abrir selector](../sincronizaciones/abrir-selector.md)
- [Mostrar variante](../sincronizaciones/mostrar-variante.md)

**Reinicio y observación (E-03).** `actualizar` aplica los cambios y, cuando se solicita, reinicia todos los filtros en esa misma acción. Abrir selector o limpiar mientras se elige usa el héroe y zona proyectados de Partida. En esta fase de migración se observan campos desconocidos, tipos de filtro que no corresponden al valor inicial y páginas no enteras/positivas; se conserva el comportamiento anterior sin añadir validaciones bloqueantes. La traza guarda nombres de campos/códigos, nunca los valores.
