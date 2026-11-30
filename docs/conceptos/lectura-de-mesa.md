# Lectura de mesa

Explicar qué piezas interactúan dada su colocación.

## Estado

La mesa aporta las posiciones y temperaturas anotadas. Las cartas aportan sus tamaños y efectos. Las reglas calculan vecinos por contacto entre bordes, estados efectivos por pieza y explicaciones de sinergias conocidas. La ayuda se vuelve a calcular al mostrar una mesa.

## Acciones

Interpretar (disposición, héroe, temperaturas) → vecinos, estados efectivos y relaciones dirigidas entre instancias. En Jules, un objeto recoge el frío o calor de los huecos que cubre. Los efectos que declaran temperatura en ítems adyacentes se aplican; si el efecto exige Enfriado, la fuente debe estar enfriada. La propagación se repite mientras haya cambios.

Ordenar (objetos de mesa, rarezas) → grupos por tiempo base de activación, y piezas sin tiempo base por separado. Solo se incluye el tiempo cuando hay efecto activo y un enfriamiento numérico en el banco. Los empates se conservan como grupo, no como una predicción de prioridad.

## Prueba de comportamiento

En la build ganadora de Jules, el Refrigerador ocupa los huecos 4 y 5. El frío anotado en el 5 enfría el Refrigerador y llega a Añada Excelente y Sorbete. Mover las piezas cambia a quién alcanza esa regla.

En Vuelo y quemadura, Simulador de Caída Libre afecta a Motor de Globo y Dron de Propulsión a Llama, que son sus vecinos. El Dron puede ganar Quemadura al despegar, pero no se afirma que vaya a hacerlo en un instante concreto. El simulador de diamante tiene tiempo base de 2 s; las piezas sin enfriamiento permanecen fuera del orden.

## Alcance

La interpretación es una proyección según CAT-S12. El signo de interrogación se mantiene como anotación sin confirmar. Enfriado y Congelado son mecánicas distintas. El mapa presenta iconos, sentido de influencia y el texto de efecto que justifica la relación. Las piezas se pueden localizar en la mesa o consultar desde una build de referencia. Las reglas se basan en formulaciones reconocidas del banco: vuelo, carga y prisa adyacentes; multilanzamiento por tipos de vecinos; temperaturas adyacentes; reacción al uso de un vecino o de objetos de un tipo/temperatura; y reacciones al inicio o fin del vuelo. Para reacciones dependientes de eventos se habla de posibles fuentes, no de activaciones garantizadas.

## Casos y límites actuales

Solo se describen relaciones cuyo texto y disposición permiten identificar. Otras sinergias y condiciones pueden existir; el mapa no pretende cubrir todas las cartas ni los encantamientos. El orden base no simula prisa, carga, ralentización, habilidades, activaciones por eventos, cambios durante el combate ni al rival. No predice daño, victorias ni el orden real. Las piezas sin tiempo base se distinguen de las habilidades.

## Sincronizaciones

- [Leer disposicion](../sincronizaciones/leer-disposicion.md)
