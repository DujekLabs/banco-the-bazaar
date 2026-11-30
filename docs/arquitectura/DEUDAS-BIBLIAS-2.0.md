# Arranque local con Biblias 2.0.0 · auditoría de deuda

**Fecha:** 30/11/2026. **Alcance:** preparar el proyecto y revisar la arquitectura existente, con revisión adicional de la pantalla Rutas. No se ha refactorizado ni publicado la aplicación.

> Documento histórico de auditoría previa a la refactorización. El estado posterior se documenta en [Cierre local de correcciones](CIERRE-BIBLIAS-2.0.md).

## 1. Registro y comprobación reproducible

Se ha reutilizado el [registro de nueve conceptos](../conceptos/REGISTRO.md) y sus especificaciones y sincronizaciones. Se han instalado las copias originales de Biblias 2.0.0 del comprobador y el workflow. La configuración declara los dueños predominantes de los ficheros; no oculta las responsabilidades mezcladas en `modelo.js`, `mesa.js` y `catalogo.js`. Build ganadora, Archivo de builds y Build objetivo no tienen todavía módulos independientes; su lista de rutas es vacía. No hay un módulo de sincronizaciones ejecutables separado: `docs/sincronizaciones/` documenta el comportamiento.

| Comprobación | Resultado observado |
|---|---|
| `node .github/biblias/comprobar.js arquitectura` | 0 errores, 0 deudas apuntadas, 0 avisos; salida 0 |
| `node .github/biblias/comprobar.js arquitectura --deudas` | `[]` |
| Prueba de cobertura aislada: un fichero lee una variable global definida por otro concepto | 0 errores; el comprobador no reconoce la dependencia |
| Misma prueba aislada con `import` explícito entre dos conceptos | 1 error ARQ-002; salida 1 |
| `node --test tools/probar_web.cjs` | 28 de 28 pruebas superadas; salida 0 |
| SHA-256 antes y después de los 16 ficheros de aplicación, índice y herramientas originales | 16 de 16 iguales; ningún cambio funcional |
| `node .github/biblias/comprobar.js revision` | 1 error PRO-056: no se puede leer HEAD; salida 1 (no hay historial Git accesible en esta carpeta) |

**Interpretación:** el comprobador oficial 2.0 busca importaciones de módulos, no referencias a variables o funciones globales. `index.html` carga los diez scripts con `<script defer>`, sin `type="module"`. El resultado automático verde no acredita ARQ-002 en este proyecto. `deudas` queda vacío porque no hay hallazgos automáticos que baselinar; introducir claves manuales que el motor no puede identificar provocaría avisos falsos de «deuda saldada». Las deudas reales se registran a continuación en el informe y se exige su comprobación manual hasta poder hacerlas visibles como dependencias de módulos.

## 2. Deudas de arquitectura identificadas en el código actual

Los identificadores A-01 a A-10 agrupan hallazgos manuales complementarios, **no resultados del comprobador oficial**. Los archivos y líneas corresponden a la aplicación sin modificar en este encargo.

