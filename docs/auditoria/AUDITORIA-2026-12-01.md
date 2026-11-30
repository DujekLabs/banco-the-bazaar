# Auditoría · Banco de The Bazaar · 2026-12-01

**Fase A — pensar.** Auditoría de todo el proyecto local contra Biblias 2.3.0, con mapa de comportamientos y revisiones independientes de arquitectura, código, pantallas/accesibilidad y seguridad. No se ha modificado el código de la aplicación, ni se ha publicado ni fusionado nada. El plan necesita el OK de Jorge antes de ejecutar sus encargos (PRO-061).

## Resumen

- Hay diez conceptos registrados, con módulos propios. Ruta de build y Partida ya están separados: no hay importaciones directas de un concepto a otro; la confirmación de una propuesta pasa por Partida.
- Dos fallos de pérdida de datos P0 reproducidos con almacenamiento de prueba: sobrescritura entre pestañas y sustitución silenciosa de datos incompatibles al editar/guardar. No se han tocado datos reales de Jorge ni se afirma que haya sufrido estas pérdidas.
- Pruebas existentes: **87/87**, pero no cubrían los dos P0. El comprobador 2.3.0 obtiene **0 errores, 0 deudas registradas y 6 avisos falsos positivos SQL**. No equivale a cumplimiento integral.
- El proyecto local tiene el comprobador 2.0.0 instalado, aunque la auditoría solicitada se ha efectuado con 2.3.0 desde su instalación activa. La versión local reproducible es `f094f6ec`; GitHub `main` sigue en `55352c5e`, con referencia web `58a13ba0`.
- No se ha podido realizar la revisión gráfica real de la versión local ni crear un commit de auditoría: la carpeta no tiene historial Git y el servidor local de prueba no es accesible entre procesos en este entorno. No se simulan esas verificaciones.

| Gravedad | Hallazgos | Significado |
|---|---:|---|
| P0 | 2 | Pérdida de datos reproducida |
| P1 | 16 | Incumplimientos obligatorios del manual, distintos de los P0 |
| P2 | 9 | Recomendaciones, incluida una decisión funcional para Jorge |
| P3 | 3 | Documentación/entorno y comprobaciones pendientes |
| **Total** | **30** | Hechos agrupados, no número de reglas citadas |

### Contexto y comprobaciones ejecutadas

Fuentes: `README.md`, `AGENTS.md`, `.biblias.json`, `docs/conceptos/REGISTRO.md`, especificaciones de conceptos y sincronizaciones, `docs/arquitectura/DEUDAS-BIBLIAS-2.0.md` (histórico), `CIERRE-BIBLIAS-2.0.md`, `MEJORA-RUTAS-2026-11-30.md`, `tools/ensamblar_web.py`, `tools/preparar_web.py`, `tools/probar_web.cjs` y el código fuente actual. No se confunde el bundle generado `app/aplicacion.js` con una segunda implementación. Node v24.11.1 y Python 3.12.10.

| Prueba o lectura | Resultado observado |
|---|---|
| `node .github/biblias/comprobar.js arquitectura` | Salida 0; 0 errores, 0 deudas, 0 avisos (2.0.0). |
| `node <instalación Biblias 2.3.0>/skills/arrancar/comprobar.cjs arquitectura,seguridad` | Salida 0; 0 errores, 0 deudas, 6 avisos SEG-002. Se ejecutó el comprobador oficial de la versión solicitada sin sustituir el del proyecto durante esta fase. |
| Mismo comprobador con `--deudas` | `[]`; deuda automática inicial 0. No se han añadido excepciones. |
| `node --test tools/probar_web.cjs` | 87 tests, 87 pass, 0 fail, 0 skipped; ~2,8 s. |
| `node --test --experimental-test-coverage tools/probar_web.cjs` | 87,67 % ramas, 98,38 % líneas, 93,98 % funciones globales, incluyendo pruebas y datos. No mide aspecto ni interacción del DOM real. Consulta 68,18 % líneas, Ficha 53,33 % ramas, Partida 79,13 % ramas, Sistema 84,03 % ramas. |
| `node --check app/aplicacion.js` | Salida 0. |
| Generación en memoria por `datos_web`, `script` y `ensamblar` (`python -B`) | 824 cartas, versión de datos `7b0c08632d0b4b07`, `datos_match=true`, `bundle_match=true`, SHA de versión web `f094f6ec`, las cuatro referencias de `index.html` coinciden. No fue necesario reescribir los artefactos. |
| Lint y tipos | No hay `package.json`, configuración de lint ni comprobador de tipos identificado; no se inventa una ejecución. La sintaxis JS y las pruebas sí se han comprobado. |
| `git status --short`, `git log --oneline -50` | `fatal: not a git repository (or any of the parent directories): .git`. No se ha inicializado un historial ficticio. |
| Lectura solo local de fuente y pruebas de arranque | El harness de `tools/probar_web.cjs:8-37` ejecuta las cuatro secciones, bundle y portátil en un DOM simulado; no acredita foco, disposición, contraste final ni interacción real. |
| Navegador real local | **NO VERIFICADO.** Un sondeo HTTP en el mismo proceso funcionó (`LOOPBACK ok`); una solicitud separada a la web servida en `127.0.0.1:8765` agotó el timeout de 3 segundos. Se cerró el servidor. No se usó la publicación como método de prueba. Verificar en navegador real la versión local antes de darla por buena, incluido teclado, zoom, teléfonos y comparación visual de cartas. |
| Seguridad estática | No se han acreditado vulnerabilidades P0 externas. Cribado de 62 archivos de texto sin coincidencias de formatos típicos de secretos; sin llamadas de red externas o ejecución dinámica de código identificadas en `app` fuente. No es una certificación exhaustiva ni revisión del historial. Cabeceras de seguridad/TLS del despliegue: **NO VERIFICADO**. |

