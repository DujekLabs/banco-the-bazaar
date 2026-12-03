# Banco de The Bazaar

Catálogo en castellano de objetos y habilidades de Stelle, Jules, Dooley, Mak y el fondo común. El constructor permite ordenar la mesa, guardar el baúl y seguir una build objetivo. El filtro **Rareza de aparición** selecciona el nivel inicial, no las posibles mejoras.

[Abrir el catálogo en GitHub Pages](https://dujeklabs.github.io/banco-the-bazaar/)

## Uso local

Abre `index.html` en el navegador. Las imágenes están en `banco/imagenes/` y las partidas se guardan en el navegador. Usa **Exportar mesa** e **Importar** en **Mi mesa** para trasladar una partida entre dispositivos. En **Tus datos** puedes descargar la partida y todas las builds guardadas juntas, o borrar los datos locales previa confirmación.

## Actualizar los datos de la web

Con Python 3.10 o posterior, ejecuta `python tools/preparar_web.py` después de actualizar las colecciones del Banco declaradas en `banco/colecciones.json` y sus imágenes. Incluye los archivos generados `app/datos.js`, `app/aplicacion.js` e `index.html` en el mismo cambio. GitHub Pages sirve la raíz de la rama `main`.

El importador editorial `python tools/incorporar_dooley.py --cache <ruta a prod/cache>` lee datos de juego de la caché instalada y verifica las huellas del lote antes de incorporar IDs nuevos. No copia paquetes de arte ni los documentos privados. Las fichas sin ilustración autorizada disponen de un marcador explícito. `preparar_web.py` deriva también `banco/descripciones-local-es.csv` desde las colecciones canónicas, sin duplicar IDs; este CSV consolidado es una exportación local ignorada y no se publica. El CSV histórico `banco/descripciones-es.csv` del repositorio se mantiene sin actualizar en esta versión y no es una fuente canónica.

Para renovar todo el lote, ejecuta `python tools/actualizar_catalogo.py --cache <ruta a prod/cache>` y después `python tools/preparar_web.py`. El importador lee la caché, valida todas las colecciones del manifiesto antes de sustituirlas y conserva las variantes retiradas como históricas para las partidas guardadas.

Después de modificar JavaScript o CSS, ejecuta `python tools/ensamblar_web.py`: reúne los módulos sin mezclar sus ámbitos, genera `app/aplicacion.js` y actualiza la versión de las referencias. Para regenerar el HTML autónomo con imágenes integradas, instala su dependencia Python con `python -m pip install -r tools/requirements-portatil.txt` desde PyPI y ejecuta `python tools/preparar_web.py --portatil Banco-The-Bazaar.html`.

Para actualizar **Parches**, ejecuta `python tools/actualizar_parches.py` y después `python tools/ensamblar_web.py`. La sección muestra una copia fechada del RSS oficial y permite seguir el feed en vivo en un lector RSS. El ensamblado y las pruebas funcionan con la copia versionada sin consultar Steam.

## Inventario de dependencias de desarrollo

La aplicación web no usa paquetes JavaScript de terceros. La generación normal utiliza la biblioteca estándar de Python y las pruebas de dominio utilizan los módulos estándar de Node. El entorno de referencia de la candidata fija Python 3.12.10 y Node 24.11.1. Las dependencias Python, obtenidas de PyPI, se fijan en estos archivos:

| Dependencia | Versión | Uso |
|---|---|---|
| Pillow | 12.3.0 | Generación del HTML autónomo (`tools/requirements-portatil.txt`) |
| Playwright | 1.63.0 | Pruebas reales de navegador (`tools/requirements-navegador.txt`) |
| greenlet | 3.5.6 | Dependencia de Playwright |
| pyee | 13.0.1 | Dependencia de Playwright |
| typing-extensions | 4.16.0 | Dependencia transitiva de Playwright |

La versión de Chromium se obtiene con el instalador oficial de la versión fijada de Playwright. El sistema operativo de CI y sus bibliotecas de sistema corresponden al runner administrado `ubuntu-24.04`, compatible con Python 3.12.10 según el manifiesto oficial de actions/python-versions; no se pretende fijar todos los paquetes del sistema operativo. Las acciones de GitHub se fijan a commits de sus repositorios oficiales:

| Acción | Commit fijado |
|---|---|
| `actions/checkout` | `11d5960a326750d5838078e36cf38b85af677262` |
| `actions/setup-node` | `49933ea5288caeca8642d1e84afbd3f7d6820020` |
| `actions/setup-python` | `a26af69be951a213d495a4c3e4e4022e16d87065` |
| `actions/upload-artifact` | `ea165f8d65b6e75b540449e92b4886f43607fa02` |

`biblia.yml` se genera desde la plantilla de Biblia 3.2.0 con sus dos referencias `@v4` fijadas a los commits oficiales anteriores. Al actualizar el manual, regenerar el workflow mediante su procedimiento y verificar las referencias de las acciones antes de abrir el PR. Revisar periódicamente los avisos de seguridad de las dependencias y actualizar las versiones mediante un cambio probado (SEG-037).

## Pruebas

En un entorno Python aislado fuera del repositorio y con las versiones de referencia, ejecutar desde la raíz:

```sh
python -m pip install -r tools/requirements-portatil.txt -r tools/requirements-navegador.txt
python -m pip check
python tools/preparar_web.py --portatil Banco-The-Bazaar.html
node --test --test-reporter=tap --experimental-test-coverage tools/probar_web.cjs
python -m playwright install chromium
python tools/tests/navegador.py --capturas ../bazaar-capturas
```

En Linux, si faltan las bibliotecas de Chromium, el instalador oficial admite `python -m playwright install --with-deps chromium`. La suite Node comprueba colocaciones, selector, fichas, comparación de objetivos, lectura de sinergias, rutas y persistencia. El HTML autónomo se genera antes de las pruebas, no es un fichero versionado. El smoke de navegador utiliza perfiles vacíos y un servidor temporal en loopback. Comprueba las cinco secciones, imágenes, proporciones, desbordamientos, acciones de teclado, errores del navegador y conflictos entre dos pestañas. Las anchuras de referencia son 1440, 720 (reflujo equivalente a reducir a la mitad la anchura disponible) y 320 píxeles. Las capturas son de datos de prueba. La ejecución de Chromium prueba el árbol de la candidata, el HTML autónomo y el trabajo con dos pestañas. El zoom nativo y el uso de lector de pantalla humano requieren comprobaciones específicas.

## Candidata verificada (CI)

El workflow `Candidata web` (`.github/workflows/release-check.yml`) valida el checkout de cada PR y admite ejecución manual. No publica. Genera el portátil y la web con finales de línea LF (`.gitattributes` y generadores), exige que los tres ficheros versionados generados (índice, datos, aplicación) coincidan con el checkout, ejecuta todas las pruebas Node con cobertura (rechaza cualquier prueba omitida) y después las de Chromium. Si completa todos los pasos, guarda los archivos exactos de la web en `pages/`, el portátil aparte, `commit.txt` y `huellas.sha256` en un artefacto de CI. Conserva también la salida TAP y las capturas para revisar los resultados, incluido un fallo. El check `biblia / manual` es independiente y obligatorio para la revisión.

Antes de publicar, comprobar que el commit y las huellas de la candidata se corresponden con la versión que se va a poner en Pages. No dar por verificada una versión diferente del árbol probado. Si se fusiona de otra forma o se altera el resultado, volver a generar y pasar los checks del checkout resultante. La publicación y su reversión requieren autorización; registrar el commit anterior de producción y volver a ese árbol mediante un cambio Git revisado si es necesario revertir (no sobrescribir el historial ni los datos del navegador).

## Revisión local con Biblia 3.2.0

Desde la raíz del proyecto:

```sh
node .github/biblia/comprobar.cjs arquitectura,seguridad
node .github/biblia/comprobar.cjs arquitectura,seguridad --deudas
node --test tools/probar_web.cjs
```

El comprobador y el workflow de PR están en `.github/biblia/comprobar.cjs` y `.github/workflows/biblia.yml`. Los seis avisos SEG-002 de plantillas HTML son falsos positivos de la heurística SQL. El [informe de auditoría vigente](docs/auditoria/AUDITORIA-2026-12-01.md) distingue hallazgos manuales de comprobaciones automáticas. El [informe de arranque](docs/arquitectura/DEUDAS-BIBLIAS-2.0.md) conserva los hallazgos anteriores. El [cierre de correcciones](docs/arquitectura/CIERRE-BIBLIAS-2.0.md) explica la separación real de módulos, la compatibilidad con los guardados y los casos de regresión verificados. El paso `revision` necesita historial Git y un commit de revisión real. Al incorporar el workflow a GitHub, la protección de `main` debe exigir el check `biblia / manual`.

The Bazaar y las ilustraciones de las cartas pertenecen a sus respectivos titulares. Proyecto de aficionados independiente.
