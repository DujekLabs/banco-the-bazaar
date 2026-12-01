# Ruta de build

Orientar compras, mejoras y colocación a medida que crece una partida, sin confundir una guía con el inventario que se posee.

## Estado

Una guía editorial conserva ID, héroe, versión del banco, etapas con capacidad de 1 a 10 (incluidos los pasos intermedios), ramas y variantes, objetivos, prioridades, rarezas recomendadas y alternativas. No es una build ganadora documentada. Los IDs enlazan al Banco de cartas. Ruta es dueña de la selección (ID de guía, rama y variante opcional) y de las ofertas temporales. La etapa es derivada de una entrada proyectada por sincronización: capacidad, elección e inventario de candidatos identificado por claves, variantes y zona. No recibe ni modifica el estado completo de Partida. Las intenciones de colocación que devuelve identifican instancias y posiciones y Partida las valida; la previsualización combinada es temporal. El formato de archivo anterior puede incluir `route` para conservar compatibilidad, nunca convierte a Partida en su dueño.

## Principio operativo

Jorge sigue Despegue y aterrizaje con cuatro huecos. Ve Disco, Simulador y Mira como objetivo, y alternativas si falta el Simulador. Al pasar a seis huecos ve una nueva distribución. Si obtiene Colchinilla y Anemómetro, la ruta sugiere la rama de escudo. Anota las cartas ofrecidas y sus rarezas, compara prioridades, previsualiza la mesa con una compra candidata y confirma únicamente cuando ya la ha comprado en el juego. No aparecen piezas que todavía no posee.

## Acciones

- Seguir, cambiar rama o variante, dejar de seguir. La elección no altera posesiones ni el objetivo estático. La variante solo se usa mientras corresponda a capacidad y rama.
- Leer etapa: mesa ideal ordenada, progreso de posesiones, compras prioritarias, alternativas, rarezas a mejorar, piezas futuras que conviene reservar y recomendación de rama según núcleos poseídos. La ruta editorial no predice el combate.
- Anotar ofertas con carta y rareza. Ordenar por objetivo pendiente, mejora razonable, alternativa útil, pieza futura o no recomendada. Si aún no se posee ninguna arma, una opción de daño compatible tiene prioridad sobre el soporte. No se tienen precios ni saldo.
- Aprovechar alternativas poseídas: reserva primero las coincidencias exactas de todos los objetivos; asigna después a los objetivos pendientes alternativas editoriales que quepan en su tramo, sin reutilizar ninguna instancia. Prefiere las alternativas según el orden de la guía y, entre copias de la misma carta, la mejor rareza. Se calcula de nuevo al cambiar etapa o posesiones. Una alternativa no cuenta como objetivo conseguido; se muestra como cobertura temporal junto a su zona. Las prioridades de compra descubiertas preceden a las ya cubiertas temporalmente. La tienda permite anotar tanto objetivos como alternativas compatibles y reservas futuras. Una oferta solo es registrada cuando se confirma haber comprado.
- Previsualizar compra u organizar inventario. Se emplean únicamente piezas poseídas más la oferta elegida; se colocan primero los objetivos existentes en orden de referencia y luego se conservan los objetos que quepan. Lo que no cabe va al baúl, nunca se vende. Una alternativa que ya se posee o que se acaba de adquirir puede cubrir temporalmente un objetivo ausente si cabe; no ocupa el tramo de un objetivo exacto ni se utiliza dos veces. Una oferta de futuro se conserva en baúl.
- Gestionar el inventario real durante la ruta: se muestra la mesa y el baúl completo, incluidas cartas ajenas a la guía. Seleccionar una instancia ofrece el mismo editor de Partida (mover entre zonas, desplazar, subir rareza o editar su ficha). «Ya lo tengo» y el buscador «Registrar objeto» abren la ficha en rareza base para registrar una copia real en mesa o baúl, sin anotar una oferta ni aplicar nada al abrir. Se permite registrar copias distintas. La consulta de la guía sin seguirla sigue siendo informativa.
- Avanzar un día, un nivel o un hueco con controles independientes; no se infiere la progresión del jugador ni se reorganiza el inventario. El límite proviene de Partida.
- Consultar las habilidades recomendadas al subir nivel. En una ruta activa, abrir la ficha para registrar una habilidad obtenida, escogiendo la rareza real; si ya se posee, abrir su instancia para editarla. Abrir o cancelar la ficha no cambia el inventario. La confirmación usa las acciones existentes de Partida.
- Comparar la mesa real con la propuesta antes de confirmar: ver huecos ocupados, entradas, salidas al baúl y movimientos por instancia. Se comparan también los objetivos exactos y alternativas colocados respecto al mismo objetivo de etapa, no el rendimiento del combate. Si una compra cambia la rama automática, se indica qué etapa se usaría. Si hay una compra anotada, se puede cambiar entre previsualizar mesa propuesta y solo guardar en el baúl sin reorganizar; el botón final describe y confirma únicamente la opción visible. Si una reorganización no altera la disposición, se informa de ello y no se ofrece aplicar un cambio vacío.
- Confirmar compra registrada o reorganización si la partida no ha cambiado. Registrar directamente en baúl también es posible. Las habilidades y el inventario no implicado quedan intactos.