Los seis avisos SEG-002 son coincidencias de la heurística con HTML `<select>` y plantillas de interfaz, no consultas SQL: `app/composicion/catalogo.js:8,41`, `fichas.js:146`, `mesa.js:53`, `rutas-vista.js:102,167`. El proyecto no tiene base de datos SQL. No se apuntan como deudas ni se modifica el comprobador distribuido para silenciarlas.

### Historial y diferencia con la versión publicada

GitHub, consulta de solo lectura al repositorio `DujekLabs/banco-the-bazaar` (rama `main`, 21 commits disponibles a la fecha). Últimos hitos: `55352c5e` rutas guiadas, `069178c4` sinergias/orden, `f49b4fbd` selector y huecos, `5ae3d61d` versionado de recursos, `5dae3f78` mesa/objetivo, `dc19377f` catálogo, `b37e57dc` documentación. El árbol remoto tiene 880 archivos y raíz `a1b96a6666a606753bc99374f3dd3bfa10f16c9d`. Comparación por hash de blob con los 901 archivos locales elegibles (excluidos portátil, ZIP y `.pyc`): 842 iguales, 31 añadidos, 29 modificados y 9 retirados. Las imágenes del banco y de la interfaz son iguales a las del remoto; `banco/catalogo-es.json` tampoco ha cambiado. Los nueve scripts clásicos retirados (`app/catalogo.js`, `fichas.js`, `inicio.js`, `lectura.js`, `mesa.js`, `modelo.js`, `rutas-datos.js`, `rutas-vista.js`, `rutas.js`) han sido sustituidos por módulos y un ensamblado. El remoto todavía carga los viejos scripts. Ningún workflow Biblias está en su árbol `main`.

**NO VERIFICADO:** no hay commits locales que permitan determinar en qué cambio nacieron los caminos duplicados o certificar el orden histórico especificación→código. Tampoco se verificó la configuración de protecciones de rama. La auditoría se refiere al código local, no certifica el estado funcional del despliegue antiguo. No se ha creado una rama remota de auditoría antes del OK.

## Mapa: comportamiento → concepto → sincronización

| Comportamiento | Concepto(s) | Sincronizaciones documentadas/ejecutadas | Caminos (1 = bien) | Evidencia |
|---|---|---|---:|---|
| Consultar, filtrar, paginar el catálogo; buscar tienda | Banco, Consulta | Preparar consulta, Abrir selector | 1 motor de consulta; búsqueda de nombre especializada reutilizada | `app/composicion/catalogo.js:55-61`, `app/conceptos/consulta.cjs:11-38`, `rutas-vista.js:86,145` |
| Leer ficha según rareza, encantamiento y contexto | Banco, Ficha, Consulta, Partida, Build objetivo | Mostrar variante | 2 resoluciones UI; un panel | `app/composicion/fichas.js:40-56,75-84`, `inicio.js:68,74-77,90-95` (A05) |
| Colocar, registrar, editar, mejorar, quitar y mover cartas | Ficha, Partida | Aplicar pieza | 1 escritura | `app/composicion/mesa.js:76-89`, `inicio.js:50-53,81,97-101,116-121`, `entorno.js:39`, `app/sincronizaciones/sistema.cjs:42-47`, `app/conceptos/partida.cjs:73-90` |
| Explicar sinergias, grafo y activación en mesa/build/ruta | Lectura, Partida, Banco | Leer disposición | 1 motor | `app/conceptos/lectura.cjs:89-174`, `app/composicion/entorno.js:34-36`, `lectura-vista.js:81-88` |
| Consultar y guardar builds, cargar una instantánea | Build ganadora, Archivo, Partida | Guardar build, Cargar partida | 1 escritura del archivo, con riesgo de conflicto | `app/composicion/mesa.js:60-71,92-93`, `app/sincronizaciones/sistema.cjs:58-67`, `app/conceptos/archivo.cjs:5-8` |
| Fijar objetivo y comparar progreso | Build objetivo, Partida, Banco | Fijar objetivo, Comparar objetivo | 1 estado y cálculo; proyección desde composición | `app/composicion/mesa.js:94,105-113`, `entorno.js:38`, `app/sincronizaciones/sistema.cjs:52-57`, `app/conceptos/objetivo.cjs:9-14` |
| Seguir guía, capacidades, ramas y variantes | Ruta, Partida, Banco | Seguir ruta | 1 selección; 2 limpiezas de ofertas en eventos concretos | `app/composicion/rutas-vista.js:158-169,187,203-204,225`, `app/sincronizaciones/sistema.cjs:42-51,68-69`, `app/conceptos/ruta.cjs:24-39,57-93` |
| Previsualizar compra/organización y confirmar | Ruta, Partida | Previsualizar compra | 1 confirmación persistente; adaptador alternativo usado solo por tests | `app/composicion/rutas-vista.js:188-195,207,217`, `app/sincronizaciones/sistema.cjs:70-85`, `app/conceptos/partida.cjs:49-55,73-90`, `ruta.cjs:128-132` |
| Exportar, archivar y borrar datos propios | Tus datos, Partida, Archivo, Ruta, Objetivo | Tus datos | 1 operación de exportación total y otra de partida individual (alcance distinto); 1 borrado | `app/composicion/inicio.js:23-29,111-114`, `app/sincronizaciones/sistema.cjs:87-92` |
| Preparar web y portada portátil | Banco, raíz de composición | Generación, no escritura de usuario | 1 fuente, dos formatos de salida reproducibles | `tools/preparar_web.py:18-58,61-99`, `tools/ensamblar_web.py:9-41` |

### Ruta de build y Partida

