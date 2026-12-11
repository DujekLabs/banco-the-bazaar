# Auditoría de pantallas · Banco de The Bazaar · 2026-12-11

- **Qué se ha auditado:** la web entera, en `main` (`7f4b9d8`, versión `c61cd2af`). Ni el PR #16 ni otro trabajo sin fusionar.
- **Dónde se ha capturado:** Chromium de Playwright contra un servidor local (`python -m http.server`), con datos de prueba: la mesa «Ensayo de auditoría» y las builds ganadoras de ejemplo de la web.
- **Condiciones:** móvil de 360 px, móvil en oscuro, 320 px, letra al 200 %, tablet de 768 px, escritorio de 1280 px y daltonismo (deuteranopía). Las de móvil y tablet son táctiles.
- **Herramientas:** axe, detectores propios del plugin, árbol de accesibilidad y Lighthouse (rendimiento, accesibilidad y buenas prácticas).
- **Revisión:** la han hecho dos especialistas, uno de UI (cómo se ve) y otro de UX (cómo se usa). Cada hallazgo se ha contrastado con su captura o con el código.

**NO VERIFICADO**
- El contraste en el tema oscuro y con daltonismo, y cómo se reorganiza a 320 px y con letra al 200 %. Hay capturas, pero el especialista de UI no las abrió todas.
- El foco visible fuera del catálogo.
- El resultado de comparar posiciones: el recorrido llega a elegir el destino, pero el desplegable no se puede manejar con estos pasos.
- Los diálogos nativos `window.confirm` de borrar y quitar, que no salen en las capturas.
- Si los marcos vacíos del catálogo pasan también en uso real o solo en la captura de página entera, por la carga diferida.
- Las cifras de Lighthouse se midieron contra un servidor local sin compresión: en GitHub Pages el peso transferido será menor.

## Resumen

- Las 7 tareas principales se completan, así que no hay P0. El problema es de **comprensión**, no de funcionamiento. Mi mesa mide 4.766 px de alto en móvil, mezcla ocho bloques y explica la sinergia con rótulos internos («Destino de vuelo posible», «Empate nominal»).
- La portada no dice qué es la web.
- **P1 · 9 hallazgos** de reglas obligatorias: 4 de UI y 5 de UX. Ninguno rompe una tarea, pero todos se notan.
- **P2 · 9 hallazgos** de reglas recomendadas, casi todos de UX: densidad, jerga, pasos de más e idioma.
- **P3 · 4 hallazgos** de estilo o NO VERIFICADO.
- **Herramientas automáticas:**
  - axe: una sola regla rota, `label-content-name-mismatch` (grave): 24 casos en el catálogo, 3 en builds, 3 en rutas y 1 en la mesa.
  - Lighthouse: accesibilidad 100 en el catálogo y en la mesa; buenas prácticas 92 y 96; rendimiento 54 y 55. `app/aplicacion.js` pesa 2,9 MB y la primera pintura tarda 16 s en un móvil lento simulado.
- **Falsos positivos descartados:** 6, con su porqué al final de la galería.
- **Lo que choca con tu decisión de producto** del 11-dic («la web es para analizar después, nada de ayuda en partida») va a «Decisiones para Jorge», no al plan de arreglos.

## Tareas principales

