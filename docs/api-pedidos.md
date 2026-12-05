# API de pedidos · Feria Andina

## 1. Modelo de datos

1. Entidad: cooperativa

| Columna | Tipo | Restricciones |
| --- | --- | --- |
| `id` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `nombre` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` |
| `descripcion` | `TEXT` | Opcional (`NULL`) |
| `localidad` | `VARCHAR(120)` | `NOT NULL` |
| `provincia` | `VARCHAR(100)` | `NOT NULL` |
| `activa` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

2. Entidad: producto

| Columna | Tipo | Restricciones |
| --- | --- | --- |
| `id` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `cooperativa_id` | `BIGINT` | `NOT NULL`, `FOREIGN KEY REFERENCES cooperativa(id) ON DELETE RESTRICT` |
| `sku` | `VARCHAR(64)` | `NOT NULL`, `UNIQUE` |
| `nombre` | `VARCHAR(150)` | `NOT NULL` |
| `descripcion` | `TEXT` | Opcional (`NULL`) |
| `precio` | `NUMERIC(12, 2)` | `NOT NULL`, `CHECK (precio >= 0)` |
| `stock` | `INTEGER` | `NOT NULL`, `DEFAULT 0`, `CHECK (stock >= 0)` |
| `unidad_medida` | `VARCHAR(30)` | `NOT NULL` |
| `activo` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

3. Entidad: pedido

| Columna | Tipo | Restricciones |
| --- | --- | --- |
| `id` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `codigo` | `VARCHAR(30)` | `NOT NULL`, `UNIQUE` (generado vía secuencia dedicada de PostgreSQL con `nextval`) |
| `estado` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'pendiente'`, `CHECK (estado IN ('pendiente', 'confirmado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'))` |
| `total` | `NUMERIC(12, 2)` | `NOT NULL`, `CHECK (total >= 0)` |
| `observaciones` | `TEXT` | Opcional (`NULL`) |
| `creado_en` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |
| `actualizado_en` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` |

Estados posibles de pedido.estado

| Estado | Descripción |
| --- | --- |
| `pendiente` | Pedido registrado, pendiente de confirmación |
| `confirmado` | Pedido aceptado y con disponibilidad validada |
| `en_preparacion` | Productos en preparación/embalaje |
| `enviado` | Pedido despachado y en tránsito |
| `entregado` | Pedido recibido en destino (estado final) |
| `cancelado` | Pedido anulado antes de completarse (estado final) |

4. Entidad: detalle_pedido

| Columna | Tipo | Restricciones |
| --- | --- | --- |
| `id` | `BIGINT GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `pedido_id` | `BIGINT` | `NOT NULL`, `FOREIGN KEY REFERENCES pedido(id) ON DELETE CASCADE` |
| `producto_id` | `BIGINT` | `NOT NULL`, `FOREIGN KEY REFERENCES producto(id) ON DELETE RESTRICT` |
| `cantidad` | `INTEGER` | `NOT NULL`, `CHECK (cantidad > 0)` |
| `precio_unitario` | `NUMERIC(12, 2)` | `NOT NULL`, `CHECK (precio_unitario >= 0)` |
| `descuento` | `NUMERIC(3, 2)` | `NOT NULL`, `DEFAULT 0`, `CHECK (descuento BETWEEN 0 AND 1)` |
| `subtotal` | `NUMERIC(12, 2)` | `NOT NULL`, `GENERATED ALWAYS AS (cantidad * precio_unitario * (1 - descuento)) STORED` |

Resumen de relaciones

| Relación | Cardinalidad | Clave foránea / Tabla intermedia | Política de borrado y notas |
| --- | --- | --- | --- |
| `cooperativa` — `producto` | `1:N` | `producto.cooperativa_id` → `cooperativa.id` | `ON DELETE RESTRICT`; impide borrar cooperativas con productos asociados |
| `pedido` — `producto` | `N:M` | Tabla intermedia `detalle_pedido` | Resuelve los múltiples productos y cantidades de cada pedido |
| `pedido` — `detalle_pedido` | `1:N` | `detalle_pedido.pedido_id` → `pedido.id` | `ON DELETE CASCADE`; al eliminar un pedido se eliminan sus líneas |
| `producto` — `detalle_pedido` | `1:N` | `detalle_pedido.producto_id` → `producto.id` | `ON DELETE RESTRICT`; protege el historial (`precio_unitario` congela el precio al momento de la compra) |

