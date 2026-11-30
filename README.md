# Banco de The Bazaar

Catálogo en castellano de objetos y habilidades de Stelle, Jules y el fondo común. El constructor permite ordenar la mesa, guardar el baúl y seguir una build objetivo.

[Abrir el catálogo en GitHub Pages](https://dujeklabs.github.io/banco-the-bazaar/)

## Uso local

Abre `index.html` en el navegador. Las imágenes están en `banco/imagenes/` y las partidas se guardan en el navegador. Usa **Exportar mesa** e **Importar** en **Mi mesa** para trasladar una partida entre dispositivos. En **Tus datos** puedes descargar la partida y todas las builds guardadas juntas, o borrar los datos locales previa confirmación.

## Actualizar los datos de la web

Con Python 3.10 o posterior, ejecuta `python tools/preparar_web.py` después de actualizar `banco/catalogo-es.json` y sus imágenes. Incluye los archivos generados `app/datos.js`, `app/aplicacion.js` e `index.html` en el mismo cambio. GitHub Pages sirve la raíz de la rama `main`.

Después de modificar JavaScript o CSS, ejecuta `python tools/ensamblar_web.py`: reúne los módulos sin mezclar sus ámbitos, genera `app/aplicacion.js` y actualiza la versión de las referencias. Para regenerar el HTML autónomo con imágenes integradas, instala la única dependencia Python externa con `python -m pip install -r tools/requirements-portatil.txt` desde PyPI y ejecuta `python tools/preparar_web.py --portatil Banco-The-Bazaar.html`.

## Inventario de dependencias de desarrollo

La aplicación web no usa paquetes JavaScript de terceros. La generación normal utiliza la biblioteca estándar de Python; solo la salida portátil requiere Pillow, fijado en `tools/requirements-portatil.txt`. Las pruebas utilizan los módulos estándar de Node. Entorno local de referencia comprobado: Python 3.12.10, Node 24.11.1 y Pillow 12.3.0. El workflow oficial distribuido por Biblias 2.3.0 utiliza `actions/checkout@v4`, `actions/setup-node@v4` y Node 20; estas referencias no fijan aún un commit inmutable ni el parche de Node. La revisión de la cadena de publicación y de sus dependencias queda en el encargo E-05, sin modificar silenciosamente la distribución de Biblias.

## Pruebas

Con Node.js 18 o posterior, ejecuta `node --test tools/probar_web.cjs` para comprobar colocaciones, selector, fichas, comparación de objetivos, lectura de sinergias y tiempos base, y rutas de build (etapas, recomendaciones y previsualización de compra).

## Revisión local con Biblias 2.3.0

Desde la raíz del proyecto:

```sh
node .github/biblias/comprobar.cjs arquitectura,seguridad
node .github/biblias/comprobar.cjs arquitectura,seguridad --deudas
node --test tools/probar_web.cjs
```

El comprobador oficial 2.3.0 y el workflow de PR están preparados en `.github/biblias/` y `.github/workflows/`. Los seis avisos SEG-002 de plantillas HTML son falsos positivos de la heurística SQL; no son deudas registradas. El [informe de auditoría vigente](docs/auditoria/AUDITORIA-2026-12-01.md) distingue hallazgos manuales de comprobaciones automáticas. El [informe de arranque](docs/arquitectura/DEUDAS-BIBLIAS-2.0.md) conserva los hallazgos anteriores. El [cierre de correcciones](docs/arquitectura/CIERRE-BIBLIAS-2.0.md) explica la separación real de módulos, la compatibilidad con los guardados y los casos de regresión verificados. El paso `revision` necesita historial Git y un commit de revisión real. El check remoto y la protección de rama solo entran en vigor cuando se publique y configure el repositorio.

The Bazaar y las ilustraciones de las cartas pertenecen a sus respectivos titulares. Proyecto de aficionados independiente.