| # | Tarea | ¿Se completa? | Pasos | Momentos de duda | Recorrido |
|---|---|---|---|---|---|
| 1 | Buscar una carta y ver su efecto por rareza | Sí | 3: escribir, tocar la carta, tocar la rareza | «Rareza de aparición: Bronce · Consultar variante» no se entiende. Al pasar a Plata, el efecto cambia de 4 a 8 sin marcar qué cifra cambió. | [consultar-carta](recorridos/consultar-carta/) |
| 2 | Añadir una carta a mi mesa y que siga ahí | Sí, y sigue tras recargar | 3 | El aviso de confirmación dura 4,3 s. «Al baúl» es jerga del juego. | [anadir-a-la-mesa](recorridos/anadir-a-la-mesa/) |
| 3 | Estudiar una build ganadora y ver su sinergia | Se abre, pero **la sinergia no se entiende** | 2 para abrirla; después, bajar y tocar piezas | El tablero de 10 huecos solo enseña 3,5 en móvil. La sinergia está en listas «Recibe de / Afecta a» con rótulos internos. La pieza elegida no se marca en el tablero. | [estudiar-build-ganadora](recorridos/estudiar-build-ganadora/) |
| 4 | Cargar una build con su código y probar a mover una pieza | Cargar, sí. Comparar: NO VERIFICADO | 6-7 | Para pegar el código hay que ir a Builds, aunque en Mi mesa hay otro «Importar» que no es de códigos. Con la pieza elegida aparecen 7 acciones a la vez. | [cargar-codigo-y-probar-posicion](recorridos/cargar-codigo-y-probar-posicion/) |
| 5 | Guardar una build y encontrarla después | Sí, y sigue tras recargar | 2 | El aviso dura 4,3 s. La tarjeta dice «Nivel sin registrar». | [guardar-build](recorridos/guardar-build/) |
| 6 | Pedir borrar mis datos y cancelar | Sí, los datos siguen | 2 | Aviso nativo de unas 35 palabras. Al cancelar no pasa nada visible. | [borrar-datos-y-cancelar](recorridos/borrar-datos-y-cancelar/) |
| 7 | Consultar los parches | Sí | 1 | Los títulos están en inglés y solo enlazan a Steam, sin decir qué cartas cambian. | [consultar-parches](recorridos/consultar-parches/) |

## Galería

