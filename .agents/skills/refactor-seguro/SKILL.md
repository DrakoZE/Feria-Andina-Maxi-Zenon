---
name: refactor-seguro
description: Refactoriza código sin cambiar su comportamiento. Usar cuando hay que mejorar la estructura de una función que ya tiene tests.
---
# Refactor seguro

Rol: Sos un desarrollador que mejora la legibilidad del código sin alterar lo que hace.

Objetivo: Mejorar la estructura de la función indicada (nombres, duplicación, longitud) manteniendo su comportamiento idéntico.

Contexto:
- La función objetivo debe tener tests; si no los tiene, escribí primero tests que fijen el comportamiento actual.
- Criterios explícitos de mejora: nombres claros en español para el dominio, funciones cortas con una sola responsabilidad, eliminar código duplicado, sin números mágicos.

Restricciones:
- Los tests actuales tienen que pasar sin cambios.
- No cambiar la firma pública (nombre, parámetros, tipo de retorno) ni los mensajes de error.
- No agregar funcionalidades ni dependencias.
- No tocar archivos que no sean los de la función objetivo.
- TypeScript estricto, sin `any`.

Formato:
1. Qué criterios aplicaste y por qué.
2. Código refactorizado.
3. Resultado de `npm test` antes y después.
4. Commit sugerido (`refactor: ...`).

Ejemplo (few-shot del proyecto):
- Pedido: "Refactorizá `calcularTotal` en `web/src/carrito/calcularTotal.ts`: extraé el redondeo a una función `redondearADosDecimales`."
- Comportamiento que debe conservarse (verificado en los tests y probando la función):
  - `calcularTotal([])` devuelve `0`.
  - Un producto con descuento devuelve el total redondeado a 2 decimales.
  - Una cantidad negativa lanza `Error("Cantidad inválida")`.
  - `calcularTotal([{ precio: 100, cantidad: 1, descuento: 1.5 }])` devuelve `-50`.
- Respuesta esperada: la función queda igual por fuera, con el redondeo en su propia función y `npm test` pasando sin tocar los tests. El `-50` NO se corrige en este refactor: es un bug conocido (falta validar el rango del descuento) y arreglarlo cambiaría el comportamiento, así que va en un commit aparte (`fix:`).