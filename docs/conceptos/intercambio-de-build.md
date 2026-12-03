# Intercambio de build

Llevar una composición del chat a la web y de la web a otro navegador con una sola cadena.

El código `TB1.` contiene un JSON UTF-8 codificado en base64url sin relleno. Contiene `mesa` como en el [formato de partida](partida.md) y, opcionalmente, `pendientes`, una lista de posiciones `start` (base cero) y tamaños `size` cuya pieza o variante está sin confirmar. Un pendiente puede indicar el `id` conocido. El código representa una mesa y su contexto, incluida la versión declarada. Cada fila de un combate se convierte en una build propia. El Banco sigue siendo dueño de los datos de las cartas.

Codificar recibe una observación validada y devuelve un código canónico. Leer recibe un código y devolución de Partida y devuelve la mesa y sus pendientes o un error. No hay almacén adicional. El lector comprueba los límites del código, la versión, las referencias, las posiciones, los tipos y los solapamientos antes de mostrarlo. Las posiciones pendientes se representan en la vista previa y quedan libres al usar la copia editable.

Jorge pega el código de Jules en Builds. Ve el hueco 1 como pendiente, el Arroz en los huecos 2–3 y puede comprobar las habilidades antes de usar la composición. La mesa de su partida queda intacta durante la previsualización.