En el repositorio solo se suben las capturas que prueban un hallazgo, para no pasar de 20 MB. Las demás, en todas las condiciones, están guardadas en local en `B:\Proyectos GIT\TheBazaar\auditoria-pantallas-2026-12-11\`.

### Catálogo (portada)

| Móvil | Escritorio | Foco tras 3 Tab |
|---|---|---|
| ![](capturas/catalogo__movil.png) | ![](capturas/catalogo__escritorio.png) | ![](capturas/catalogo__foco.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P1-01 | P1 | UX | UI-036 O, UI-028 O | todas | La portada es el catálogo, con el título «Catálogo» y el buscador. No dice qué es la web ni para qué sirve. El acceso a las builds ganadoras está al pie de la primera página, después de 24 cartas. | Depende de la decisión A (cuál es la pantalla de inicio). Mientras tanto, una línea bajo el título que diga para qué sirve. |
| P1-02 | P1 | UX | ACC-010 O (WCAG 2.5.3) | movil, escritorio (axe) | 24 tarjetas tienen un nombre accesible («Ver Dron de Propulsión a Llama, Stelle, Bronce») que no empieza por su texto visible. Quien usa el control por voz no puede decir lo que ve. | Que el nombre accesible empiece por el texto visible, o quitar `aria-label` y dejar que lo dé el contenido. `app/composicion/catalogo.js`. |
| P1-03 | P1 | UI | ACC-007 O | todas | El campo del buscador mide 23 px de alto: 1 px menos que el mínimo. | `min-height:24px` en el `input[type=search]`. `app/estilos.css`. |
| P3-01 | P3 | UI | — | escritorio | Las etiquetas de las tarjetas usan letra de 8,5 px (`.card-meta`). Contraste NO VERIFICADO. | Subir a 11 px o más y medir el contraste. |

### Ficha de una carta

| Móvil |
|---|
| ![](capturas/ficha__movil.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P1-04 | P1 | UX | UI-002 O, UI-043 R | todas | El nombre en inglés («Flame Jet Drone») va antes que el castellano, a la vista y para el lector de pantalla. | El castellano primero y el inglés debajo, como alias. `app/composicion/fichas.js:179`. |
| P2-01 | P2 | UX | UI-009 R, UI-004 R | todas | «Rareza de aparición: Bronce · Consultar variante» no explica qué es cada cosa. Al cambiar de rareza no se marca qué cifra cambia. | Una frase llana («Aparece en Bronce. Así mejora:») y marcar las cifras que cambian. |

### Mi mesa

| Vacía · móvil | Con datos · móvil | Pieza elegida · móvil |
|---|---|---|
| ![](capturas/mesa-vacia__movil.png) | ![](capturas/mesa-con-datos__movil.png) | ![](capturas/mesa-pieza-elegida__movil.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P1-05 | P1 | UI | UI-068 O, UI-059 O | movil, 320, letra 200 % | El tablero no cabe: en 360 px se ven 3-4 de 7 huecos, la carta del borde sale cortada y no hay ninguna pista de que hay más al desplazar de lado. Pasa igual en la build ganadora y en Rutas. | Reducir `--game-slot` en pantallas estrechas para que quepa, o partir el tablero en dos filas. Si se mantiene el desplazamiento, un degradado o unas flechas. `app/juego.css` (`.board-frame`). |
| P1-06 | P1 | UI | UI-068 O | movil | La lista de piezas del mapa de sinergias tiene `max-height:200px`: corta la tercera tarjeta por la mitad, sin pista. | Quitar el tope o enseñar que hay más («Ver todas»). `app/juego.css` (`.graph-pieces`). |
| P1-07 | P1 | UX | UI-006 O, UI-007 O, UI-002 O | todas | Hay dos «Importar» que hacen cosas distintas: el de Mi mesa abre un fichero `.json` y el de Builds pide pegar un código. Para salir hay tres: «Exportar mesa», «Exportar todo» y «Copiar código». | Nombres por objeto y formato («Abrir archivo de mesa», «Pegar código de build»), o un solo sitio para importar. `app/composicion/mesa.js`. |
| P1-08 | P1 | UX | UI-017 O | todas | «Nueva partida» sustituye la mesa y guarda la actual en Builds, pero eso solo lo dice el `title`, que no se ve en móvil. «Usar en mi mesa» sí lo avisa en pantalla. | La misma frase visible junto al botón. `app/composicion/mesa.js`. |
| P2-02 | P2 | UX | UI-039 R, UI-031 R, UI-041 R | movil | La pantalla mide 4.766 px y tiene 8 bloques: tablero, mapa, orden base, baúl, habilidades, build objetivo, notas y tus datos. Enseña «Daño estimado 0 / 0 / 0» aunque no haya datos, y repite dos textos de más de 30 palabras. | Depende de la decisión E. Ya sin esperar: esconder lo vacío y dejar cada aviso en una frase. |
| P2-03 | P2 | UX | UI-014 R, UI-034 o | movil | Con una pieza elegida salen 7 acciones a la vez, y «Probar posición» compite con las flechas ‹ ›. | Separar «mover» de «comparar». |
| P2-04 | P2 | UX | UI-011 R | movil | Al cargar una build sin día ni nivel, esos campos quedan en «–», mientras que la mesa vacía usa otro valor por defecto. No hay una forma clara de dejarlos vacíos. | Una forma explícita de «sin dato». |
| P2-05 | P2 | UX | UI-041 R | — | «Borrar datos» pide confirmación con un aviso nativo de unas 35 palabras, y al cancelar no se ve ninguna respuesta. | Texto de una frase y un aviso de «No se ha borrado nada». `app/composicion/inicio.js:45`. |
| P3-02 | P3 | UX | UI-032 O (NO VERIFICADO) | mesa | «Borrar datos» es un enlace rojo sin borde junto a «Exportar todo», que sí tiene borde. | Mismo aspecto de botón, con estilo de peligro. |

### Avisos (en todas las pantallas)

| El aviso tapa el tablero recién cargado |
|---|
| ![](recorridos/cargar-codigo-y-probar-posicion/05-toque.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P1-09 | P1 | UX | ACC-013 O, UI-070 O | todas | Los **errores** salen en el mismo aviso que las confirmaciones, se borran solos a los 4,3 s y aparecen lejos del campo que los causó. | Que los errores se queden junto a su control hasta que se corrijan. Las confirmaciones pueden irse solas porque el resultado se ve. `app/composicion/entorno.js:34,100-109`. |
| P1-10 | P1 | UI | UI-059 O | movil | El aviso «Mesa cargada.» aparece abajo, encima del tablero, y tapa los nombres de las cartas que se acaban de cargar. | Ponerlo arriba, bajo la cabecera, o donde no tape lo que acaba de cambiar. `app/estilos.css` (`.toast`). |

### Builds y build ganadora

| Builds · móvil | Ganadora · móvil | Ganadora · escritorio |
|---|---|---|
| ![](capturas/builds__movil.png) | ![](capturas/build-ganadora__movil.png) | ![](capturas/build-ganadora__escritorio.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P2-06 | P2 | UX | UI-035 R, UI-034 o | todas | La sinergia se explica con rótulos internos («Destino de vuelo posible», «Prisa · destino posible», «Empate nominal», «Orden base de activación») y la pieza elegida no se marca en el tablero. Es la tarea que más te importa. | Hablar con las preguntas del jugador («¿Qué le da fuerza a esta carta?») y marcar en el tablero las piezas conectadas. El PR #16 (flechas) y la tarea T03 (leyenda) van en esta dirección. |
| P2-07 | P2 | UI | UI-061 R | escritorio | El párrafo de la estimación ocupa unos 1.130 px de ancho: más de 75 caracteres por línea. | `max-width:70ch`. |

### Rutas

| Móvil |
|---|
| ![](capturas/rutas__movil.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P2-08 | P2 | UX | UI-003 R, UI-008 R | todas | Rutas, y el bloque «¿Quieres una guía durante la partida?» de Mi mesa, son ayuda **durante** la partida. Eso choca con tu decisión de producto. | Decisión B. No se arregla con textos (UI-025). |

### Parches

| Móvil |
|---|
| ![](capturas/parches__movil.png) |

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P2-09 | P2 | UX | UI-043 R, UI-044 R | todas | Los títulos están en inglés («Patch 20.2: Hotfix») y no dicen qué cambia. «Notas de Tempo en Steam» no explica qué es «Tempo». | Explicar «Tempo». Decir qué cambia en cada parche requiere datos que hoy no hay (decisión F). |

### Toda la web

| Id | Gravedad | UI/UX | Regla | Condición | Qué pasa | Arreglo |
|---|---|---|---|---|---|---|
| P3-03 | P3 | UI | — | Lighthouse | El rendimiento es de 54-55: `app/aplicacion.js` pesa 2,9 MB porque incluye los datos, y hay 2 MB de imágenes en la portada. | Cargar los datos aparte y en diferido, y dar a las imágenes su tamaño de uso. |
| P3-04 | P3 | UI | — | Lighthouse | La consola da un 404 porque no hay favicon declarado (buenas prácticas 92). | `<link rel="icon">` en `index.html`. |

### Falsos positivos descartados

- **Ilustraciones «deformadas»** (detector y Lighthouse `image-aspect-ratio`, unas 25 por pantalla). El juego guarda el arte como texturas de cara normalizadas, casi todas cuadradas, y la web las proyecta sobre el marco de la carta. El PR #6 lo decidió así y tiene una regresión por píxeles; en la captura de escritorio se ven con su proporción real. No es UI-058.
- **«Textos cortados»** como «Quemadura 4». Es `.board-effect-description`, un texto solo para lectores de pantalla recortado a 1 px.
- **Solapes en la ficha.** Es la ventana de diálogo encima de la página.
- **Solapes «Ver ficha de…» sobre las cartas** de la mesa, la build ganadora y Rutas. Es la capa pulsable de la propia carta.
- **Radios de héroe de 16×16 px.** Están dentro de su `<label>`, que es la zona pulsable y mide unos 55×36 px.
- **Nombres como «3SC4R4B4J0-AZL».** Son los nombres oficiales de los robots de Dooley en el juego.

## Qué mirar en tu móvil

- **El tablero:** si deslizarlo de lado te resulta natural o se te olvida que hay más huecos.
- **La letra real del sistema** con la que usas el móvil: aquí solo se simuló al 200 %.
- **La primera carga con datos móviles:** si los 16 s del móvil lento simulado se notan de verdad desde GitHub Pages.
- **El diálogo nativo de «Borrar datos»:** cómo se ve en tu navegador.

## Decisiones para Jorge

Salen de tu decisión del 11-dic («la web es para analizar después de jugar; nada de ayuda en partida»). No son arreglos: cambian qué es la web.

- **A. La pantalla de inicio.** Hoy es el Catálogo. Para analizar después de jugar, podría empezar por tus partidas y las builds ganadoras.
- **B. Rutas.** Puede quedarse como estudio de una ruta ya jugada, esconderse o quitarse. Hoy está en la barra principal y en Mi mesa («¿Quieres una guía durante la partida?»).
- **C. «Las builds que me han ganado».** La web enseña tus builds ganadoras, no las de los rivales que te ganaron. Ese dato y esa pantalla no existen.
- **D. «Por qué perdí».** No hay ninguna pantalla que compare tu mesa con la del rival.
- **E. Mi mesa como cuaderno de análisis.** Hoy mezcla editor, estimación de daño, baúl, ruta y datos. Hay que decidir qué es después de la partida; probablemente, con menos bloques.
- **F. Parches.** Decir «qué cambió en las cartas que uso» exige datos que hoy no se guardan.
- **G. Idioma de los nombres.** Castellano primero y el inglés como alias, o al revés, para quien juega en inglés.

Encaja con lo que dijiste («no entiendo nada, está lejos»): antes de rehacer Mi mesa y la portada conviene una **maqueta de una pantalla**, empezando por «estudiar una build».

## Plan

Cada encargo es un PR. Todos tocan `app/aplicacion.js`, que se genera, así que van **en cadena**, uno detrás de otro. Los encargos de la tanda 2 esperan tus decisiones.

### Tanda 1 · Reglas obligatorias que no dependen de decisiones

**E-01 · Avisos y errores** (P1-09, P1-10, P2-05)
- ARREGLAR: los errores se quedan junto a su control hasta que se corrijan.
- ARREGLAR: el aviso de confirmación no tapa lo que acaba de cambiar.
- ARREGLAR: «Borrar datos» se confirma con una frase y, al cancelar, se ve que no se ha borrado nada.
- Ficheros: `app/composicion/entorno.js`, `inicio.js` y `app/estilos.css`.
- Depende de: —.

**E-02 · Nombres que dicen lo que hacen** (P1-02, P1-03, P1-04, P1-07, P1-08)
- UNIFICAR: un solo nombre por acción, «Importar» y «Exportar» por objeto y formato.
- ARREGLAR: el nombre en castellano primero en la ficha.
- ARREGLAR: los nombres accesibles empiezan por el texto visible.
- DOCUMENTAR en pantalla: la consecuencia de «Nueva partida».
- ARREGLAR: el buscador con al menos 24 px de alto.
- Ficheros: `app/composicion/catalogo.js`, `fichas.js`, `mesa.js`, `rutas-vista.js` y `app/estilos.css`.
- Depende de: E-01.

**E-03 · El tablero y el mapa se ven enteros en el móvil** (P1-05, P1-06)
- ARREGLAR: el tablero cabe o avisa de que hay más.
- ARREGLAR: la lista del mapa no se corta.
- Ficheros: `app/juego.css` y `app/composicion/mesa.js`.
- Depende de: E-02 y de **T01 (PR #16)**, que toca los mismos ficheros.

### Tanda 2 · Cuando decidas A, B y E

**E-04 · Maqueta de «estudiar una build»**, sin código de la app
- Una pantalla dibujada desde las preguntas del jugador, para que la veas antes de programar nada.
- Recoge P2-01, P2-03, P2-06 y la portada (P1-01).

**E-05 · Rehacer la pantalla elegida** según la maqueta aprobada (P2-02, P2-04, P2-07 y lo que salga de B).

### Al final

**E-06 · Red de seguridad visual**
- Capturas de referencia de las pantallas principales a 360 px y 1280 px, comparadas por píxeles en la suite de Chromium (`tools/tests/navegador.py`), como la regresión del PR #6.
- axe-core en esas mismas pruebas, que falle con cualquier regla rota nueva.
- Depende de: el último encargo fusionado.

Los encargos entran en el tablero (issue #18) como T05 en adelante cuando des el OK.

## Resultado

Se completa al cerrar la auditoría: el antes y el después de cada arreglo, lo que quede pendiente y lo que hayas decidido.
