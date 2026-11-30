# Consulta del catálogo

Encontrar cartas por héroe, texto, tipo o mecánica.

## Estado

La consulta conserva texto, héroe, inclusión de comunes, tipo, tamaño, rareza disponible, etiqueta, efecto, disponibilidad, orden y página. Al recargar, se recuperan los valores iniciales. Resultados e índices son derivados de los IDs del banco.

## Acciones

Filtrar (criterios) → lista, desglose y primera página. Ordenar (criterio) → lista ordenada. Paginar (página) → hasta 24 cartas. Limpiar → valores de inicio. En el selector para añadir una pieza, limpiar conserva el tipo de la zona y el héroe de la partida.

## Prueba de comportamiento

En el banco del 30 de noviembre, al seleccionar Stelle y Objetos con disponibilidad normal aparecen 262 cartas. El desglose indica 126 de Stelle y 136 comunes. Desactivar «Incluir comunes» deja 126. Amuleto Cósmico aparece en la primera página de destacadas con las comunes activadas.

## Alcance

La búsqueda tolera tildes, nombres ES/EN, etiquetas y palabras del efecto. «Rareza disponible» incluye cualquier carta con esa variante. «Comunes» se refiere al fondo compartido, independiente de las rarezas Bronce, Plata, Oro, Diamante y Legendaria.

## Casos y límites actuales

Las categorías de efecto se infieren del texto del banco. Búsqueda y color de las palabras emplean listas distintas. «Destacadas» usa una selección editorial establecida en el código. El usuario conserva sus builds en el archivo.

## Sincronizaciones

- [Preparar consulta](../sincronizaciones/preparar-consulta.md)
- [Abrir selector](../sincronizaciones/abrir-selector.md)
- [Mostrar variante](../sincronizaciones/mostrar-variante.md)
