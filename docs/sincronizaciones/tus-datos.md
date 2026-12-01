# Exportar y borrar todo (CAT-S07)

| Cuando | Donde | Entonces |
|---|---|---|
| La persona pide exportar todos los datos | Los estados propios están disponibles | Se consultan Partida, Ruta, Build objetivo y Archivo; se entrega un archivo de intercambio y no cambia ninguno. |
| La persona pide descargar los originales | Se detectaron guardados incompatibles | Se entrega su contenido exacto sin mostrarlo ni registrarlo en trazas. |
| La persona confirma recuperar los datos compatibles | Los valores actuales de ambas claves aún coinciden con la lectura original | Se sustituyen únicamente las claves incompatibles por datos compatibles; si no se puede recuperar la partida se inicia una nueva. |
| La persona confirma borrar todos sus datos | Se ha mostrado qué se eliminará | Se eliminan los almacenes locales y se reinician los dueños y el estado transitorio; si falla el almacenamiento no se anuncia éxito. |

Si falla el borrado de la segunda clave, la primera ya eliminada no se restaura con una copia posiblemente desactualizada: se informa del borrado parcial, se mantiene lo que no se pudo borrar y se ofrece recargar. No se resucitan los datos eliminados desde otra pestaña. La copia conjunta exige verificar que ambas claves siguen siendo las leídas (también durante la recuperación); si la sesión es obsoleta o el navegador impide leerlas, se pide recargar en vez de prometer que se exportan todos los datos. Descargar originales conserva la copia raw de recuperación aunque exista un conflicto. Si falla la segunda de dos escrituras de recuperación, se informa de la parte completada, la segunda clave permanece intacta y ambas cadenas originales siguen disponibles para descargar durante la sesión. No se guarda una copia adicional persistente; se recomienda descargarlas antes de confirmar o recargar.

La exportación de una sola partida `banco-mesa-1` sigue disponible. No se eliminan los datos editoriales. Las acciones se registran con el flujo de la petición.

Implementación en [sistema.cjs](../../app/sincronizaciones/sistema.cjs), acciones exportarTodo y borrarTodo.
