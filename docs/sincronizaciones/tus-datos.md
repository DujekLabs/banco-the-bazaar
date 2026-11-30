# Exportar y borrar todo (CAT-S07)

| Cuando | Donde | Entonces |
|---|---|---|
| La persona pide exportar todos los datos | Los estados propios están disponibles | Se consultan Partida, Ruta, Build objetivo y Archivo; se entrega un archivo de intercambio y no cambia ninguno. |
| La persona confirma borrar todos sus datos | Se ha mostrado qué se eliminará | Se eliminan los almacenes locales y se reinician los dueños y el estado transitorio; si falla el almacenamiento no se anuncia éxito. |

La exportación de una sola partida `banco-mesa-1` sigue disponible. No se eliminan los datos editoriales. Las acciones se registran con el flujo de la petición.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acciones exportarTodo y borrarTodo.