## 2. Contrato de endpoints

1. Crear un pedido
Request
Método: POST
Ruta: /pedidos
Body (tipos):
observaciones: string | null (opcional; corresponde a pedido.observaciones. Si es `undefined`, `null` o un string que al aplicar `.trim()` queda vacío, se guarda como `NULL`; si es otro tipo como número, objeto, array o booleano, responde 400)
detalles: array (obligatorio, mínimo 1 elemento; corresponde a filas de detalle_pedido)
producto_id: number (entero positivo, obligatorio)
cantidad: number (entero > 0, obligatorio)
descuento: number (opcional, DEFAULT 0, rango 0 a 1 inclusive, máximo 2 decimales)

Los campos codigo, estado, total, precio_unitario y subtotal no se envían en el request: el servicio genera `codigo` usando una secuencia dedicada en PostgreSQL (`nextval`) dentro de la transacción para garantizar unicidad bajo concurrencia (nunca `COUNT(*) + 1`), asigna `estado = "pendiente"`, obtiene `precio_unitario` desde `producto.precio`, persiste los detalles para que PostgreSQL calcule y redondee cada `subtotal` (`NUMERIC(12, 2)`) y calcula `pedido.total` sumando esos `subtotal` en PostgreSQL (evitando errores de punto flotante en JavaScript). Además, el stock de cada producto se descuenta al crear el pedido dentro de la misma transacción.

json
{
  "observaciones": "Entregar por la tarde",
  "detalles": [
    {
      "producto_id": 12,
      "cantidad": 2,
      "descuento": 0.1
    },
    {
      "producto_id": 18,
      "cantidad": 1
    }
  ]
}
Respuesta exitosa
Código: 201 Created
json
{
  "id": 101,
  "codigo": "FA-2026-0101",
  "estado": "pendiente",
  "total": 4300.00,
  "observaciones": "Entregar por la tarde",
  "creado_en": "2026-12-04T18:15:00.000Z",
  "actualizado_en": "2026-12-04T18:15:00.000Z",
  "detalles": [
    {
      "id": 201,
      "pedido_id": 101,
      "producto_id": 12,
      "cantidad": 2,
      "precio_unitario": 1500.00,
      "descuento": 0.10,
      "subtotal": 2700.00
    },
    {
      "id": 202,
      "pedido_id": 101,
      "producto_id": 18,
      "cantidad": 1,
      "precio_unitario": 1600.00,
      "descuento": 0.00,
      "subtotal": 1600.00
    }
  ]
}
Errores
Código: 400 Bad Request — detalles faltante o vacío:
json
{
  "error": "El pedido debe incluir al menos un detalle"
}
Código: 400 Bad Request — producto duplicado en el detalle del pedido (UNIQUE (pedido_id, producto_id)):
json
{
  "error": "Producto duplicado en el detalle del pedido"
}
Código: 400 Bad Request — descuento inválido (fuera del rango 0 a 1, no numérico o con más de 2 decimales):
json
{
  "error": "Descuento inválido"
}
Código: 400 Bad Request — cantidad inválida (cuando algún detalle tiene cantidad negativa, cero o decimal):
json
{
  "error": "Cantidad inválida"
}
Código: 400 Bad Request — datos de entrada inválidos (observaciones tiene un tipo distinto de string, null o undefined —como número, objeto, array o booleano— o algún producto_id no es un entero positivo):
json
{
  "error": "Datos de entrada inválidos"
}
Código: 404 Not Found — cuando algún producto_id no existe:
json
{
  "error": "Producto no encontrado"
}
Código: 409 Conflict — cuando el producto (o su cooperativa) está inactivo o no hay stock suficiente:
json
{
  "error": "Producto inactivo"
}
json
{
  "error": "Stock insuficiente"
}
Código: 500 Internal Server Error — fallo inesperado de servidor o base de datos:
json
{
  "error": "Error interno del servidor"
}
2. Consultar un pedido
Request
Método: GET
Ruta: /pedidos/:id
Parámetro de ruta:
id: number (entero positivo; corresponde a pedido.id)
Body: ninguno (petición sin cuerpo)
Respuesta exitosa
Código: 200 OK
json
{
  "id": 101,
  "codigo": "FA-2026-0101",
  "estado": "confirmado",
  "total": 4300.00,
  "observaciones": "Entregar por la tarde",
  "creado_en": "2026-12-04T18:15:00.000Z",
  "actualizado_en": "2026-12-04T18:20:00.000Z",
  "detalles": [
    {
      "id": 201,
      "pedido_id": 101,
      "producto_id": 12,
      "cantidad": 2,
      "precio_unitario": 1500.00,
      "descuento": 0.10,
      "subtotal": 2700.00
    },
    {
      "id": 202,
      "pedido_id": 101,
      "producto_id": 18,
      "cantidad": 1,
      "precio_unitario": 1600.00,
      "descuento": 0.00,
      "subtotal": 1600.00
    }
  ]
}
Errores
Código: 400 Bad Request — cuando :id no es un entero positivo válido:
json
{
  "error": "Identificador de pedido inválido"
}
Código: 404 Not Found — cuando no existe un pedido con ese id:
json
{
  "error": "Pedido no encontrado"
}
Código: 500 Internal Server Error — fallo inesperado de servidor o base de datos:
json
{
  "error": "Error interno del servidor"
}
3. Cambiar el estado de un pedido
Request
Método: PATCH
Ruta: /pedidos/:id/estado
Parámetro de ruta:
id: number (entero positivo; corresponde a pedido.id)
Body (tipos):
estado: string (obligatorio; debe ser uno de 'pendiente', 'confirmado', 'en_preparacion', 'enviado', 'entregado', 'cancelado')