| ID | Prioridad | Reglas | Evidencia | Deuda y dirección del arreglo |
|---|---|---|---|---|
| A-01 | Alta | ARQ-002, ARQ-032 | `app/rutas.js:9`, `:21`, `:51`, `:98` | Ruta conoce el esquema interno completo de Partida (`board`, `stash`, `capacity`, `route`, instancias y posiciones). Recibir un objeto copiado no elimina ese acoplamiento. Una sincronización consulta Partida y pasa a Ruta valores de entrada propios de la recomendación (capacidad, candidatos, inventario proyectado e IDs), no su objeto interno mutable. |
| A-02 | Alta | ARQ-002, ARQ-007 | `app/rutas.js:98–126`; `app/rutas-vista.js:91–98` | La Ruta construye una partida hipotética, llama a `fits`, `freePos`, `piece` y `validateRun` de Partida y a `orderedBoard` de Lectura; su vista confirma con `setRun`. Partida debe validar y aplicar una intención de compra/reordenación de forma explícita; una sincronización recoge la propuesta y la aceptación. |
| A-03 | Alta | ARQ-002, ARQ-035 | `app/modelo.js:45–69`; `app/mesa.js:126–134` | Dependencia inversa: la validación de Partida invoca `validRouteSelection`, y la carga reinicia directamente la vista de Ruta. Una selección de ruta incompatible puede invalidar toda la partida: al iniciar, `validateRun` falso crea una partida vacía, que podría sustituir el estado anterior al guardar. Una incompatibilidad de guía no debe hacer desaparecer la mesa: separar validación y reacción al cambio de ruta. |
| A-04 | Alta | ARQ-001, ARQ-037 | `app/rutas-vista.js:90`, `:103–104`, `:123`; `app/modelo.js:50–54`, `:68–74`; `app/mesa.js:137–140` | Selección `route` y requisitos `goal` están incrustados en el objeto de Partida, que los valida/persiste. El dueño lógico y las acciones no están separados. Mantener instancias/posiciones en Partida; Ruta conserva selección y ofertas; Build objetivo conserva requisitos. Los guardados históricos son instantáneas independientes, no copias sincronizadas de inventario. |
| A-05 | Alta | ARQ-007, ARQ-019 | `app/rutas-vista.js:100–126`; `app/inicio.js:36–46`, `:62`; `app/mesa.js:70` | Las sincronizaciones [seguir ruta](../sincronizaciones/seguir-ruta.md) y [previsualizar compra](../sincronizaciones/previsualizar-compra.md) están escritas, pero su ejecución se reparte entre manejadores y reglas de negocio en vistas. Definir sincronizaciones ejecutables y nombradas para seguir, cambio de héroe/capacidad, propuesta, aceptación y refresco de proyecciones. No mover todo el código a una carpeta «sincronizaciones» para silenciar el problema. |
| A-06 | Media | ARQ-002, ARQ-030 | `app/rutas.js:4`, `:29`, `:58`; `app/lectura.js:3–5`; `app/catalogo.js:5–17`, `:80`; `app/fichas.js:3–4`, `:75–77` | Cruces adicionales: Banco global `cards`, `data`, rarezas; Lectura de mesa interpreta directamente el inventario y Banco; Consulta toma `originals` y pregunta por huecos a Partida; Ficha lee filtros, objetivos e instancias de otras áreas. Convertir consultas en proyecciones de sus dueños. |
| A-07 | Media | ARQ-001, ARQ-024 | `app/modelo.js:2–74`; `app/mesa.js:46–70`, `:122–166`; `app/catalogo.js:137–152` | Ficheros con varios propósitos. `modelo.js` contiene Banco, utilidades, presets ganadores, Partida y Archivo; `mesa.js` contiene editor, guardados, builds y objetivo, y renderiza otras proyecciones; `catalogo.js` contiene también el diálogo de Ficha. Separar módulos con los nueve conceptos ya definidos, sin crear conceptos redundantes ni llamar «comunes» a datos de dominio. |
| A-08 | Alta | ARQ-018 | `app/inicio.js:48–66`; `app/rutas-vista.js:91–117`; `app/modelo.js:17–19`, `:74` | Las acciones de usuario no llevan identificador de flujo. `uid` identifica piezas, no peticiones. Introducir un identificador de flujo propagado por las sincronizaciones y una traza de resultados, sin guardar datos de dominio duplicados. |
| A-09 | Alta | ARQ-016, ARQ-017, ARQ-038 | `app/modelo.js:73–74`; `app/mesa.js:70`; `app/rutas.js:114`, `:119`, `:125`; `app/rutas-vista.js:95–98` | Acciones con argumentos posicionales, errores por excepción/booleano/cadena y persistencia asociada a UI. `setRun` cambia memoria y no devuelve si `persist` ha fallado; la confirmación puede anunciar «registrado» después de un fallo de guardado. Nombrar entrada, éxito/error y sincronizar aviso/persistencia de forma explícita. |
| A-10 | Media | ARQ-041 (CAT-A09, CAT-S07) | `app/modelo.js:68–72`; `app/inicio.js:31–35`; [Archivo de builds](../conceptos/archivo-de-builds.md) | Solo se exporta la partida activa; el archivo de builds guardadas permanece en el navegador. No existe una acción conjunta de exportar y borrar todos los datos propios. Completar el alcance de Tus datos reutilizando el patrón existente cuando se aborde esta deuda. |

### Foco Ruta de build ↔ Partida

Diseño actual: `Ruta → Partida` (lectura, construcción, validación, aplicación), `Partida → Ruta` (validación) y las vistas unen ambos estados directamente. El objetivo es conservar cada concepto y su comportamiento, no reconstruir la web.

```mermaid
flowchart TD
    P["Partida"] --> S["Sincronizaciones de ruta"]
    R["Ruta de build"] --> S
    B["Banco de cartas"] --> S
    S --> V["Proyección validada"]
    V --> U["Confirmación del jugador"]
    U --> S
```

**Secuencia propuesta para saldar deuda, aún sin implementar:**

