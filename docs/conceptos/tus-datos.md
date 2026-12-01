# Tus datos (CAT-A09)

## Propósito

Que Jorge pueda llevarse sus datos de la web y borrarlos si así lo decide.

## Estado

No es dueño de copias de Partida, Ruta, Build objetivo o Archivo. La coordinación es temporal y los dueños conservan sus estados. El formato de exportación `banco-datos-2` contiene la partida con la selección y el objetivo, las builds guardadas y, si existe, la traza temporal de la sesión.

## Acciones

- Exportar todos los datos → archivo legible, sin cambiar la partida.
- Descargar originales → archivo `banco-recuperacion-1` con los valores originales de las dos claves locales como cadenas sin reinterpretar (o `null` si ausentes). No es un formato de importación directa. Disponible cuando la lectura detecta datos incompatibles.
- Recuperar datos compatibles → tras confirmación explícita, sustituir solo las claves incompatibles por la proyección válida; conservar entradas compatibles y no sobrescribir si otra pestaña ha cambiado los datos.
- Solicitar borrado → confirmación explícita que describe partida, ruta, objetivo y builds guardadas. Cancelar no cambia nada.
- Borrar confirmado → eliminación de los datos guardados y reinicio del estado de sesión o un error nombrado si el navegador impide el borrado.

## Principio operativo

Jorge guarda dos builds, selecciona una ruta y exporta todo. Después solicita borrar. Si cancela, sus datos siguen ahí. Al confirmar, desaparecen las copias y la partida vuelve al estado inicial. El Banco y las builds ganadoras editoriales no se borran.

## Qué no hace


No administra datos del juego The Bazaar ni cuentas externas. No borra el banco de cartas. No introduce una segunda fuente de datos.

## Sincronización

[Exportar y borrar todo](../sincronizaciones/tus-datos.md).