Transiciones permitidas:

pendiente → confirmado | cancelado
confirmado → en_preparacion | cancelado
en_preparacion → enviado
enviado → entregado

(Los estados entregado y cancelado son finales. Repetir el mismo estado actual del pedido no está permitido y responde 409 Conflict.)

json
{
  "estado": "confirmado"
}
Respuesta exitosa
Código: 200 OK

Este endpoint no devuelve detalles porque la operación actualiza únicamente el estado del recurso pedido sin modificar sus ítems en detalle_pedido (para obtener el pedido completo con sus detalles se consulta GET /pedidos/:id).

json
{
  "id": 101,
  "codigo": "FA-2026-0101",
  "estado": "confirmado",
  "total": 4300.00,
  "observaciones": "Entregar por la tarde",
  "creado_en": "2026-12-04T18:15:00.000Z",
  "actualizado_en": "2026-12-04T18:20:00.000Z"
}
Errores
Código: 400 Bad Request — cuando :id no es válido, falta estado o no pertenece a los valores permitidos:
json
{
  "error": "Identificador de pedido inválido"
}
json
{
  "error": "Estado inválido"
}
Código: 404 Not Found — cuando no existe un pedido con ese id:
json
{
  "error": "Pedido no encontrado"
}
Código: 409 Conflict — cuando se intenta una transición fuera de las permitidas (incluyendo repetir el mismo estado actual o intentar cambiar un pedido en estado final entregado o cancelado):
json
{
  "error": "Transición de estado no permitida"
}
Código: 500 Internal Server Error — fallo inesperado de servidor o base de datos:
json
{
  "error": "Error interno del servidor"
}

## 3. Estructura en Express

