# Lectura de mesa

Explicar qué piezas interactúan dada su colocación.

## Estado

La mesa aporta las posiciones y temperaturas anotadas. Las cartas aportan sus tamaños y efectos. Las reglas calculan vecinos por contacto entre bordes, estados efectivos por pieza y explicaciones de sinergias conocidas. La ayuda se vuelve a calcular al mostrar una mesa.

## Acciones

Interpretar (disposición, héroe, temperaturas) → vecinos, estados efectivos y explicaciones. En Jules, un objeto recoge el frío o calor de los huecos que cubre. Un Refrigerador enfriado propaga el frío a sus vecinos. La propagación se repite mientras haya cambios.

## Prueba de comportamiento

En la build ganadora de Jules, el Refrigerador ocupa los huecos 4 y 5. El frío anotado en el 5 enfría el Refrigerador y llega a Añada Excelente y Sorbete. Mover las piezas cambia a quién alcanza esa regla.

## Alcance

La interpretación es una proyección según CAT-S12. El signo de interrogación se mantiene como anotación sin confirmar. Enfriado y Congelado son mecánicas distintas. La lectura cubre interacciones concretas y explica relaciones en una disposición.

## Casos y límites actuales

Las explicaciones específicas incluyen Simulador de Caída Libre, Escudo Magnético, Motor de Globo, Refrigerador y Sartén. La implementación usa nombres ingleses en varias reglas. Los identificadores estables ya están disponibles en el banco.

## Sincronizaciones

- [Leer disposicion](../sincronizaciones/leer-disposicion.md)