La separación conseguida no debe perderse. Banco entrega referencias congeladas (`banco.cjs:4-6`); Partida valida y conserva inventario privado (`partida.cjs:8,19-33`); Ruta conserva la selección/guía/ofertas (`ruta.cjs:135-151`) y solo recibe capacidad, elección y posesiones proyectadas (`sistema.cjs:68-69`). Ruta produce intenciones, Partida propone distribución validada (`sistema.cjs:70-77`); confirmar verifica la instantánea base y oferta (`sistema.cjs:79-85`). El riesgo está ahora en persistencia y coordinación de flujos, no en una importación directa entre esos conceptos.

### Cartas, mesas y grafo

El contrato de `docs/conceptos/ficha-de-carta.md` usa una unidad de hueco y altura de dos huecos, y el CSS la aplica (`app/juego.css:265-336`). A 2.048 px CSS, `--game-slot:clamp(74px,8vw,164px)` da aproximadamente 164 px; tamaño lógico pequeño ≈164×328 (1:2), mediano ≈328×328 (1:1), grande ≈492×328 (3:2). El arte usa `object-fit:contain`, no debe deformarse; las imágenes conservadas y los marcos son los que ya estaban en el banco web. Las pruebas 84–87 verifican escalas y geometría declarada. No acreditan dimensiones físicas idénticas a una partida real ni apariencia de los bordes. El grafo usa el mismo motor y dispone de detalle textual (`lectura-vista.js:81-88`); no simula un combate ni garantiza reconocer todos los efectos del juego. En móvil, el scroll horizontal propio de tablero/diagrama está permitido por la excepción de ACC-006; el resto de la página debe verificarse a 320 px.

## Hallazgos

Gravedad según el manual; O = obligatoria, R = recomendada. Los P0 se clasifican por pérdida reproducida, no por una supuesta explotación de seguridad. Las rutas cortas en esta tabla se refieren a los archivos del mapa anterior.

