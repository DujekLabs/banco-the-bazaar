# Partida

Mantener la mesa que se está jugando y las piezas disponibles.

## Estado

La partida activa conserva su versión declarada, héroe, nombre, día, nivel y capacidad. Cada pieza dispone de una clave de instancia independiente del ID del banco, rareza, encantamiento y zona. En mesa lleva posición inicial. El baúl tiene orden. Las habilidades ocupan su propia zona. Las temperaturas anotadas pertenecen al hueco.

Contrato de separación: Partida no guarda ni valida la selección de Ruta ni los requisitos del Build objetivo. Recibe de la composición un conjunto inmutable de datos necesarios para validar cartas (ID, tipo, tamaño y variantes). Consulta → proyección independiente. Preparar una acción nombrada (colocar, mover, editar, quitar, cambiar dato, comprar o reorganizar) → `{ok, partida}` o `{ok:false, codigo, mensaje}` sin escribir. Aplicar una partida validada → estado propio, después de que la sincronización haya confirmado su persistencia. Una propuesta de Ruta contiene intenciones de colocación por clave y posición, no una mesa real que Ruta pueda aplicar.

## Acciones

Colocar o mover (pieza, zona, posición) → distribución válida o rechazo por falta de espacio. Editar (instancia, variante) → misma instancia. Subir rareza (instancia) → siguiente rareza disponible, conservando encantamiento y posición. Quitar (instancia) → zona actualizada. Ajustar capacidad (huecos) → tablero válido o rechazo. Nueva partida → mesa inicial vacía del héroe actual, conservando la anterior si contiene cambios. Exportar (partida) → JSON de una partida. Importar (JSON) → partida validada o aviso de incompatibilidad.

## Comparación de disposiciones

Consultar diferencias entre dos instantáneas válidas: por clave de instancia, devuelve las piezas que entran en mesa, pasan de mesa a baúl o cambian de posición, con huecos inicial y final (base cero). Devuelve también las piezas nuevas directamente en baúl y el número de huecos ocupados antes y después. Es una consulta derivada, no un historial ni un segundo almacén. Las mismas piezas con distinto orden de array, pero idéntica posición, no constituyen un movimiento.

## Prueba de comportamiento

Con cuatro huecos y una pieza mediana en los huecos 1 y 2, cabe otra mediana en los huecos 3 y 4. Un objeto adicional puede quedarse en el baúl. Mover una pieza al tablero mantiene su variante y su identidad. Con dos huecos libres separados, un objeto mediano no cabe; si el jugador pide un hueco concreto, tampoco se desplaza automáticamente a otro tramo libre.

## Alcance

Día, nivel y capacidad se editan por separado. La capacidad admitida es de 1 a 10 huecos. La posición interna empieza en cero y la interfaz numera desde uno. Objetos y habilidades se validan contra su zona. El objetivo tiene estado propio; se combina con la partida al guardar o intercambiar una instantánea.

## Casos y límites actuales

El formato de intercambio es `banco-mesa-1`. Si una pieza contiene un ID o rareza ya no admitido por el banco actual, falla la validación de la partida. Si solo son incompatibles la ruta o el objetivo, se descartan únicamente esas referencias y se avisa; las piezas válidas se conservan. Al arrancar se muestra una partida inicial si falla la validación del inventario, pero se bloquea la escritura y se conserva el original hasta que Jorge decida recuperar únicamente los datos compatibles. La versión histórica es una cadena o desconocida (`null`); una versión de otro tipo se normaliza a desconocida con aviso de recuperación. Solo se aceptan los campos de instancia definidos (clave, ID, rareza, encantamiento y posición únicamente en mesa). Un fallo de escritura rechaza la edición sin alterar el estado activo. Se conserva la exportación de una sola mesa; Tus datos permite exportar y borrar también el archivo completo (CAT-A09).

## Sincronizaciones

La selección pertenece a [Ruta de build](ruta-de-build.md) y se combina con Partida solo al intercambiar o guardar una instantánea. Si la guía deja de ser válida, se descarta solo la selección, nunca el inventario.

- [Abrir selector](../sincronizaciones/abrir-selector.md)
- [Aplicar pieza](../sincronizaciones/aplicar-pieza.md)
- [Leer disposicion](../sincronizaciones/leer-disposicion.md)
- [Guardar build](../sincronizaciones/guardar-build.md)
- [Cargar partida](../sincronizaciones/cargar-partida.md)
- [Comparar objetivo](../sincronizaciones/comparar-objetivo.md)
- [Seguir ruta](../sincronizaciones/seguir-ruta.md)
- [Previsualizar compra](../sincronizaciones/previsualizar-compra.md)

**Validación (E-03).** Partida conserva su comprobación de zona y huecos; delega la regla pura de variante en la proyección inmutable suministrada al construirla. Los límites de nombre, notas, día, nivel y capacidad salen de `partida.limites` y la interfaz los utiliza. Subir rareza conserva el encantamiento, seleccionando la siguiente variante compatible. Los rechazos ya existentes se registran solo por código en la traza temporal; no se añade bloqueo de entradas ni se cambian firmas de tipos del dominio en esta fase.
