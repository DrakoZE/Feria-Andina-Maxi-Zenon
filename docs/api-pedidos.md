# API de Feria Andina

El contrato formal y los esquemas de request/response están en [`openapi.yaml`](openapi.yaml). El esquema ejecutable de PostgreSQL está en [`schema.sql`](schema.sql).

La API local corre en `http://localhost:3000`. Las rutas protegidas reciben `Authorization: Bearer <token>`. Registro y login devuelven `{ "token": "...", "usuario": { ... } }`. El token dura 12 horas.

## Rutas principales

| Método | Ruta | Acceso | Uso |
|---|---|---|---|
| POST | `/auth/registro` | Público | Crea comprador o cooperativa y abre sesión. |
| POST | `/auth/login` | Público | Inicia sesión. |
| GET | `/auth/me` | Sesión | Devuelve identidad y rol actuales. |
| GET | `/productos/cooperativas` | Público | Lista cooperativas activas. |
| GET | `/productos?cooperativaId=1&pagina=1` | Público | Catálogo paginado de productos activos. |
| GET | `/productos/gestion` | Cooperativa | Lista los productos propios activos. |
| POST | `/productos` | Cooperativa | Crea producto; el dueño proviene del token. |
| PUT | `/productos/:id` | Cooperativa propietaria | Edita datos de un producto propio. |
| DELETE | `/productos/:id` | Cooperativa propietaria | Baja lógica del producto (204). |
| POST | `/pedidos` | Comprador | Confirma un pedido. |
| GET | `/pedidos` | Sesión | Comprador ve sus pedidos; cooperativa ve los suyos. |
| GET | `/pedidos/:id` | Comprador o cooperativa relacionada | Consulta un pedido propio o recibido por la cooperativa. |
| PATCH | `/pedidos/:id/estado` | Cooperativa propietaria | Avanza el pedido al estado siguiente. |
| GET | `/pedidos/ventas?mes=YYYY-MM` | Cooperativa | Resumen de pedidos entregados del mes por producto. |

## Crear un pedido

```json
{
  "observaciones": "Retiro en la feria",
  "detalles": [
    { "producto_id": 12, "cantidad": 2 }
  ]
}
```

El comprador no envía `comprador_id`, `cooperativa_id`, precio ni subtotal: la API resuelve esos valores desde la sesión y la base. El servidor bloquea filas de producto durante la validación y el descuento de stock, y revierte la transacción si un producto no existe, no está activo, hay stock insuficiente o se mezclan cooperativas. La respuesta de éxito es `201` con pedido y detalles; una regla de negocio inválida responde con error JSON.

## Avanzar estado

```http
PATCH /pedidos/42/estado
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{ "estado": "preparado" }
```

Transiciones permitidas: `recibido` → `preparado` → `entregado`. No se permiten retrocesos ni saltos. El control de dueño se realiza en la consulta de actualización.

## Reporte mensual

`GET /pedidos/ventas?mes=2026-12` devuelve una lista con `producto_id`, `producto`, `unidades_vendidas` y `total_vendido`. Solo cuenta pedidos entregados, atribuidos al mes de creación. La consulta limita los resultados a la cooperativa del token.

## Errores

Las respuestas de error tienen forma `{ "error": "..." }`. Códigos frecuentes: `400` datos/parámetros inválidos, `401` sesión faltante o inválida, `403` rol no permitido, `404` recurso inexistente o ajeno, `409` conflicto de stock/SKU/correo. Las consultas SQL usan parámetros.
