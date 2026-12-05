# Medición del impacto de IA

Registro retrospectivo de esta iteración. Los tiempos son estimaciones del tiempo activo de trabajo asistido, redondeadas a minutos; no hubo cronómetro por tarea ni una ejecución paralela sin IA. La calidad se observó con scripts locales y tests existentes/nuevos. “Retrabajo” cuenta correcciones sustantivas detectadas durante la revisión, no cada edición menor.

| Tarea | Tiempo IA aprox. | Calidad observada | Retrabajo observado |
|---|---:|---|---|
| Autenticación, roles y sesión | 20 min | 4 tests de auth pasan; TypeScript compila. | 1 ajuste: validar al inicio la configuración del secreto para no crear cuentas sin poder emitir sesión. |
| Productos y aislamiento por cooperativa | 20 min | Tests cubren roles, asignación del dueño, edición ajena y baja lógica. | 1 ajuste: el ID de cooperativa enviado desde el cliente no es fuente de autorización. |
| Pedidos, stock y reporte | 30 min | Tests cubren permisos, stock insuficiente, pedido multi-cooperativa, transición y resumen mensual. | 2 ajustes: usar los estados del requerimiento y decidir explícitamente qué fecha define el mes de venta. |
| Web responsive conectada a API | 35 min | `npm run lint`, `npm test` y `npm run build` pasan en web. | 1 ajuste: resolver compatibilidad entre las versiones del plugin de React y Vite antes del build. |
| CI y documentación de entrega | 25 min | Workflow incluye lint, tests y build para ambos paquetes; documentación de setup y alcance agregada. | 1 ajuste: ampliar el pipeline desde tests a verificación de tipos y compilación de web. |

## Conclusión

La IA redujo el tiempo de armar estructura, contratos y primeras pruebas, y también ayudó a hacer visibles casos límite. El mayor retrabajo apareció cuando una propuesta no coincidía con las reglas de propiedad o con el recorrido real del cliente. Los tests y la revisión del esquema fueron necesarios para corregirlo. Estas duraciones son una estimación retrospectiva, no una comparación controlada contra trabajo sin IA; el equipo puede reemplazarlas por sus mediciones de clase si tomó tiempos propios.
