# Plan del MVP

## Objetivo

Resolver el registro disperso de pedidos y la falta de visibilidad de stock y ventas para una cooperativa de feria, con un flujo que pueda recorrerse en una demo desde el teléfono.

## Alcance comprometido

| RF | Entrega | Criterio de aceptación |
|---|---|---|
| RF1 | Roles comprador y cooperativa, registro e inicio de sesión | Las rutas protegidas exigen token y rol adecuado. |
| RF2 | Catálogo público y ABM de productos con stock | La cooperativa solo gestiona sus productos; bajas ocultas del catálogo. |
| RF3 | Carrito y confirmación de pedido | El servidor rechaza stock insuficiente y descuenta dentro de transacción. |
| RF4 | Gestión de estado | Solo la cooperativa propietaria avanza recibido → preparado → entregado. |
| RF5 | Panel mensual | Cada cooperativa consulta cantidades e importes de sus pedidos entregados por producto. |

## Decisiones de alcance

- Un pedido agrupa productos de una sola cooperativa para mantener clara la propiedad y el despacho.
- El reporte considera pedidos entregados y los atribuye al mes en que se crearon.
- El catálogo y el flujo de pedido son web responsive; pagos, logística y notificaciones quedan fuera.
- El registro crea una cuenta de cooperativa nueva. La administración de varios usuarios por cooperativa queda para una iteración posterior.

## Estado de entrega

La implementación incluye frontend React/TypeScript, API Express/TypeScript, esquema PostgreSQL, contrato OpenAPI, tests automatizados y workflow CI. Consultar [README](../README.md) para levantar el recorrido. El CI valida tipos, tests y compilación; GitHub debe tener la regla de rama configurada para exigir checks al hacer merge.

## Próximos pasos

1. Agregar invitaciones y gestión de varios usuarios por cooperativa.
2. Ejecutar pruebas de integración contra PostgreSQL real en CI.
3. Agregar recuperación de contraseña y verificación de correo.
4. Incorporar pagos, envíos y notificaciones solo luego de validar la necesidad con las cooperativas.