1. Fijar los contratos de [Partida](../conceptos/partida.md) y [Ruta de build](../conceptos/ruta-de-build.md): qué estado posee cada uno, qué consultas expone, entradas/salidas con nombres. La selección inválida de ruta no invalida piezas; conservar compatibilidad con `banco-mesa-1` y los guardados actuales.
2. Separar físicamente Banco, Partida, Ruta y los módulos de composición/sincronización. Hacer visibles las dependencias al comprobador, empezando por Ruta ↔ Partida. No registrar nuevas deudas una vez fijado este arranque; las que aparezcan al hacer visibles los cruces existentes deben referenciar la deuda manual y corregirse, no pasar a comunes.
3. Implementar las sincronizaciones pequeñas de seguir/cambiar rama, previsualizar con una revisión de partida y confirmar compra válida, con flujo y resultado nombrado. Ruta solo calcula su plan/propuesta; Partida es el único dueño de la disposición real.
4. Después separar las otras responsabilidades, resolver persistencia y completar Tus datos. Reejecutar pruebas y comprobador tras cada paso.

**Fortalezas que se preservan:** recomendaciones/etapa se recalculan (ARQ-039); la previsualización no altera la partida, valida antes de mostrar y al confirmar verifica que la partida no cambió (ARQ-042, ver `routeArrangement`, `projectRoutePurchase` y `routeRegisterPending`). No depende de una IA externa para funcionar (ARQ-043). Son propiedades parciales comprobables; no acreditan el resto de reglas.

## 3. Revisión adicional de pantallas (Rutas)

La pantalla publicada que se inspeccionó es la de la versión `55352c5e`, con la misma interfaz que había en local al arrancar. Se observó el árbol accesible y capturas del navegador a anchura estrecha de 407 px útiles y altura de 600 px, sin seguir la ruta ni registrar compras. No equivale a una prueba con usuarios ni a una revisión integral de todas las páginas.

| Regla | Resultado observado / pendiente |
|---|---|
| UI-028, UI-008 | Cabecera clara: nombre, héroe y propósito de la ruta; se entiende «Seguir esta ruta». Mesa real y recomendada diferenciadas explícitamente. |
| UI-048, obligatoria | **Deuda:** enlace de portada/logo en cabecera con posición `static`; desaparece al desplazarse hacia las habilidades. Hacer accesible el retorno a portada a lo largo de la pantalla. |
| UI-029, UI-031 | **Mejora prioritaria:** en la anchura comprobada, Mesa recomendada empieza a unos 752 px y Qué buscar en la tienda a 1066 px. La acción relevante durante la partida queda debajo del primer vistazo. Reducir cabecera/estado vacío y mostrar antes objetivo/compra; conservar ambas mesas con claridad. |
| UI-007, UI-009 | **Riesgo de ambigüedad a verificar con usuario:** las tarjetas pendientes dicen «Buscar» pero el control abre una ficha, no inicia una búsqueda. Distinguir estado «Por conseguir» y acción «Consultar ficha». |
| UI-039, UI-006 | **Mejora:** «Núcleo inicial · Núcleo inicial» repetido y dos accesos equivalentes a Mi mesa («Mi mesa» y «Editar mi mesa»). Reducir repetición y elegir una acción inequívoca. |
| UI-017, UI-019 | El flujo existente prepara una propuesta, enseña mesa final, entradas y traslados a baúl, y pide «Ya lo compré» antes de escribir. Se cubre con la prueba automática de previsualización/confirmación; en esta auditoría no se modificó una partida real. |
| UI-045 | La prueba del maletero de la cabecera es favorable por identidad, sección y acción. No puede considerarse aprobada para toda la página o todos los estados: al final de la lista no se ve la identificación/navegación. Repetir con la ruta activa y mesa completa en escritorio y móvil tras el ajuste. |

No se han cambiado pantallas ni estilos como parte de este arranque.

## 4. Revisión local y estado de publicación

- La detección automática de skills todavía avisaba de una ruta anterior inexistente (`biblias/1.4.0`). La instalación `2.0.0` existe y se leyó directamente; no se afirma que su hook de inicio esté operativo en esta sesión.
- Este directorio no contiene un repositorio Git válido para `git rev-parse`. La comprobación de arquitectura sí funciona localmente; no hay un commit de revisión disponible y no se ha ejecutado ninguna publicación. No se ha inicializado ni sustituido el historial.
- El workflow queda instalado solo localmente. Cuando se publique con autorización, deberá exigirse `biblias / manual` como check obligatorio en la rama principal de GitHub; instalar el YAML no configura por sí solo la protección del repositorio.

