# Bitácora de uso de IA

Registro de decisiones de implementación, veredicto del equipo y forma de verificación. Las propuestas de IA se trataron como borradores: el código y las reglas del repo se revisaron antes de aceptarlas.

| Tarea/decisión | Propuesta o aporte de IA | Veredicto | Cómo se verificó |
|---|---|---|---|
| Autenticación | Firmar sesiones con un token de duración limitada y derivar rol/identidad desde el servidor. | Aceptado para el MVP. Se requiere `AUTH_SECRET` local de 32 caracteres o más. | Tests de registro, login, perfil y token; compilación de API. |
| Propiedad de productos | Usar el `cooperativa_id` recibido desde el navegador para decidir quién puede editar. | Descartado: el cliente puede alterar ese dato. La API lo toma de la sesión y filtra por dueño. | Test de edición de producto ajeno devuelve no encontrado; test de alta ignora el ID enviado por cliente. |
| Catálogo y productos | Implementar operaciones de alta, edición y baja lógica con consultas parametrizadas. | Aceptado, con baja lógica para conservar referencias de pedidos. | Tests de rol, propiedad y baja; lint de TypeScript. |
| Pedidos | Permitir mezclar productos de distintas cooperativas en un mismo pedido. | Descartado para este alcance. Cada pedido se limita a una cooperativa; el stock se bloquea y descuenta transaccionalmente. | Tests de stock insuficiente y pedido de varias cooperativas. |
| Estados | Conservar estados adicionales de un diseño previo. | Descartado: se redujo al recorrido pedido por el cliente, recibido → preparado → entregado. | Tests de transición válida e inválida. |
| Reporte mensual | Contar cualquier pedido creado, incluso cancelado/no entregado, como venta. | Descartado. El MVP cuenta pedidos entregados y usa su fecha de creación para asignar el mes. | Test de resumen por cooperativa/producto/mes. |
| Interfaz | Agregar una dependencia de componentes para acelerar la UI. | Descartado para evitar dependencia nueva; se usaron React, Redux Toolkit y CSS adaptable ya declarados. | Build y verificación de tipos del frontend. |
| CI | Ejecutar solamente tests de API. | Ampliado para incluir verificación de tipos, tests y build tanto de API como de web. | Workflow en `.github/workflows/ci.yml`; ejecutar los mismos scripts localmente. |

## Aprendizaje

La IA aceleró la creación del esqueleto y las primeras versiones de código/documentación. Las decisiones de permisos y el comportamiento de stock requirieron contrastar cada propuesta con el modelo de datos y pruebas; no se consideró suficiente que el código compilara.
