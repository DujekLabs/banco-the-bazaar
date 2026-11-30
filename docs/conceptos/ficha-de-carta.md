# Ficha de carta

Leer qué hace una carta con una rareza y un encantamiento concretos.

## Estado

El detalle mantiene el ID y la variante en consulta y, cuando se edita una pieza, la referencia a su instancia y zona. Los textos, el arte y los segundos proceden del banco. Una vista rápida usa los mismos datos. El panel, el marco y el reloj se eligen según la rareza.

## Acciones

Consultar (carta, contexto) → panel de efectos. Elegir rareza o encantamiento (variante) → efectos y enfriamiento correspondientes. Comparar rarezas (carta, encantamiento) → líneas por variante. Confirmar en la partida → petición de incorporación o edición.

## Prueba de comportamiento

Al pasar el puntero sobre Arrocera filtrada por Plata se ve el reloj de 4,0 s y el efecto de 2 segundos. En el móvil, un toque abre el detalle. Cambiar a Oro cambia el marco y el efecto en pantalla.

## Alcance

La referencia de la partida o del objetivo aporta su propia variante. En el catálogo se usa la rareza filtrada cuando existe o, en su defecto, la inicial. La vista rápida también se abre con foco de teclado y se descarta con Escape.

## Casos y límites actuales

Los cambios del diálogo son provisionales hasta pulsar el botón de añadir o guardar. Una carta con efectos exclusivamente pasivos puede carecer de reloj. El diseño usa los recursos distribuidos en la interfaz web.

## Sincronizaciones

- [Mostrar variante](../sincronizaciones/mostrar-variante.md)
- [Aplicar pieza](../sincronizaciones/aplicar-pieza.md)