api/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   └── db.ts
│   ├── errores/
│   │   ├── appError.ts
│   │   └── errorHandler.ts
│   └── modulos/
│       └── pedidos/
│           ├── pedido.types.ts
│           ├── pedido.validaciones.ts
│           ├── pedido.servicio.ts
│           ├── pedido.controlador.ts
│           ├── pedido.rutas.ts
│           └── pedido.test.ts
├── package.json
└── tsconfig.json
Responsabilidad por archivo

  

  
api/package.json: Define los scripts (test, lint, build) y las dependencias base (express, pg, typescript), sin agregar librerías externas de validación; para tests HTTP con vitest (mismo runner de web/) requiere supertest y @types/supertest (dependencia nueva a avisar).

  
api/tsconfig.json: Configura TypeScript en modo estricto ("strict": true, "noImplicitAny": true) para prohibir any.

  
api/src/server.ts: Arranca el servidor HTTP en el puerto configurado usando la aplicación de app.ts.

  
api/src/app.ts: Registra express.json(), monta el router de /pedidos y conecta el middleware global de errores.

  
api/src/config/db.ts: Configura el pool de PostgreSQL (pg) leyendo la conexión desde la variable de entorno DATABASE_URL (el archivo .env no se versiona, figura en .gitignore) para ejecutar consultas SQL parametrizadas y transacciones.

  
api/src/errores/appError.ts: Define la clase de error tipada de aplicación (statusCode y message) para errores 400, 404 y 409.

  
api/src/errores/errorHandler.ts: Captura errores en Express y responde siempre con el formato único { "error": "mensaje" } (o 500 ante fallos inesperados).

  
api/src/modulos/pedidos/pedido.types.ts: Define tipos e interfaces estrictas del dominio (EstadoPedido, Pedido, DetallePedido, payloads de entrada y respuesta) alineadas al modelo de api-pedidos.md.

  
api/src/modulos/pedidos/pedido.validaciones.ts: Valida con type guards en TypeScript puro el parámetro :id, observaciones (`string | null | undefined`, aplicando `.trim()` y normalizando vacío a `null`), detalles, cantidad (entero > 0), descuento ([0, 1] con máximo 2 decimales), duplicados y valores permitidos de estado.

  
api/src/modulos/pedidos/pedido.servicio.ts: Ejecuta la lógica de negocio y el acceso a datos con SQL parametrizado (transacción, generación de `codigo` con secuencia dedicada `nextval` en PostgreSQL, descuento de stock al crear, cálculo de `subtotal` y suma de `pedido.total` en PostgreSQL para evitar errores de punto flotante, consulta por id, validación de transiciones de estado y reposición de stock de cada detalle dentro de la misma transacción cuando el estado pasa a "cancelado").

  
api/src/modulos/pedidos/pedido.controlador.ts: Maneja la capa HTTP (Request, Response, NextFunction), llama a validaciones y servicio, y envía las respuestas 201 o 200.

  
api/src/modulos/pedidos/pedido.rutas.ts: Define únicamente las rutas Express de /pedidos y las enlaza con los métodos de pedido.controlador.ts.

  
api/src/modulos/pedidos/pedido.test.ts: Agrupa los tests de los endpoints de pedidos con vitest y supertest (dependencia nueva de desarrollo a avisar para ejercitar rutas Express sin levantar puerto real), cubriendo respuestas exitosas y errores (400, 404, 409).

  
Ubicación de cada endpoint del contrato

  

  
POST /pedidos (crear pedido): se declara en api/src/modulos/pedidos/pedido.rutas.ts (router.post('/', ...)), se maneja en crearPedido dentro de pedido.controlador.ts, se valida con validarCrearPedido en pedido.validaciones.ts y se ejecuta transaccionalmente en crearPedido dentro de pedido.servicio.ts.

  
GET /pedidos/:id (consultar pedido): se declara en api/src/modulos/pedidos/pedido.rutas.ts (router.get('/:id', ...)), se maneja en obtenerPedidoPorId dentro de pedido.controlador.ts, se valida el parámetro con validarIdPedido en pedido.validaciones.ts y se consulta en obtenerPedidoPorId dentro de pedido.servicio.ts.

  
PATCH /pedidos/:id/estado (cambiar estado): se declara en api/src/modulos/pedidos/pedido.rutas.ts (router.patch('/:id/estado', ...)), se maneja en cambiarEstadoPedido dentro de pedido.controlador.ts, se valida con validarIdPedido y validarCambioEstado en pedido.validaciones.ts y se verifica la transición, actualiza el estado y repone stock (si pasa a "cancelado") en cambiarEstadoPedido dentro de pedido.servicio.ts.

## 4. Validaciones y errores

Criterio de códigos HTTP (sin usar 422)
400 Bad Request: se usa cuando los datos de entrada (parámetros o body) están mal formados, faltan o violan restricciones de formato/tipo antes de consultar la base de datos.
404 Not Found: se usa cuando el identificador consultado es sintácticamente válido, pero el recurso (pedido o producto) no existe en la base de datos.
409 Conflict: se usa cuando los datos son válidos y los recursos existen, pero la operación entra en conflicto con el estado actual o una regla de negocio (stock insuficiente, producto/cooperativa inactivo o transición de estado inválida).
Orden de evaluación: primero 400 (datos de entrada), luego 404 (existencia de recursos) y finalmente 409 (reglas de negocio y conflictos).
1. Validaciones de POST /pedidos

