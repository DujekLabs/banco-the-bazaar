# Partida

Mantener la mesa que se está jugando y las piezas disponibles.

## Estado

La partida activa conserva su versión declarada, héroe, nombre, día, nivel y capacidad. Cada pieza dispone de una clave de instancia independiente del ID del banco, rareza, encantamiento y zona. En mesa lleva posición inicial. El baúl tiene orden. Las habilidades ocupan su propia zona. Las temperaturas anotadas pertenecen al hueco.

## Acciones

Colocar o mover (pieza, zona, posición) → distribución válida o rechazo por falta de espacio. Editar (instancia, variante) → misma instancia. Subir rareza (instancia) → siguiente rareza disponible, conservando encantamiento y posición. Quitar (instancia) → zona actualizada. Ajustar capacidad (huecos) → tablero válido o rechazo. Nueva partida → mesa inicial vacía del héroe actual, conservando la anterior si contiene cambios. Exportar (partida) → JSON de una partida. Importar (JSON) → partida validada o aviso de incompatibilidad.

## Prueba de comportamiento

Con cuatro huecos y una pieza mediana en los huecos 1 y 2, cabe otra mediana en los huecos 3 y 4. Un objeto adicional puede quedarse en el baúl. Mover una pieza al tablero mantiene su variante y su identidad. Con dos huecos libres separados, un objeto mediano no cabe; si el jugador pide un hueco concreto, tampoco se desplaza automáticamente a otro tramo libre.

## Alcance

Día, nivel y capacidad se editan por separado. La capacidad admitida es de 1 a 10 huecos. La posición interna empieza en cero y la interfaz numera desde uno. Objetos y habilidades se validan contra su zona. El objetivo se conserva en la misma partida y tiene su especificación propia.

## Casos y límites actuales

El formato de intercambio es `banco-mesa-1`. Si una pieza u objetivo contiene un ID o rareza que ya no admite el banco actual, falla la validación. Al arrancar se muestra una partida inicial si falla la partida activa. Un fallo al escribir en el navegador puede dejar la edición activa solo en memoria. La exportación cubre esta partida, una parte del alcance general de «Tus datos» (CAT-A09).

## Sincronizaciones

La partida puede conservar la selección de una [ruta de build](ruta-de-build.md); esta es independiente de las posesiones y del objetivo estático.

- [Abrir selector](../sincronizaciones/abrir-selector.md)
- [Aplicar pieza](../sincronizaciones/aplicar-pieza.md)
- [Leer disposicion](../sincronizaciones/leer-disposicion.md)
- [Guardar build](../sincronizaciones/guardar-build.md)
- [Cargar partida](../sincronizaciones/cargar-partida.md)
- [Comparar objetivo](../sincronizaciones/comparar-objetivo.md)
- [Seguir ruta](../sincronizaciones/seguir-ruta.md)
- [Previsualizar compra](../sincronizaciones/previsualizar-compra.md)
