Este proyecto sigue el manual de estilo del plugin «biblia». Consulta el registro de conceptos en `docs/conceptos/REGISTRO.md` antes de crear cualquier concepto, módulo o dato.

<!-- biblia:inicio (lo mantiene /biblia:arrancar; no editar a mano) -->
## Manual de estilo (plugin «biblia») · obligatorio
- Este proyecto CUMPLE el manual de estilo de Jorge: no es una guía, se comprueba.
- Antes de tocar código o pantallas, carga la skill de su ámbito (Claude: `biblia:arquitectura`, `biblia:codigo`, `biblia:pantallas`, `biblia:seguridad`…; Codex: `$biblia:arquitectura`…) y di qué reglas obligatorias aplican. Si el plugin no está disponible, PARA y dilo: no sigas sin él.
- Registro de conceptos: `docs/conceptos/REGISTRO.md`. Ningún concepto, módulo, tabla o dato nuevo sin mirarlo; nada se guarda ni se calcula en dos sitios.
- Un concepto nunca importa a otro: lo que los une va en las sincronizaciones (`docs/sincronizaciones/` las especifica y `app/sincronizaciones/` las ejecuta). Nada de secretos en el repositorio. `node .github/biblia/comprobar.cjs arquitectura,seguridad` debe pasar sin errores nuevos.
- Nada se entrega sin revisión: el PR se abre al empezar y, como último paso, `/biblia:revisar` (Codex: `$biblia:revisar`), que audita el trabajo y deja el commit de revisión. Sin él no se puede marcar el PR como listo ni fusionarlo, y el check «biblia» de GitHub lo exige en cada PR.
<!-- biblia:fin -->

### Límite de la comprobación en este proyecto

Los módulos fuente se separan por concepto y `app/aplicacion.js` se genera a partir de ellos. El comprobador oficial verifica arquitectura y controles básicos de seguridad. La revisión manual abarca también el comportamiento, las sincronizaciones, la accesibilidad y la persistencia. El informe histórico `docs/arquitectura/DEUDAS-BIBLIAS-2.0.md` se conserva. El estado y plan de la revisión manual están en `docs/auditoria/AUDITORIA-2026-12-01.md`.

La versión de referencia es Biblia 3.8.0. Si el descubrimiento de skills apunta a una versión anterior inexistente, verifica el manifiesto de la instalación activa y carga el manual de esa versión. Si no se puede leer, para e informa de ello.
