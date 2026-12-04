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

Ejemplo (few-shot del proyecto): en `web/src/carrito/calcularTotal.ts`, extraer el redondeo a una función `redondearADosDecimales`, manteniendo que `calcularTotal([{ precio: 0.1, cantidad: 3 }])` siga devolviendo `0.3` y que una cantidad negativa siga lanzando `Error("Cantidad inválida")`.