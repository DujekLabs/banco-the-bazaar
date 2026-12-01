# Preparar la consulta a partir del banco

[Banco de cartas](../conceptos/banco-de-cartas.md) · [Consulta del catálogo](../conceptos/consulta-del-catalogo.md)

| Cuando | Donde | Entonces |
|---|---|---|
| Se ejecuta la preparación después de actualizar el JSON normalizado. | Cada carta referencia una ilustración que existe y cada efecto puede emparejarse con su índice. | El generador escribe la proyección web. Al abrirla, el catálogo construye un índice por carta para la búsqueda, la clasificación y los filtros. |

Si cambian los hashes que forman la versión, se archiva el JS anterior antes de escribir el nuevo. La versión web resulta de esos hashes. El HTML autónomo es una salida opcional del mismo proceso. El CSV no se regenera en este paso.

Implementación en [preparar_web.py](../../tools/preparar_web.py) y [consulta.cjs](../../app/conceptos/consulta.cjs).