| Id | Gravedad | Regla(s) | Dónde (fichero:línea) | Qué pasa | Arreglo propuesto |
|---|---|---|---|---|---|
| A01 | **P0** | Sin regla (fallo de integridad); ARQ-037 O | `app/sincronizaciones/sistema.cjs:27-32,38-46,58-60,88-91`; `app/composicion/entorno.js:20-23`; `inicio.js:130` | Dos pestañas cargan copias de estado y escriben instantáneas completas sin comprobar la revisión vigente. Una edición cotidiana puede borrar piezas o builds ajenas; un borrado también podría quedar deshecho por otra pestaña. | Una política de conflicto en la frontera de almacenamiento: comparar versión/base, bloquear escritura obsoleta, refrescar o recuperar con aviso, y cubrir mesa, archivo, propuestas y borrado. |
| A02 | **P0** | Sin regla (fallo de integridad); ARQ-017 O | `sistema.cjs:30-36,38-40,58-60`; `app/conceptos/partida.cjs:19-29` | Lectura inválida o incompatibilidad con un futuro banco deja mesa inicial y/o archivo filtrado, devuelve éxito sin aviso y permite sobreescribir el original. Mostrar mesa inicial es comportamiento documentado, la pérdida posterior no. | Distinguir vacío, ilegible e incompatible; conservar el original recuperable, mostrar error nombrado y no sustituir hasta decisión explícita. El acceso a almacenamiento no disponible (`entorno.js:20`) debe producir un estado explicativo, no un arranque en blanco. |
| A03 | P1 | ARQ-007 O; ARQ-034 O en etiquetas de acciones | `sistema.cjs:6-14,22-25,39,42-50,59,70-85`; `docs/sincronizaciones/`; `docs/conceptos/tus-datos.md:11-15` | Las reglas Cuando–Donde–Entonces existen en la documentación; la ejecución sigue siendo una secuencia imperativa de llamadas a conceptos envueltas por `paso`. Guardar mesa/archivo se etiqueta como acción de Tus datos aunque su contrato no las define. | Declarar disparador/resultado, condición y consecuencias en sincronizaciones pequeñas; separar la operación de almacenamiento de las acciones del concepto en trazas. Sin motor genérico nuevo. |
| A04 | P1 | ARQ-018 O; PRO-059 O | `app/composicion/rutas-vista.js:6,203-204`, `mesa.js:93`, `inicio.js:22,29,35,75-77`; `sistema.cjs:42-51,66` | Una acción seguir/cambiar héroe genera dos IDs de flujo y el cambio de héroe limpia ofertas dos veces; reiniciar/aplicar filtros y abrir/cambiar variante también separan acciones de una petición. | Unificar la acción y su limpieza en la sincronización que la origina. El reset visual no cambia dominio. Conservar ID común y una única limpieza. |
| A05 | P1 | PRO-059 O | `fichas.js:75-84`, `inicio.js:68,74-77,90-95`; `docs/sincronizaciones/mostrar-variante.md:5-9` | Tooltip y diálogo resuelven por separado variante de objetivo, ruta o pieza; el diálogo a veces abre la rareza filtrada y después la modifica. | Una proyección de ID/rareza/encantamiento por disparador, abrir con esa variante desde el principio. Dos presentaciones, una decisión. |
| A06 | P1 | COD-016 O; ARQ-001 O | `app/conceptos/partida.cjs:18`, `objetivo.cjs:6`, `ruta.cjs:147-148`, `ficha.cjs:6` | La validez de rareza/encantamiento se comprueba en cuatro lugares. Hoy las variantes incluidas son coherentes, pero un cambio de regla obliga a tocar varios conceptos. | Banco suministra una única consulta de validez inyectada, sin importación interconcepto; Partida conserva la regla de zona propia. |
| A07 | P1 | COD-016 O | `app/conceptos/archivo.cjs:7`, `sistema.cjs:34` | Mismo formato de clave del archivo validado en dos lugares. | Archivo valida la entrada y devuelve error identificable; sincronización no repite la regla. Integrar con recuperación A02. |
| A08 | P1 | PRO-059 O | `app/conceptos/ficha.cjs:7-8`; `inicio.js:6,29,41,52,127`, `mesa.js:78` | El cierre normal del diálogo no invoca la acción ya existente `ficha.cerrar`; borrado total sí. El estado temporal no se reinicia por el camino habitual. | Reconectar todos los cierres, incluidos Escape/cancelación, a un único cierre y refresco de proyección. |
| A09 | P1 | SEG-037 O | `tools/preparar_web.py:62`, `.github/workflows/biblias.yml:21,25`; sin fichero de dependencias fijadas | Pillow opcional para el portátil no tiene versión inventariada/fijada; las acciones oficiales de CI usan etiquetas mayores mutables. No hay dependencias JS externas. | Inventariar y fijar las dependencias de compilación/CI reales, revisar avisos. Actualizar las acciones por el procedimiento del manual, no editar su copia mantenida indebidamente. |
| A10 | P1 | COD-092 O | `tools/probar_web.cjs:393-396`, `.gitignore:1` | La prueba del HTML autónomo se omite si falta el artefacto ignorado, sin motivo y fecha de revisión en la línea. No hay prueba desactivada por un fallo observado. | Generar portátil antes de su prueba y ejecutarla en CI o dejar excepción explícita con motivo/fecha; contar por separado modos de suite. |
| A11 | P1 | ACC-002 O | `app/estilos.css:3,5`, `app/juego.css:17,24` | Bordes de controles por debajo de 3:1 de contraste, calculado a partir de sus colores: campo 1,92:1 interior / 1,79:1 panel, buscador 1,89:1 / 2,16:1, radio 1,57:1 / 1,49:1, outline 1,88:1, hueco 2,07:1 / 2,42:1. | Un token de borde interactivo ≥3:1 respecto a fondos contiguos; validar estados sin alterar los divisores decorativos. |
| A12 | P1 | ACC-003 O | `catalogo.js:11`, `app/juego.css:24-27` | Radio del héroe está visualmente oculto y el seleccionado solo cambia colores. | Mostrar marca, forma o radio visible, además del color. |
| A13 | P1 | ACC-008 O | `mesa.js:7-15`, `app/estilos.css:5`, `app/juego.css:217-220` | Hueco ocupado y carta son dos botones activos superpuestos en la misma celda. La prueba VM confirmó ambos elementos activos; el foco en el hueco tapado no se puede ver. | Solo huecos libres interactivos; ocupados decorativos, mantener el destino de arrastre en la carta, comprobar foco real. |
| A14 | P1 | ACC-011 O | `rutas-vista.js:97,173,231-234` | El resultado de buscar ofertas y el estado vacío no se anuncian; el contador vivo existente cuenta ofertas anotadas, no coincidencias. | Región de estado que anuncie número de coincidencias/ninguna, conservar foco. |
| A15 | P1 | ACC-012 O | `catalogo.js:34`, `rutas-vista.js:152,173`, `app/estilos.css:8` | Buscadores tienen nombre accesible, pero no etiqueta/instrucción visible persistente al escribir. La etiqueta de Orden se oculta en móvil. | Etiquetas breves visibles y asociadas, sin hacer depender la explicación del placeholder. |
| A16 | P1 | ACC-013 O | `inicio.js:30-36`, `app/conceptos/partida.cjs:20-22` | Día=100 en prueba VM: se restituye 1, se marca `aria-invalid=true` y se muestra aviso genérico «Revisa los datos de la partida.», sin mensaje asociado al campo. | Indicar error específico y corrección junto al campo (incluido nombre accesible), preservar valor para corregir o explicar restauración y limpiar el estado inválido. |
| A17 | P1 | UI-007 O | `index.html:17`, `inicio.js:59-65` | Logo con enlace a catálogo no pasa por la misma salida del selector que Catálogo; si ya está en `#catalogo`, no cambia hash ni termina selección. | Unificar navegación/limpieza del selector y comprobar ambos accesos. |
| A18 | P1 | UI-007 O | `mesa.js:25,82-89` | Flecha activa de movimiento en el extremo devuelve sin cambiar nada ni explicar por qué. Prueba VM de hueco 1 a la izquierda. | Desactivar acción sin destino válido o explicar impedimento; usar Partida para la validez y probar tablero/baúl. |
| A19 | P2 | COD-090 R; PRO-059 O donde haya segundo camino | `entorno.js:16,25,28-29,32,36`, `consulta.cjs:40,42`, `ruta.cjs:47-48,61`, `sistema.cjs:93` | API/alias sin uso y adaptadores exclusivos de pruebas que permanecen en producción; el parámetro usado solo con su valor por defecto es innecesario. Ver sección siguiente. | Eliminar realmente los muertos; migrar pruebas de adaptadores hacia la acción real antes de retirar esos adaptadores. |
| A20 | P2 | COD-097 R; COD-101 R | `tools/probar_web.cjs:8-37,393`; cobertura medida | Suite amplia, pero DOM simulado y ramas sin cubrir. Las dos pérdidas P0 no aparecen entre las pruebas existentes. Faltan pruebas sistemáticas de fronteras normales, límites, inválidas y extremas. | Añadir las reproducciones P0 como regresiones y cubrir ramas y límites con pruebas de dominio; prueba de arranque y recorrido real del navegador cuando esté disponible. |
| A21 | P2 | ARQ-040 R | `partida.cjs:20-21`, `mesa.js:53,57`; `ruta-datos.cjs:5,8-12,24,34,37` | Límites de nombre/nota repetidos en vista y dominio. Cifras editoriales de efectos y tiempos coinciden hoy con el banco, pero al actualizarlo pueden quedar obsoletas sin control de versión. | Leer límites de Partida y cifras de Banco cuando correspondan (o mantener consejo cualitativo); advertir discrepancia de versión editorial sin inventar efectos. |
| A22 | P2 | ARQ-046 R | `entorno.js:38,40,75-76`; `docs/sincronizaciones/comparar-objetivo.md`, `mostrar-variante.md`, `abrir-selector.md` | Consultas entre conceptos orquestadas parcialmente desde composición en vez de cláusulas `donde`. | Llevar las reglas explícitas a la sincronización; composición monta interfaces y presenta los resultados. Junto con A03, sin nueva capa innecesaria. |
| A23 | P2 | SEG-005 R | `partida.cjs:8,19-29`, `objetivo.cjs:5-7`, `ruta.cjs:8-10`, `sistema.cjs:17-20` | Datos importados conservan propiedades extra anidadas y la versión no está tipada. No existe servidor, privilegios ni saldo que alterar. | Normalizar esquema explícito y campos conocidos al validar, mantener compatibilidad e informar rechazos; no borrar datos históricos sin recuperación. |
| A24 | P2 | SEG-063 R | `.github/workflows/biblias.yml:28-35`; `README.md:13-19` | El workflow local solo ejecuta manual; no compila y prueba el artefacto servido por Pages. En remoto ni existe ese workflow. | Generación automática/reproducible, suite y comprobación del artefacto exacto asociado al commit; despliegue de lo validado. |
| A25 | P2 | UI-020 R | `inicio.js:30-36`, `sistema.cjs:19-20,42-45` | Cambiar héroe descarta ruta y ofertas dependientes, avisando después. | Explicar antes del cambio la dependencia y qué se conserva. |
| A26 | P2 | UI-011 R | `mesa.js:105-113`, `sistema.cjs:52-57`, `docs/conceptos/build-objetivo.md` | Objetivo opcional, solo se puede elegir/cambiar, no quitar explícitamente. | Decisión para Jorge: acción Quitar objetivo que no toque mesa, baúl ni ruta. No entra en ejecución automática. |
| A27 | P2 | COD-099 R; PRO-057 O (migración gradual si se decide) | `partida.cjs:7,19-29,73-90`, `consulta.cjs:40-41` | JavaScript recibe valores simples y valida al armar estado completo. Los valores del dominio no son constructores inmutables de entrada; un filtro conocido acepta cualquier valor. | Si se aborda, hacerlo gradual en los límites ya tocados: observar rechazos sin bloquear; después normalizador/constructor de un tipo en su dueño, migrar la firma y retirar controles sueltos. Sin migrar todo el stack. |
| A28 | P3 | Proceso/documentación | `AGENTS.md:8,14,16`, `README.md:21-31`, `.github/biblias/comprobar.js` vs `docs/conceptos/REGISTRO.md:31-33` | Instrucciones activas de 2.0.0 dicen que no hay sincronización separada y quedan globals clásicos; el registro y fuente muestran otra cosa. Falta integrar el comprobador de seguridad 2.3.0. | Actualizar con el procedimiento de arranque el bloque, comprobador y workflow; reconciliar docs y registro, conservar informes históricos. |
| A29 | P3 | Entorno (revisión/PRO-056 pendiente) | `git status`, `git log`: fatal; árbol GitHub leído | No hay repo local donde crear ramas/worktrees ni commit de revisión. La base pública difiere del local; no es seguro publicar copiando todo a `main`. | Recuperar un checkout válido que conserve el historial remoto y el trabajo local, revisar el diff completo, no perder cambios y preparar una rama de integración. |
| A30 | P3 | Entorno / NO VERIFICADO (PRO-056, ACC-006, UI-045) | Sondeo HTTP separado agotó timeout; `tools/probar_web.cjs:8-37` | No observado el funcionamiento gráfico real de `f094f6ec`, proporciones efectivas, tabulación, lector de pantalla, móvil/zoom ni cabeceras del host. | Verificar explícitamente la versión candidata en navegador/entorno permitido; no aprobar la publicación por lectura del código ni por la web antigua. |

