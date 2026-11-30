# Banco de The Bazaar

Catálogo en castellano de objetos y habilidades de Stelle, Jules y el fondo común. El constructor permite ordenar la mesa, guardar el baúl y seguir una build objetivo.

[Abrir el catálogo en GitHub Pages](https://dujeklabs.github.io/banco-the-bazaar/)

## Uso local

Abre `index.html` en el navegador. Las imágenes están en `banco/imagenes/` y las partidas se guardan en el navegador. Usa **Exportar** e **Importar** en **Mi mesa** para trasladar una partida entre dispositivos.

## Actualizar los datos de la web

Con Python 3.10 o posterior, ejecuta `python tools/preparar_web.py` después de actualizar `banco/catalogo-es.json` y sus imágenes. Incluye el archivo generado `app/datos.js` en el mismo cambio. GitHub Pages sirve la raíz de la rama `main`.

Al publicar cambios en JavaScript o CSS, actualiza el parámetro `v` de sus referencias en `index.html` para que los navegadores soliciten los archivos nuevos. El generador de HTML portátil admite esas referencias versionadas.

## Pruebas

Con Node.js 18 o posterior, ejecuta `node --test tools/probar_web.cjs` para comprobar colocaciones, selector, fichas, comparación de objetivos, lectura de sinergias y tiempos base, y rutas de build (etapas, recomendaciones y previsualización de compra).

The Bazaar y las ilustraciones de las cartas pertenecen a sus respectivos titulares. Proyecto de aficionados independiente.