## Pruebas de comportamiento

Cada distribución tiene exactamente su capacidad, sin solapamientos y con rarezas admitidas. Una partida de cinco o siete huecos también recibe objetivo. Sin piezas grandes, la rama automática sugiere Ala Delta en el tramo final; con Ala de Daga o Colchinilla + Anemómetro recomienda la rama correspondiente. La rama fijada no cambia sin decisión de Jorge. Un Simulador en el baúl cuenta como adquirido pero no como colocado. La previsualización nunca crea otras piezas hipotéticas ni pierde instancias existentes; comprar una copia no mejora automáticamente la anterior. Un Ornitóptero en el baúl puede cubrir el Simulador ausente al confirmar una reorganización; el Simulador sigue pendiente. Una pieza ya asignada como objetivo exacto no se toma asimismo como sustituto, y una alternativa demasiado grande no se ofrece para ese objetivo.

## Alcance y límites

Piloto Stelle, Despegue y aterrizaje, basado en la guía facilitada y el banco del 30/11/2026. Las composiciones son recomendaciones editoriales, no resultados de simulación. Las afirmaciones sobre Multilanzamiento del Radar de Cúpula, mejora de Pulidora Orbital/Caja de Herramientas y significado de las dos cifras de Pegamento quedan pendientes de comprobar. La variante Radar es informativa, no entra en las recomendaciones automáticas. No se consulta ni se compra en la tienda del juego. No se deduce día/nivel por capacidad, ni se vende, actualiza o cambia de héroe automáticamente.

## Sincronizaciones

- [Seguir ruta](../sincronizaciones/seguir-ruta.md)
- [Previsualizar la compra](../sincronizaciones/previsualizar-compra.md)

**Compatibilidad editorial (E-03).** La guía indica su lote editorial. Se comprueba que sus IDs existan, tipos y rarezas iniciales sean compatibles, y cada distribución ocupe los huecos publicados. Si cambia el lote pero se conserva esa compatibilidad, la guía sigue disponible con aviso: sus recomendaciones cualitativas pueden requerir revisión. Si falta un ID o no cabe una distribución, se indica que esa guía necesita revisión; Catálogo, Partida y las demás funciones no dependen de renderizarla. Los valores exactos de enfriamiento, daño o Multilanzamiento se consultan en el banco; no se duplican en los consejos.

## Evolución acordada de las guías

Se mantiene el piloto con sus elecciones persistidas. Las nuevas guías usarán el mismo concepto y las referencias estables de Banco. El primer hito es Dooley, incluyendo todos sus núcleos. Cada ruta podrá presentar estados de construcción independientes de la evidencia: descubrimiento, compatible, en desarrollo y completa; propuesta editorial, contraste con fichas, propia probada o pendiente. Una mesa de ejemplo es recomendación, no resultado de combate. Las prioridades y alternativas se recalculan a partir de las piezas y huecos actuales; la lectura de relaciones reales pertenece a Lectura de mesa y se proyecta mediante la composición, sin copiar efectos. El jugador acepta o descarta una sugerencia.