### Evidencia reproducida de los P0

Se instanciaron los módulos reales `crearBanco`, `crearPartida`, `crearRuta`, `crearObjetivo`, `crearArchivo` y `crearSistema` con un adaptador Map en memoria, sin usar `localStorage` del usuario. Estos fueron los resultados:

```json
{"caso":"dos instancias","agregar":true,"antes":1,"edicion":true,"despues":0,"dia":2}
{"caso":"dato local incompatible","init":{"ok":true,"avisos":[]},"edicion":true,"nombreOriginal":"Mesa anterior","nombreDespues":"Mi partida","piezasDespues":0}
```

El segundo caso utiliza un ID de carta que simula haber desaparecido de un catálogo previo. No se afirma que el banco de hoy haya eliminado esa carta ni se inventa una equivalencia. El revisor comprobó además con un archivo mixto que una build no compatible desaparece del almacenamiento al guardar una nueva, aunque había otra válida. La prioridad es conservar todos los originales, no simplemente evitar mostrar un error. En una prueba VM de acceso al almacenamiento no disponible se obtuvo `ARRANQUE_NO ReferenceError localStorage is not defined`, con una lectura del getter simulado; no es prueba de que el navegador habitual de Jorge bloquee ese acceso.

## Código muerto y caminos duplicados

Se buscaron referencias por identificador en `app/composicion`, `app/conceptos`, `app/comunes`, `app/sincronizaciones` y `tools/probar_web.cjs`. Se excluyeron copias generadas, literales no pertinentes y coincidencias de clase CSS. Las no referencias se limitan al árbol local inspeccionado, no a futuros consumidores externos inexistentes.

