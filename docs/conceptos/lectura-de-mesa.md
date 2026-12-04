# Lectura de mesa

Explicar qué piezas interactúan dada su colocación.

## Estado

La mesa aporta las posiciones y temperaturas anotadas. Las cartas aportan sus tamaños y efectos. Las reglas calculan vecinos por contacto entre bordes, estados efectivos por pieza y explicaciones de sinergias conocidas. La ayuda se vuelve a calcular al mostrar una mesa.

## Acciones

Interpretar (disposición, héroe, temperaturas) → vecinos, estados efectivos y relaciones dirigidas entre instancias. En Jules, un objeto recoge el frío o calor de los huecos que cubre. Los efectos que declaran temperatura en ítems adyacentes se aplican; si el efecto exige Enfriado, la fuente debe estar enfriada. La propagación se repite mientras haya cambios.

Ordenar (objetos de mesa, rarezas) → grupos por tiempo base de activación, y piezas sin tiempo base por separado. Solo se incluye el tiempo cuando hay efecto activo y un enfriamiento numérico en el banco. Los empates se conservan como grupo, no como una predicción de prioridad.

Consultar grafo (disposición) → un nodo por instancia de mesa y habilidad, incluidas las que no tienen conexiones reconocidas, y una arista por cada par origen/destino de cada relación dirigida. Las relaciones con varios destinos conservan su texto y agrupación. La vista permite seleccionar una instancia y consultar qué recibe, a qué afecta y sus efectos propios. Cada conexión indica la pieza, su posición cuando corresponde, el efecto y si es condicional. La ficha se abre con su variante real. El detalle muestra las relaciones reconocidas y su efecto. La consulta se recalcula al mover, mejorar, adquirir o retirar una pieza.

## Prueba de comportamiento

En la build ganadora de Jules, el Refrigerador ocupa los huecos 4 y 5. El frío anotado en el 5 enfría el Refrigerador y llega a Añada Excelente y Sorbete. Mover las piezas cambia a quién alcanza esa regla.

En Vuelo y quemadura, Simulador de Caída Libre afecta a Motor de Globo y Dron de Propulsión a Llama, que son sus vecinos. El Dron puede ganar Quemadura al despegar, pero no se afirma que vaya a hacerlo en un instante concreto. El simulador de diamante tiene tiempo base de 2 s; las piezas sin enfriamiento permanecen fuera del orden.

## Alcance

La interpretación es una proyección según CAT-S12. El signo de interrogación se mantiene como anotación sin confirmar. Enfriado y Congelado son mecánicas distintas. El mapa presenta iconos, sentido de influencia y el texto de efecto que justifica la relación. Las piezas se pueden localizar en la mesa o consultar desde una build de referencia. Las reglas se basan en formulaciones reconocidas del banco (incluidos los ciclos de despegue y aterrizaje propios, reacciones a ambos eventos, vuelo de otros ítems, armas que reaccionan al vuelo, prisa al cambiar vuelo, cargas al quemar o usar un objeto volador, duplicación de quemadura y efectos globales explícitos): vuelo, carga y prisa adyacentes; multilanzamiento por tipos de vecinos; temperaturas adyacentes; reacción al uso de un vecino o de objetos de un tipo/temperatura; y reacciones al inicio o fin del vuelo. Para reacciones dependientes de eventos se habla de posibles fuentes, no de activaciones garantizadas.

## Casos y límites actuales

Solo se describen relaciones cuyo texto y disposición permiten identificar. El grafo es completo respecto a las instancias presentes y las relaciones reconocidas por las reglas, no una simulación de todas las mecánicas. Otras sinergias y condiciones pueden existir; no se inventan aristas. Las fichas conservan todos los efectos originales, incluso los no interpretados. Si un encantamiento añade un texto reconocido (por ejemplo, quemadura o «Envenena igual a la Quemadura de este ítem»), se considera una fuente posible o una relación propia; no se inventa un tipo activo/pasivo ni un tiempo si el banco no lo declara. El orden base no simula prisa, carga, ralentización, habilidades, activaciones por eventos, cambios durante el combate ni al rival. El orden base tampoco predice victorias ni el orden real. Las piezas sin tiempo base se distinguen de las habilidades.

## Sincronizaciones

- [Leer disposicion](../sincronizaciones/leer-disposicion.md)

## Estimar y comparar