| Qué se valida | Código HTTP | Mensaje de error (`{ "error": ... }`) | Archivo donde vive |
| --- | --- | --- | --- |
| Que `detalles` exista, sea un arreglo y tenga al menos 1 ítem | `400` | `"El pedido debe incluir al menos un detalle"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que `observaciones` (si se envía y no es `null`) sea `string` (con `.trim()`, guardando `NULL` si queda vacío; rechaza número, objeto, array o booleano) y cada `producto_id` sea entero positivo | `400` | `"Datos de entrada inválidos"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que no existan `producto_id` repetidos dentro de `detalles` | `400` | `"Producto duplicado en el detalle del pedido"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que `cantidad` en cada ítem sea entero estrictamente mayor a `0` (rechaza negativos, `0` y decimales) | `400` | `"Cantidad inválida"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que `descuento` (si se envía) sea numérico finito, esté entre `0` y `1` inclusive y tenga como máximo 2 decimales | `400` | `"Descuento inválido"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que todos los `producto_id` enviados existan en la tabla `producto` | `404` | `"Producto no encontrado"` | `api/src/modulos/pedidos/pedido.servicio.ts` |
| Que cada producto (`producto.activo`) y su cooperativa (`cooperativa.activa`) estén activos | `409` | `"Producto inactivo"` | `api/src/modulos/pedidos/pedido.servicio.ts` |
| Que `producto.stock >= cantidad` para cada ítem; el descuento se ejecuta dentro de la transacción con `UPDATE` condicionado a `stock >= cantidad` (o `SELECT ... FOR UPDATE`) | `409` | `"Stock insuficiente"` | `api/src/modulos/pedidos/pedido.servicio.ts` |

2. Validaciones de GET /pedidos/:id

| Qué se valida | Código HTTP | Mensaje de error (`{ "error": ... }`) | Archivo donde vive |
| --- | --- | --- | --- |
| Que el parámetro de ruta `:id` sea un entero positivo válido | `400` | `"Identificador de pedido inválido"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que exista un registro en `pedido` con el `id` solicitado | `404` | `"Pedido no encontrado"` | `api/src/modulos/pedidos/pedido.servicio.ts` |

3. Validaciones de PATCH /pedidos/:id/estado

| Qué se valida | Código HTTP | Mensaje de error (`{ "error": ... }`) | Archivo donde vive |
| --- | --- | --- | --- |
| Que el parámetro de ruta `:id` sea un entero positivo válido | `400` | `"Identificador de pedido inválido"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que `estado` exista, sea `string` y pertenezca a los valores válidos (`pendiente`, `confirmado`, `en_preparacion`, `enviado`, `entregado`, `cancelado`) | `400` | `"Estado inválido"` | `api/src/modulos/pedidos/pedido.validaciones.ts` |
| Que exista un registro en `pedido` con el `id` solicitado | `404` | `"Pedido no encontrado"` | `api/src/modulos/pedidos/pedido.servicio.ts` |
| Que la transición desde el estado actual al nuevo estado esté permitida (incluye rechazar repetir el mismo estado actual o salir de estados finales) | `409` | `"Transición de estado no permitida"` | `api/src/modulos/pedidos/pedido.servicio.ts` |

4. Tabla de transiciones de estado (PATCH /pedidos/:id/estado)

Todas las transiciones inválidas se validan en api/src/modulos/pedidos/pedido.servicio.ts y responden 409 Conflict con { "error": "Transición de estado no permitida" } (por ejemplo, pasar de "entregado" a "pendiente" o repetir el estado actual).

| Estado actual | Estados permitidos (`200 OK`) | Transiciones inválidas (`409 Conflict`) |
| --- | --- | --- |
| `pendiente` | `confirmado`, `cancelado` | `pendiente`, `en_preparacion`, `enviado`, `entregado` |
| `confirmado` | `en_preparacion`, `cancelado` | `confirmado`, `pendiente`, `enviado`, `entregado` |
| `en_preparacion` | `enviado` | `en_preparacion`, `pendiente`, `confirmado`, `entregado`, `cancelado` |
| `enviado` | `entregado` | `enviado`, `pendiente`, `confirmado`, `en_preparacion`, `cancelado` |
| `entregado` | (ninguno — estado final) | `pendiente`, `confirmado`, `en_preparacion`, `enviado`, `entregado`, `cancelado` |
| `cancelado` | (ninguno — estado final) | `pendiente`, `confirmado`, `en_preparacion`, `enviado`, `entregado`, `cancelado` |
Nota: al pasar a "cancelado" (desde pendiente o confirmado), el servicio repone el stock de cada detalle del pedido dentro de la misma transacción.