| Qué | Estado | Cómo se ha comprobado | Acción |
|---|---|---|---|
| `resetRouteUi` y limpieza de ofertas | DUPLICADO | `rutas-vista.js:6,203-204`, `mesa.js:93`, `inicio.js:35`, `sistema.cjs:45,66`. Ejecución con harness de seguir ruta y cambiar héroe produjo dos flujos; cambio de héroe registró dos limpiezas. | UNIFICAR en sincronización; conservar reset meramente visual. |
| Variante de carta de tooltip/diálogo | DUPLICADO | Casos `fichaTier`, `routeTier`, `goalIndex`, `piece` se resuelven en `fichas.js:75-84` e `inicio.js:68,74-77,90-95`. | UNIFICAR resolución, conectar ambas vistas. |
| Validez de variante y clave de archivo | DUPLICADO | A06 y A07. | UNIFICAR en sus dueños. |
| `ficha.cerrar` | HUÉRFANO en cierre habitual | `ficha.cjs:7`, cierre de diálogo en `inicio.js:6,41,52,127` y `mesa.js:78`; acción solo llamada por `deleteAll`. | RECONECTAR el cierre común. |
| `consulta.cambiar`, `consulta.reiniciar` | MUERTO/no conectado | `consulta.cjs:40,42`: ningún consumidor de esas API en fuente/pruebas; reset usa `actualizar(defaults)` en `inicio.js:16`. | RECONECTAR reset a una sola operación, ELIMINAR método alternativo innecesario. |
| `routeKeys` de composición y `freePos` | MUERTO | `entorno.js:25,32`: sin consumidor en fuente/pruebas; `routeKeys` homónimo de Ruta sí se usa. | ELIMINAR solo alias muertos, no la lógica de Ruta. |
| `routeArrangement` / `sistema.organizar` expuesto | HUÉRFANO en producción, no muerto | `entorno.js:29`, `sistema.cjs:93`; se usa en tests 262,293,412, no en camino de producción. | Migrar pruebas a `previsualizar`; ELIMINAR interfaz secundaria, conservar motor interno `organizar`. |
| `byEnglish`, `routeTargets`, `fits`, `boardRelations` de composición | Solo pruebas | `entorno.js:16,28,32,36`; búsquedas por palabra detectan llamadas en tests, no uso real fuera de definiciones. | No marcar como muerto. Migrar tests a módulos/acciones de producción si aporta claridad; retirar wrapper después. |
| `usedKeys` de `routeMatch` | Redundante | `ruta.cjs:47-48,61`, una llamada con tres argumentos, valor por defecto siempre vacío y reserva por `splice`. | ELIMINAR parámetro redundante y probar asignación con duplicados. |
| `app/aplicacion.js`, `app/datos.js`, HTML portátil | Generados | Comparación de generación reproducible y versión de referencias. | **Conservar** los necesarios para Pages/portátil. Nunca editar el bundle a mano. |

No se detectó un segundo motor independiente del grafo o dos inventarios como fuentes de verdad. Tampoco se detectó un concepto entero sin conectar. Las sincronizaciones históricas están documentadas y el flujo de compra ya reutiliza Partida; la corrección debe preservar ese avance.

## Decisiones para Jorge

| Decisión | Regla | Propuesta |
|---|---|---|
| Restaurar toda una copia, además de importar la partida individual | ARQ-041 O cubre exportar y borrar; restauración total es nueva capacidad | `banco-datos-2` exporta mesa y builds (`tus-datos.cjs:3`, `inicio.js:28`), pero importación solo acepta `banco-mesa-1` (`inicio.js:111-113`). El límite es explícito. No sustituir formatos ni agregar importación total hasta especificarla y aprobarla. La recuperación de A02, en cambio, es saneamiento obligatorio. |
| Quitar build objetivo sin elegir otra | UI-011 R (A26) | Proponer acción explícita «Quitar objetivo» manteniendo inventario, ruta y archivo. No implementar sin OK sobre esta capacidad. |
| Protección de datos a nivel de navegador y CI | PRO-056 O, SEG-037 O, SEG-063 R | Usar checkout real, revisión y check `biblias / manual` obligatorio en GitHub. No pedir servidor, cuentas o migración de framework para una app estática de uso local. Configurar protección de rama solo con aprobación de Jorge; no se verificó su estado actual. |
| Autorizar publicación después del saneamiento | PRO-061 O | La petición anterior de publicar no equivale a aprobar este nuevo plan. Propuesta: mantener Pages en `main` actual hasta resolver y verificar los P0 y completar revisión de la candidata. |

Reglas de Android nativo, permisos de servidor, autenticación, sesiones, criptografía de credenciales e IA con escritura no aplican a esta web estática sin tales capacidades. No añadir funcionalidad de esos ámbitos por cumplir una lista.

## Plan de saneamiento (pendiente de OK)

**Puerta de entrada:** ya existe `.biblias.json` con diez conceptos, por lo que no se repite `/biblias:arrancar` desde cero ni se apunta deuda automática inexistente. Falta recuperar el historial Git local. La rama candidata debe partir del remoto real, integrar el estado local sin perder el trabajo, y mantener `main`/Pages sin publicar los P0 conocidos. La rama de auditoría `auditoria/2026-12-01` y commit del informe quedan pendientes por falta de `.git`; no se simulan ni se suben en fase A. El estado base de la candidata, sus archivos y su diff contra remoto se han identificado arriba, no se inventará otra base.

