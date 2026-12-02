Este proyecto sigue el manual de estilo del plugin «biblia». Consulta el registro de conceptos en `docs/conceptos/REGISTRO.md` antes de crear cualquier concepto, módulo o dato.

<!-- biblia:inicio (lo mantiene /biblia:arrancar; no editar a mano) -->
## Manual de estilo (plugin «biblia») · obligatorio
- Este proyecto CUMPLE el manual de estilo de Jorge: no es una guía, se comprueba.
- Antes de tocar código o pantallas, carga la skill de su ámbito (`biblia:arquitectura`, `biblia:codigo`, `biblia:pantallas`, `biblia:seguridad`…) y di qué reglas obligatorias aplican. En Codex, usa `$biblia:arquitectura` y los nombres equivalentes. Si el plugin no está disponible, para e informa de ello.
- Registro de conceptos: `docs/conceptos/REGISTRO.md`. Ningún concepto, módulo, tabla o dato nuevo sin mirarlo; nada se guarda ni se calcula en dos sitios.
- Un concepto nunca importa a otro. `docs/sincronizaciones/` especifica las reglas entre conceptos y `app/sincronizaciones/` las ejecuta. Nada de secretos en el repositorio. `node .github/biblia/comprobar.cjs arquitectura,seguridad` debe pasar sin errores nuevos.
- Antes de crear el PR, ejecuta `/biblia:revisar` (`$biblia:revisar` en Codex) y deja el commit de revisión. El check `biblia / manual` de GitHub lo exige en cada PR.
<!-- biblia:fin -->

### Límite de la comprobación en este proyecto

Los módulos fuente se separan por concepto y `app/aplicacion.js` se genera a partir de ellos. El comprobador oficial verifica arquitectura y controles básicos de seguridad. La revisión manual abarca también el comportamiento, las sincronizaciones, la accesibilidad y la persistencia. El informe histórico `docs/arquitectura/DEUDAS-BIBLIAS-2.0.md` se conserva. El estado y plan de la revisión manual están en `docs/auditoria/AUDITORIA-2026-12-01.md`.

La versión de referencia es Biblia 3.2.0. Si el descubrimiento de skills apunta a una versión anterior inexistente, verifica el manifiesto de la instalación activa y carga el manual de esa versión. Si no se puede leer, para e informa de ello.
