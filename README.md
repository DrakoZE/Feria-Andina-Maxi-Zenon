# Feria Andina

MVP web para que cooperativas publiquen productos y stock, reciban pedidos y consulten ventas. Los compradores exploran el catálogo, arman un pedido y lo confirman. La interfaz se adapta a celulares.

## Requisitos

- Node.js 22 o superior y npm.
- PostgreSQL 14 o superior.
- Una base vacía para el proyecto.

## Preparar la base de datos y la API

Desde la raíz del repo, crear una base PostgreSQL y ejecutar el esquema. Por ejemplo, con `psql`:

```sh
createdb feria_andina
psql -d feria_andina -f docs/schema.sql
```

Copiar `api/.env.example` como `api/.env`, editar `DATABASE_URL` para la base local y reemplazar `AUTH_SECRET` por una cadena aleatoria de al menos 32 caracteres. No subir `.env` al repo.

```sh
cd api
npm ci
npm run build
npm start
```

La API escucha en `http://localhost:3000`. `npm start` carga `api/.env` con Node 22.

## Iniciar la web

En otra terminal, desde la raíz:

```sh
cd web
npm ci
npm run dev
```

Abrir la URL que muestra Vite (normalmente `http://localhost:5173`). Vite reenvía `/api` a la API local. Para probar en un teléfono conectado a la misma red, usar la dirección IP local de la computadora y permitir el acceso en el firewall si corresponde.

## Recorrido de demostración

1. Registrar una cuenta de cooperativa con nombre, correo, contraseña y localidad/provincia.
2. Cargar productos con SKU, precio y stock desde el panel.
3. Cerrar sesión y registrar/iniciar una cuenta de comprador.
4. Elegir la cooperativa, agregar productos al carrito y confirmar el pedido. El servidor valida y descuenta el stock dentro de una transacción; el carrito no admite cantidades mayores al stock visible.
5. Volver a la cuenta de cooperativa, pasar el pedido de `recibido` a `preparado` y luego a `entregado`.
6. Consultar ventas por producto para un mes en el panel.

Las ventas del panel incluyen pedidos entregados y se agrupan por el mes de creación del pedido. El registro de una cooperativa crea una cooperativa nueva; esta versión no tiene invitaciones para sumar varios usuarios a la misma cooperativa.

## Funciones del MVP

- **RF1:** cuentas de comprador y cooperativa; acceso con correo y contraseña.
- **RF2:** alta, edición, listado y baja lógica de productos con stock. El catálogo público solo muestra productos activos.
- **RF3:** creación de pedidos con comprobación transaccional de stock. Cada pedido pertenece a una sola cooperativa.
- **RF4:** flujo de estado `recibido` → `preparado` → `entregado`, limitado a la cooperativa propietaria.
- **RF5:** ventas mensuales por producto para la cooperativa autenticada.

La autenticación usa tokens con vencimiento de 12 horas firmados con `AUTH_SECRET`; los permisos y el identificador de cooperativa se derivan del token. Los errores se responden como JSON. El contrato completo está en [`docs/openapi.yaml`](docs/openapi.yaml) y el esquema en [`docs/schema.sql`](docs/schema.sql).

## Calidad y CI

```sh
cd api
npm ci
npm run lint
npm test
npm run build

cd ../web
npm ci
npm run lint
npm test
npm run build
```

GitHub Actions ejecuta verificación de tipos, tests y builds de API y web en pull requests y pushes a `main`. Configurar protección de rama en GitHub para requerir que el workflow pase antes de permitir merge.

Los tests automatizados usan una base de datos simulada para comprobar reglas y endpoints; para la demo de extremo a extremo se necesita PostgreSQL configurado según los pasos anteriores.

## Documentación del equipo

- [Plan y alcance](docs/plan.md)
- [Bitácora de decisiones con IA](docs/bitacora.md)
- [Medición del impacto de IA](docs/impacto.md)
- [Cheatsheet del equipo](docs/cheatsheet.md)
- [Changelog](CHANGELOG.md)
- Skills del proyecto: `.agents/skills/`

## Próximos pasos

Pagos, envíos, notificaciones, recuperación de contraseña, invitaciones para usuarios de una misma cooperativa y pruebas de integración contra PostgreSQL real quedan fuera del MVP.