Los encargos están ordenados por dependencia. Los ficheros de pruebas y bundle generado se comparten, por lo que no se lanzarán a la vez dos PR que los modifiquen. Cada encargo conserva el registro de conceptos y nombres existentes. Los arreglos pequeños de la misma zona se juntan. El Coordinador no programa en fase B. Se escribirá cada encargo en `docs/auditoria/encargos/E-NN.md` después de que Jorge apruebe el plan. Cada sesión abre su PR, pasa la revisión del manual correspondiente y no fusiona; el Coordinador revisa integración/pruebas y Jorge aprueba la fusión. No se publica automáticamente por tener pruebas verdes.

### Tanda 0 — Base de trabajo (habilita el saneamiento)

#### E-01 — Recuperar base Git y actualizar control del manual (PR)

- **Qué y por qué:** A28, A29 y parte de A09/A24. Poder trabajar con una rama real, no con una carpeta suelta; actualizar Biblias 2.0.0→2.3.0 con entrada de seguridad.
- **Ficheros:** `.biblias.json`, `.github/biblias/comprobar.cjs` (sustituye el `.js` antiguo), `.github/workflows/biblias.yml`, `AGENTS.md`, `README.md`, registro y documentación de auditoría. Inventario de dependencias de herramienta/CI si corresponde. No modificar comportamiento ni catálogo/arte; confirmar que los 824 assets del banco permanecen iguales.
- **Depende de:** OK al plan y recuperación de checkout con historial real. No fusionar la candidata a `main` para resolver un trámite de infraestructura.
- **Pasos:** DOCUMENTAR base/diff y dependencias; ELIMINAR comprobador obsoleto; RECONECTAR check 2.3.0; ARREGLAR instrucciones contradictorias; validar cero nuevas deudas. No baseline artificial de los seis avisos HTML.
- **Riesgo/validación/reversión:** riesgo de reemplazar historial o perder cambios locales; antes de crear ramas asegurar copia/diff verificable de los cambios y de la base `55352c5e`. Validar árbol, checkout y `git status` real, comprobador arquitectura/seguridad y pruebas. Revertir el PR sin tocar archivos del banco. Hecho = check y pruebas verdes, commit real de revisión, PR abierto sin fusionar y aprobación posterior del Coordinador.

### Tanda 1 — Proteger lo que el jugador ya tiene (P0)

#### E-02 — Guardado y recuperación seguros (PR)

- **Qué y por qué:** A01 y A02; también A07 y A23 por compartir la misma frontera. Evitar pérdidas antes de publicar la versión nueva.
- **Ficheros:** `app/sincronizaciones/sistema.cjs`, `app/composicion/entorno.js`, `inicio.js` y `mesa.js` si necesitan aviso/recuperación, `app/conceptos/partida.cjs`, `archivo.cjs`, `objetivo.cjs`, `ruta.cjs` para normalización pertinente; especificaciones Partida/Archivo/Tus datos y sincronizaciones cargar/guardar; `tools/probar_web.cjs` y artefacto generado. No tocar estrategia de ruta, grafo ni tamaños.
- **Depende de:** E-01 (EMPIEZA SOLO cuando la base de trabajo esté lista y E-01 revisado/fusionado a la rama candidata). No mezclar con E-03 o E-04.
- **Pasos:** ARREGLAR lectura de datos ausentes vs incompatibles; ARREGLAR prevención de sobrescritura por pestaña obsoleta en mesa, builds, propuestas y borrado; RECONECTAR estados de error y recuperación; UNIFICAR formato de clave de Archivo y normalización de campos importados en sus dueños; DOCUMENTAR contrato de prioridad y recuperación. Si no hay almacenamiento, ofrecer un estado claro y seguro, no fingir persistencia.
- **Riesgo/validación/reversión:** usar adaptadores en memoria y muestras sintéticas, nunca borrar datos reales como prueba. Cubrir dos instancias editando, guardado de build concurrente, borrado desde otra instancia, propuesta caducada, JSON ilegible, ID histórico inexistente, archivo mixto, acceso/storage error y recuperación conservando originales. Los guardados válidos históricos siguen cargando con las claves/formatos establecidos. Reversión de código no puede eliminar originales; no cambiar el esquema sin compatibilidad. Hecho = cero nuevas infracciones, 87 pruebas existentes (o sustitutas justificadas) y regresiones P0 verdes, commit de revisión, PR sin fusionar.

### Tanda 2 — Dar un solo camino a cada comportamiento

#### E-03 — Sincronizaciones y variantes, sin duplicados (PR)

- **Qué y por qué:** A03–A06, A08, A19, A21, A22 y la parte acotada de A27. Eliminar cruces/imprecisiones, no volver a acoplar Ruta con Partida.
- **Ficheros:** `app/sincronizaciones/sistema.cjs`, `app/conceptos/{banco,partida,archivo,ficha,consulta,objetivo,ruta,ruta-datos}.cjs`, `app/composicion/{entorno,fichas,inicio,mesa,rutas-vista,catalogo,lectura-vista}.js` solo donde corresponda a los comportamientos existentes; docs de los conceptos/sincronizaciones, tests y bundle. No rediseñar pantallas ni tocar arte, guía estratégica o añadir ramas.
- **Depende de:** **EMPIEZA SOLO cuando E-02 esté fusionado** en la candidata; comparte persistencia, dominio y pruebas.
- **Pasos:** UNIFICAR la validación de variantes en Banco sin importaciones de conceptos; RECONECTAR la acción de cierre de ficha y consultas interconcepto; UNIFICAR resolución de variante y flujo de seguir/cargar/cambiar héroe con una limpieza; ARREGLAR reglas ejecutables Cuando–Donde–Entonces y traza por petición (sin introducir un motor genérico); ELIMINAR API y aliases muertos de la tabla anterior, después de migrar las pruebas; UNIFICAR límites y cifras del dominio, comprobar compatibilidad de guía con banco. En tipos del dominio, comenzar por documentar/observar rechazos existentes sin bloqueo nuevo; no migrar firmas de todo el proyecto sin evidencia (PRO-057).
- **Riesgo/validación/reversión:** no perder comportamiento de la ruta ni inventar interacciones del juego. Comparar resultado de ficha tooltip/diálogo en catálogo, mesa, objetivo y ruta y un solo ID de flujo por acción. Compra real sigue siendo confirmada por Partida, test de ofertas, alternativas y transiciones. Probar límites/variantes y guías de distinto lote. Regenerar bundle, comparar resultados de fuente y bundle, revertir PR si hay regresión. Hecho = menos API/caminos redundantes, cero errores nuevos, pruebas y revisión en verde; PR abierto sin fusionar.

