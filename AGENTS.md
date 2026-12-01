Este proyecto sigue el manual de estilo del plugin «biblias». El registro de conceptos está en docs/conceptos/REGISTRO.md: consúltalo antes de crear cualquier concepto, módulo o dato.

<!-- biblias:inicio (lo mantiene /biblias:arrancar; no editar a mano) -->
## Manual de estilo (plugin «biblias») · obligatorio
- Este proyecto CUMPLE el manual de estilo de Jorge: no es una guía, se comprueba.
- Antes de tocar código o pantallas, carga la skill de su ámbito (Claude: `biblias:arquitectura`, `biblias:codigo`, `biblias:pantallas`, `biblias:seguridad`…; Codex: `$biblias:arquitectura`…) y di qué reglas obligatorias aplican. Si el plugin no está disponible, PARA y dilo: no sigas sin él.
- Registro de conceptos: `docs/conceptos/REGISTRO.md`. Ningún concepto, módulo, tabla o dato nuevo sin mirarlo; nada se guarda ni se calcula en dos sitios.
- Un concepto nunca importa a otro: lo que los une va en las sincronizaciones (`docs/sincronizaciones/` especifica las reglas y `app/sincronizaciones/` las ejecuta). Nada de secretos en el repositorio. `node .github/biblias/comprobar.cjs arquitectura,seguridad` debe pasar sin errores nuevos.
- Nada se publica sin revisión: antes de crear el PR, `/biblias:revisar` (Codex: `$biblias:revisar`), que deja el commit de revisión. El check «biblias» de GitHub lo exige en cada PR, se cree como se cree.
<!-- biblias:fin -->

### Límite de la comprobación en este proyecto

Los módulos fuente se separan por concepto; `app/aplicacion.js` es un ensamblado generado, no una segunda implementación. El comprobador oficial 2.3 verifica arquitectura y controles básicos de seguridad, pero no sustituye la revisión funcional, de sincronizaciones, accesibilidad ni persistencia. El informe histórico `docs/arquitectura/DEUDAS-BIBLIAS-2.0.md` se conserva; el estado y plan actuales están en `docs/auditoria/AUDITORIA-2026-12-01.md`. Un resultado automático verde no significa que se hayan saldado todos los hallazgos manuales.

Versión de referencia: Biblias 2.3.0. Si el descubrimiento de skills apunta a una versión anterior inexistente, verifica el manifiesto de la instalación activa y carga el manual de esa versión; si no se puede leer, no continúes sin informar de ello.