Estimar (disposición, duración) → daño directo bruto, cargas aplicadas de Veneno y Quemadura y contribución por objeto. La duración inicial es de 15 segundos. Se cuenta el tiempo base de cada variante, las activaciones dentro de la ventana, la munición inicial reconocida y el multilanzamiento de cada ciclo, incluido el bono directo de Reluciente. Las condiciones de adyacencia y mejoras estáticas reconocidas se aplican antes del cálculo. La estimación distingue entre cargas aplicadas y daño efectivo: el rival, los críticos, los encantamientos y efectos por eventos pendientes de modelar, los cambios de enfriamiento, la pérdida de Salud Máxima y la evolución del Veneno y la Quemadura quedan fuera de esta estimación.

Una relación posicional solo está vigente si se cumple su condición en la disposición. Las reacciones a usar una carta se muestran como condicionales. La estimación identifica su alcance en un aviso general. Las fichas conservan los efectos completos.

En Mi mesa se puede probar un movimiento preparando la misma operación que se usaría para guardarlo. La comparación solo dura hasta confirmar, cancelar o cambiar de selección. Indica los huecos resultantes, las relaciones ganadas y perdidas y la variación de las cifras para el mismo intervalo. La conexión de cada pieza indica la dirección, los huecos y el efecto que la origina.

## Prueba de Mak

Aludel recibe +1 Multilanzamiento por una Poción adyacente y pierde esa bonificación al separarse. Bastón Espada aplica su Veneno condicional si toca a Esmeralda. Esmeralda aumenta el Veneno de los objetos que ya pueden aplicarlo, Llama Final potencia el objeto de Quemadura situado más a la derecha y una Poción mejora la Quemadura y Regeneración de Globo de Exhibición. La estimación suma la Quemadura provocada por usos en ciclos anteriores al del Globo. Los empates se mantienen como simultáneos. La nota oficial del [Hotfix 13.1](https://store.steampowered.com/news/posts/?enddate=1775169465&feed=steam_community_announcements) identifica los dos atributos que omite el texto del cliente. La comparación de posiciones usa esas reglas aunque las piezas tengan rarezas distintas.

## Indicadores en el tablero

La carta muestra los valores iniciales de cada lanzamiento en esa disposición. Los efectos que se acumulan durante el combate se calculan aparte en la estimación cuando su regla está modelada. Daño, curación, escudo, quemadura, veneno, regeneración, munición inicial, multilanzamiento y los efectos reconocidos de prisa, carga y reducción de salud máxima utilizan los valores calculables del Banco, los encantamientos interpretados y las bonificaciones de la mesa. Este cálculo por uso alimenta también la simulación. Para prisa y carga se muestra la duración de la acción reconocida cuando hay un destino posible. El indicador de reacción está marcado como condicional.

La vista previa de un movimiento mantiene los objetos en su sitio y muestra los valores del destino propuesto sobre las cartas que cambiarían. Cada cifra modificada indica la diferencia respecto a la actual. Cancelar restaura la lectura actual y aplicar muestra los valores de la nueva disposición. Las variaciones durante el combate se explican en las conexiones y la simulación.

## Probabilidad de crítico y conexiones visibles

El Banco proyecta del cliente las acciones elegibles al activarse un objeto y los aumentos iniciales de Crítico cuyos destinos y condiciones se pueden resolver con la mesa. Conserva el valor base de la variante en sus atributos. Lectura aplica las auras al tablero y usa los mismos resultados para las flechas de relación y para el porcentaje de la carta. Una carta elegible con una reacción adicional mantiene separadas ambas acciones. Ojo Agudo Bronce añade cuatro puntos porcentuales al Dron de Propulsión a Llama. Motor de Globo sigue siendo un objeto para las relaciones de vuelo y no recibe esos puntos por la quemadura que aplica al despegue.

Los destinos calculables incluyen toda la mesa, el propio objeto, los vecinos inmediatos y los extremos tras aplicar los filtros de la regla. También se puede contar un subconjunto de objetos del tablero cuando la regla solo depende de la disposición. Las piezas que cuentan tienen su propia conexión. El indicador conserva los valores del atributo de crítico superiores a 100 %. Las reglas que exigen estados que cambian durante el combate quedan en su ficha y la estimación de daño conserva su alcance actual.

En Mi mesa, la selección muestra las conexiones reconocidas con los objetos sobre los huecos correspondientes. La vista previa calcula las conexiones de la disposición propuesta y mantiene las flechas ancladas a las cartas visibles. Una pieza que se añade desde el baúl se representa por su hueco propuesto. Las cartas se mantienen en su sitio hasta aplicar el movimiento. El mapa textual conserva las condiciones y permite abrir las fichas.
