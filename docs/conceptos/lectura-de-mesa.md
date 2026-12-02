# Lectura de mesa

Explicar qué piezas interactúan dada su colocación.

## Estado

La mesa aporta las posiciones y temperaturas anotadas. Las cartas aportan sus tamaños y efectos. Las reglas calculan vecinos por contacto entre bordes, estados efectivos por pieza y explicaciones de sinergias conocidas. La ayuda se vuelve a calcular al mostrar una mesa.

## Acciones

Interpretar (disposición, héroe, temperaturas) → vecinos, estados efectivos y relaciones dirigidas entre instancias. En Jules, un objeto recoge el frío o calor de los huecos que cubre. Los efectos que declaran temperatura en ítems adyacentes se aplican; si el efecto exige Enfriado, la fuente debe estar enfriada. La propagación se repite mientras haya cambios.

Ordenar (objetos de mesa, rarezas) → grupos por tiempo base de activación, y piezas sin tiempo base por separado. Solo se incluye el tiempo cuando hay efecto activo y un enfriamiento numérico en el banco. Los empates se conservan como grupo, no como una predicción de prioridad.

Consultar grafo (disposición) → un nodo por instancia de mesa y habilidad, incluidas las que no tienen conexiones reconocidas, y una arista por cada par origen/destino de cada relación dirigida. Las relaciones con varios destinos conservan su texto y agrupación. La vista permite seleccionar una instancia y consultar qué recibe, a qué afecta y sus efectos propios. Cada conexión indica la pieza, su posición cuando corresponde, el efecto y si es condicional. La ficha se abre con su variante real. El detalle de todas las relaciones sigue disponible en un desplegable. La consulta se recalcula al mover, mejorar, adquirir o retirar una pieza.

## Prueba de comportamiento

En la build ganadora de Jules, el Refrigerador ocupa los huecos 4 y 5. El frío anotado en el 5 enfría el Refrigerador y llega a Añada Excelente y Sorbete. Mover las piezas cambia a quién alcanza esa regla.

En Vuelo y quemadura, Simulador de Caída Libre afecta a Motor de Globo y Dron de Propulsión a Llama, que son sus vecinos. El Dron puede ganar Quemadura al despegar, pero no se afirma que vaya a hacerlo en un instante concreto. El simulador de diamante tiene tiempo base de 2 s; las piezas sin enfriamiento permanecen fuera del orden.

## Alcance

La interpretación es una proyección según CAT-S12. El signo de interrogación se mantiene como anotación sin confirmar. Enfriado y Congelado son mecánicas distintas. El mapa presenta iconos, sentido de influencia y el texto de efecto que justifica la relación. Las piezas se pueden localizar en la mesa o consultar desde una build de referencia. Las reglas se basan en formulaciones reconocidas del banco (incluidos los ciclos de despegue y aterrizaje propios, reacciones a ambos eventos, vuelo de otros ítems, armas que reaccionan al vuelo, prisa al cambiar vuelo, cargas al quemar o usar un objeto volador, duplicación de quemadura y efectos globales explícitos): vuelo, carga y prisa adyacentes; multilanzamiento por tipos de vecinos; temperaturas adyacentes; reacción al uso de un vecino o de objetos de un tipo/temperatura; y reacciones al inicio o fin del vuelo. Para reacciones dependientes de eventos se habla de posibles fuentes, no de activaciones garantizadas.

## Casos y límites actuales

Solo se describen relaciones cuyo texto y disposición permiten identificar. El grafo es completo respecto a las instancias presentes y las relaciones reconocidas por las reglas, no una simulación de todas las mecánicas. Otras sinergias y condiciones pueden existir; no se inventan aristas. Las fichas conservan todos los efectos originales, incluso los no interpretados. Si un encantamiento añade un texto reconocido (por ejemplo, quemadura o «Envenena igual a la Quemadura de este ítem»), se considera una fuente posible o una relación propia; no se inventa un tipo activo/pasivo ni un tiempo si el banco no lo declara. El orden base no simula prisa, carga, ralentización, habilidades, activaciones por eventos, cambios durante el combate ni al rival. No predice daño, victorias ni el orden real. Las piezas sin tiempo base se distinguen de las habilidades.

## Sincronizaciones

- [Leer disposicion](../sincronizaciones/leer-disposicion.md)