### Tanda 3 — Interfaz clara, accesible y proporcionada

#### E-04 — Controles y accesibilidad (PR)

- **Qué y por qué:** A11–A18, A25, parte de A20/A30. Hacer que la web sea usable, sin volver a deformar las cartas ni convertirla en una copia de la interfaz del juego.
- **Ficheros:** `index.html`, `app/estilos.css`, `app/juego.css`, `app/rutas.css`, `app/composicion/{catalogo,entorno,inicio,mesa,rutas-vista,fichas}.js` para los fallos concretos, pruebas y bundle; docs de pantalla si se aclara comportamiento. No alterar resultados de sinergias, rarezas, tamaños de juego, datos ni persistencia del E-02. El nuevo botón Quitar objetivo queda fuera mientras A26 no se apruebe.
- **Depende de:** **EMPIEZA SOLO cuando E-03 esté fusionado**; comparten vistas y eventos.
- **Pasos:** ARREGLAR contraste de controles, radio de héroe, etiquetas, anuncios en búsqueda y texto de error; ELIMINAR botones activos de huecos tapados; RECONECTAR logo con navegación común; ARREGLAR flechas sin destino y explicación del cambio de héroe. Validar visualmente las proporciones 1:2/1:1/3:2, mesa, catálogo, baúl, ficha, ruta y grafo, y que las imágenes se conservan sin deformar. No recrear recursos ni rediseñar partes sin relación.
- **Riesgo/validación/reversión:** no perder destinos de arrastre ni navegación por teclado. Probar Tab, Escape, selector, foco visible, diálogo, avisos con lector, contraste ≥3:1, zoom 200 %, 320 px y escritorio. Tablero/grafo pueden tener scroll propio. Si el entorno impide comprobarlo, no se da por aprobado para publicar: registrar evidencia pendiente. Revertir únicamente PR. Hecho = exigencias O resueltas, prueba real del navegador registrada, pruebas y revisión verdes, PR sin fusionar.

### Tanda 4 — Validar lo que se va a publicar

#### E-05 — Pruebas reproducibles de release y Pages (PR)

- **Qué y por qué:** A09 si queda inventario por cerrar, A10, A20, A24 y A30. El objetivo es que la web desplegada coincida con la candidata que superó comprobaciones.
- **Ficheros:** `tools/preparar_web.py`, `tools/ensamblar_web.py`, `tools/probar_web.cjs` (si precisa separar modos de test), `.github/workflows/` mediante los mecanismos aplicables, documentación de dependencias/compilación y `README.md`. Generados incluidos en su caso; no tocar reglas de dominio ni datos no relacionados. Si se usa otra acción de CI, fijar su versión y permisos mínimos.
- **Depende de:** **EMPIEZA SOLO cuando E-04 esté fusionado** (pruebas y recurso generado compartidos). No declarar cumplimiento de A30 por haber ejecutado solo VM.
- **Pasos:** ARREGLAR omisión del caso portátil; ARREGLAR cobertura de ramas/fallos y límites que sigan pendientes; UNIFICAR generación verificada y publicación del artefacto exacto asociado al commit. DOCUMENTAR ejecución, versión y rollback. Si no se puede realizar ensayo de browser en el entorno de CI, comprobarlo con navegador real permitido antes de publicar. No activar publicación hasta OK explícito del Coordinador y Jorge.
- **Riesgo/validación/reversión:** caché o recursos incompatibles, probar `index` con JS/CSS actuales, los cuatro hashes iguales, imágenes y portátil, abrir catálogo/mesa/builds/rutas y comprobar acciones. Verificar el check `biblias / manual`, suite, navegador y artefacto. Publicación de `main` final solo después de comprobar el diff integrado y recibir OK; verificar URL de Pages con versión candidata y posibilidad de revertir al commit anteriormente publicado. Hecho = pruebas y comprobador verdes, revisión con evidencia de lo ejecutado, PR abierto sin fusionar; publicación no implica modificar datos locales del jugador.

**Fuera del plan por ahora:** A26 y una importación total de `banco-datos-2` (decisiones); ampliar guías u héroes, cambiar la estética, simular combate, migrar a TypeScript o introducir servidor/login no son saneamiento. Si se aprueba una ampliación, especificarla antes. Las verificaciones de protección de rama y cabeceras reales se hacen al preparar la publicación, sin atribuir deudas no demostradas.

## Resultado (se completa al cerrar)

Pendiente del OK al plan. Deuda inicial del comprobador: 0 errores automáticos/0 deudas, 6 avisos falsos positivos. Hallazgos manuales iniciales: 2 P0, 16 P1, 9 P2, 3 P3. No se ha saldado ningún hallazgo durante la fase A. Al cierre se completará qué PR se fusionó, qué decidió Jorge, pruebas, deuda antes/después, posibles limitaciones y lista anti-espagueti: un camino por comportamiento, elementos nuevos conectados, viejos retirados, pruebas verdes y deuda menor que al inicio.
