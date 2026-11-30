# Leer las relaciones de la disposición actual

[Partida](../conceptos/partida.md) · [Lectura de mesa](../conceptos/lectura-de-mesa.md)

| Cuando | Donde | Entonces |
|---|---|---|
| Se presenta una composición o se vuelve a dibujar después de mover una pieza, cambiar su variante o cambiar un hueco. | Hay una mesa con héroe, posiciones, tamaños y temperaturas anotadas. | La vista calcula vecinos por contacto, estados efectivos, relaciones reconocidas y grupos de tiempos base. El editor y la vista de builds reutilizan la misma lectura. |

En Jules es suficiente que un objeto mediano cubra un hueco enfriado. Un Refrigerador enfriado transmite frío a sus vecinos, mientras una Parrilla calienta a los suyos sin requerir temperatura previa. La marca «?» queda como dato incierto y no propaga estados. Corresponde al patrón CAT-S12.

Implementación en [lectura.js](../../app/lectura.js), presentada por [mesa.js](../../app/mesa.js).
