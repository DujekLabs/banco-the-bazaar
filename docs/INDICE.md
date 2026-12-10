# Banco de The Bazaar · Índice del conocimiento

Este índice es la puerta de entrada a la documentación del proyecto: dice qué hay y dónde está cada cosa. **No copia nada**, solo enlaza la fuente de cada tema (PRO-070). Quien añada, mueva o retire un documento actualiza su línea aquí, en el mismo PR.

**Estados:**
- **vigente:** decidido y en uso;
- **histórico:** se conserva como registro y no describe el estado actual;
- **pendiente:** falta escribirlo o decidirlo.

Tablero de tareas: [issue #18](https://github.com/DujekLabs/banco-the-bazaar/issues/18). Instrucciones para los agentes: [AGENTS.md](../AGENTS.md).

## 1. Producto

| Documento | Estado |
|---|---|
| [README](../README.md): qué es el Banco, cómo se usa y cómo se actualizan los datos | vigente |
| [Web publicada](https://dujeklabs.github.io/banco-the-bazaar/) (GitHub Pages desde `main`) | vigente |

## 2. Datos y conceptos

| Documento | Estado |
|---|---|
| [Registro de conceptos](conceptos/REGISTRO.md): cada concepto, su propósito y sus datos | vigente |
| [Especificaciones de los conceptos](conceptos/) (una por concepto) | vigente |
| [Sincronizaciones](sincronizaciones/): reglas «cuando… donde… entonces…» entre conceptos | vigente |
| [Colecciones del Banco](../banco/colecciones.json): qué catálogos de cartas forman el lote | vigente |

## 3. App y técnica

| Documento | Estado |
|---|---|
| [README · Actualizar los datos de la web](../README.md#actualizar-los-datos-de-la-web): importar, ensamblar y generar la edición portátil | vigente |
| [README · Inventario de dependencias](../README.md#inventario-de-dependencias-de-desarrollo) | vigente |
| [Configuración de la biblia](../.biblia.json): qué carpeta es cada concepto | vigente |

## 4. Auditorías y arquitectura

| Documento | Estado |
|---|---|
| [Auditoría del 1 de diciembre de 2026](auditoria/AUDITORIA-2026-12-01.md) y sus [encargos E-01 a E-05](auditoria/encargos/), fusionados en el PR #5 | histórico |
| [Arranque con Biblias 2.0: deudas](arquitectura/DEUDAS-BIBLIAS-2.0.md) y [su cierre](arquitectura/CIERRE-BIBLIAS-2.0.md) | histórico |
| [Mejora de Rutas del 30 de noviembre de 2026](arquitectura/MEJORA-RUTAS-2026-11-30.md) | histórico |

## 5. Gestión

| Documento | Estado |
|---|---|
| [Tablero](https://github.com/DujekLabs/banco-the-bazaar/issues/18): tareas, quién las lleva y en qué estado están | vigente |
| Decisiones y estado para retomar | pendiente: Jorge eligió no tenerlos por ahora (11-dic-2026) |
