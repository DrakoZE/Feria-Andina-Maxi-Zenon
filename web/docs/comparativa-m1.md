# Comparativa M1 · calcularTotal

## Herramientas usadas
- Herramienta A: Github Copilot
- Herramienta B: Antigravity

## Comparación
| Criterio | Herramienta A | Herramienta B |
|---|---|---|
| Tiempo hasta una versión aceptable | 33 segundos (respuesta de la herramienta) | 42 segundos (respuesta de la herramienta) |
| Correcciones necesarias | Agregué package.json e instalé Vitest en su rama (no estaban en el punto de partida) | Ninguna; partió de main con Vitest ya instalado, por eso no es comparable con A |
| Tests (¿pasan? ¿cubren casos borde?) | 3/3 pasan: vacío, descuento, negativa | 4/4 pasan: vacío, descuento, decimales, negativa (1 test extra no pedido) | 
| Fidelidad a AGENTS.md | Alta: TypeScript tipado, nombres del dominio en español y ninguna dependencia añadida antes de solicitar permiso | Alta: TS estricto sin `any`, nombres en español |

## Qué acepté, qué corregí y por qué (Herramienta A)
Acepté el cálculo con descuento opcional (por defecto, 0), el redondeo del total a dos decimales y el error exacto para cantidades negativas. Después agregué `package.json` e instalé Vitest porque el repositorio no tenía configuración para correr las pruebas.
Herramienta B: acepté `ItemCarrito`, el redondeo con `Number.EPSILON` y los 4 tests con Vitest; no hizo falta corregir ni instalar nada.

## Un caso borde que el prompt no contemplaba

**Caso:** `descuento: 1.5`. El enunciado dice que el descuento va de 0 a 1, pero no pide validarlo.
Probé `calcularTotal([{ precio: 100, cantidad: 1, descuento: 1.5 }])` en las dos ramas.

- Herramienta A (Copilot): devolvió `-50`.
- Herramienta B (Antigravity): devolvió `-50`.

Ninguna de las dos validó el rango del descuento: con 1.5 el cálculo es 100 × (1 − 1.5) = −50, un total negativo que no tiene sentido en un carrito.

**Qué corregiría:** lanzar un error (por ejemplo `"Descuento inválido"`) cuando el descuento sea menor que 0 o mayor que 1, y agregar un test que lo cubra. No lo implementé porque la consigna pedía usar exactamente el mismo prompt en las dos herramientas.

## Para qué tarea usaría cada herramienta
- Herramienta A: implementar una función pequeña con requisitos claros y pruebas enfocadas.
- Herramienta B: tareas de varios pasos, porque ejecutó los tests por su cuenta y verificó el resultado sin que yo se lo pidiera.

## Evidencia: salida de npm test

    Copilot
    Debugger attached.
     ✓ src/carrito/calcularTotal.test.ts (3 tests) 5ms
     ✓ calcularTotal (3)
     ✓ devuelve cero para un carrito vacío 2ms
     ✓ aplica el descuento al producto y redondea el total 0ms
     ✓ lanza un error si alguna cantidad es negativa 1ms

    Test Files  1 passed (1)
        Tests  3 passed (3)
    Start at  17:00:21
    Duration  483ms (transform 52%, import 32%, worker 9%, tests 7%) 
    
    Antigravity
    Debugger attached.
     ✓ src/carrito/calcularTotal.test.ts (4 tests) 6ms
     ✓ calcularTotal (4)
     ✓ devuelve 0 para un carrito vacío 2ms
     ✓ calcula el total de un producto con descuento redondeado a 2 decimales 0ms
     ✓ redondea correctamente a 2 decimales con precios y descuentos decimales 0ms
     ✓ lanza un error si alguna cantidad es negativa 1ms

    Test Files  1 passed (1)
        Tests  4 passed (4)
    Start at  17:01:00
    Duration  512ms (transform 50%, import 33%, worker 9%, tests 7%) 