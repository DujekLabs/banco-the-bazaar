# Ficha de carta

Leer qué hace una carta con una rareza y un encantamiento concretos.

## Estado

El detalle mantiene el ID y la variante en consulta y, cuando se edita una pieza, la referencia a su instancia y zona. Los textos, el arte y los segundos proceden del banco. Una vista rápida usa los mismos datos. El panel, el marco y el reloj se eligen según la rareza.

## Acciones

Consultar (carta, contexto) → panel de efectos. Elegir rareza o encantamiento (variante) → efectos y enfriamiento correspondientes. Comparar rarezas (carta, encantamiento) → líneas por variante. Confirmar en la partida → petición de incorporación o edición.

## Prueba de comportamiento

Al consultar Arrocera, cambiar a Plata dentro de la ficha muestra el reloj de 4,0 s y el efecto de 2 segundos. En el móvil, un toque abre el detalle. Cambiar a Oro cambia el marco y el efecto en pantalla.

## Alcance

La referencia de la partida o del objetivo aporta su propia variante. En el catálogo se muestra la rareza inicial. Las demás rarezas se consultan expresamente dentro de la ficha; los filtros nunca sustituyen la variante propia de una pieza. La vista rápida también se abre con foco de teclado y se descarta con Escape.

Al abrir una pieza de la partida, también desde Conexiones, la ficha indica si ya está en la mesa, en el baúl o entre las habilidades. Guardar cambios edita esa instancia y devuelve el foco a su control. En Conexiones se conserva la selección de la pieza editada. Al abrir una pieza de una build de referencia o guardada, la ficha parte de su variante y permite añadir una copia a la partida actual con los controles habituales.

## Proporciones del arte

Las piezas de mesa ocupan uno, dos o tres huecos de igual ancho y comparten altura de marco equivalente a dos huecos: 1:2, 1:1 y 3:2 respectivamente. El tamaño se toma del campo Size de la base activa del juego, no de las dimensiones de la textura. La escala principal usa una sola unidad de hueco calculada a partir de la anchura visible de la pantalla: a 2.048 píxeles CSS, un hueco ocupa aproximadamente 164 px, como en la captura de referencia. Catálogo, mesa, Rutas, baúl, ficha y grafo reutilizan esta unidad; el catálogo ocupa uno, dos o tres anchos reales en vez de cajas uniformes. Los controles compactos de listas emplean una escala reducida común, nunca miniaturas cuadradas deformadas. En pantallas estrechas la mesa y el grafo permiten desplazamiento horizontal sin comprimir piezas. Las habilidades tienen relación 1:1. El banco conserva las texturas originales (510 objetos almacenados en 1024 × 1024, aunque ocupen uno, dos o tres huecos). En los objetos, toda la textura se proyecta en la abertura del marco de su tamaño: las dimensiones de almacenamiento no son las de presentación. No se centra un cuadrado ni se recorta la composición; el borde opaco cubre únicamente el pequeño margen de solape. Las habilidades conservan su icono circular con ajuste proporcional. Se mide la abertura en los atlas existentes, independientemente de la rareza, y todas las vistas comparten una sola regla de proyección. En las mesas, los nombres y estados se colocan fuera del área de imagen. El catálogo, la ficha y el grafo reutilizan el mismo renderizado de marco.

## Casos y límites actuales

Los cambios del diálogo son provisionales hasta pulsar el botón de añadir o guardar. Una carta con efectos exclusivamente pasivos puede carecer de reloj. El diseño usa los recursos distribuidos en la interfaz web.

## Sincronizaciones

- [Mostrar variante](../sincronizaciones/mostrar-variante.md)
- [Aplicar pieza](../sincronizaciones/aplicar-pieza.md)

**Resolución y cierre (E-03).** Una petición normalizada identifica carta, variante expresa, requisito objetivo o instancia de mesa/build. La sincronización `resolverVariante` es de solo lectura y alimenta tanto la vista rápida como la apertura del diálogo. La ficha nace con la variante final, sin una segunda acción para cambiar la rareza inicial. El cierre nativo (Escape), botón, navegación o confirmación reinicia la selección temporal; al registrar o editar con éxito, el cierre usa el mismo flujo de la partida. Una confirmación rechazada conserva la ficha abierta.
