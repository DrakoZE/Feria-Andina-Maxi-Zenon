# Feria Andina

## Qué es

⚠️ COMPLETAR (no hay campo `description` en `api/package.json` ni en `web/package.json`).

A partir de los archivos `package.json` y la estructura de carpetas del repositorio, el proyecto está organizado en:

- `api/` (`feria-andina-api`): API con Express (`^5.1.0`), PostgreSQL (`pg` `^8.16.0`) y TypeScript (`^5.8.3`), con módulos para `pedidos` y `productos`.
- `web/` (`feria-andina-web`): frontend/módulo web con tests en Vitest (`^5.1.2`) y lógica de `carrito`.

## Requisitos

Los archivos `package.json` no especifican el campo `engines` ni existe `.env.example` en el repositorio, por lo que las versiones exactas requeridas quedan pendientes:

- Node.js: ⚠️ COMPLETAR (en `api/package.json` figura `@types/node` `^22.15.0`)
- npm: ⚠️ COMPLETAR (hay archivos `package-lock.json` en `api/` y `web/`)
- PostgreSQL: ⚠️ COMPLETAR (en `api/package.json` figura `pg` `^8.16.0`)
- Otros requisitos del sistema: ⚠️ COMPLETAR

## Instalación

No hay un `package.json` en la raíz del repositorio; cada paquete se instala por separado:

1. Instalar dependencias de la API:
   ```bash
   cd api
   npm install
   ```
2. Instalar dependencias de la web:
   ```bash
   cd web
   npm install
   ```
3. Configurar variables de entorno:
   ⚠️ COMPLETAR (no se encontró `.env.example` en el repositorio).
4. Inicializar o migrar la base de datos:
   ⚠️ COMPLETAR

## Cómo correrlo

### API (`api/`)

- Compilar TypeScript (`tsc`):
  ```bash
  cd api
  npm run build
  ```
- Verificar tipos (`tsc --noEmit`):
  ```bash
  cd api
  npm run lint
  ```
- Iniciar servidor (desarrollo / producción):
  ⚠️ COMPLETAR (no hay scripts `dev` ni `start` definidos en `api/package.json`, ni archivo `.env.example` con puerto o variables).

### Web (`web/`)

- Iniciar aplicación:
  ⚠️ COMPLETAR (no hay scripts `dev`, `start` ni `build` definidos en `web/package.json`).

## Tests

Ambos paquetes usan Vitest (`vitest run`):

- Tests de la API (`api/src/modulos/pedidos/pedido.test.ts` y `api/src/modulos/productos/producto.test.ts`):
  ```bash
  cd api
  npm test
  ```
- Tests de la web (`web/src/carrito/calcularTotal.test.ts`):
  ```bash
  cd web
  npm test
  ```
- Cobertura / configuración adicional para correr tests:
  ⚠️ COMPLETAR (`api/package.json` incluye `@vitest/coverage-v8` `^3.2.7`, pero no define un script de cobertura).

## Estructura

```text
.
├── .agents/
│   └── skills/
│       ├── debug-error/
│       │   └── SKILL.md
│       ├── nuevo-endpoint/
│       │   └── SKILL.md
│       └── refactor-seguro/
│           └── SKILL.md
├── .github/
│   └── copilot-instructions.md
├── api/
│   ├── dist/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts
│   │   ├── errores/
│   │   │   ├── appError.ts
│   │   │   └── errorHandler.ts
│   │   ├── modulos/
│   │   │   ├── pedidos/
│   │   │   │   ├── pedido.controlador.ts
│   │   │   │   ├── pedido.rutas.ts
│   │   │   │   ├── pedido.servicio.ts
│   │   │   │   ├── pedido.test.ts
│   │   │   │   ├── pedido.types.ts
│   │   │   │   └── pedido.validaciones.ts
│   │   │   └── productos/
│   │   │       ├── producto.controlador.ts
│   │   │       ├── producto.rutas.ts
│   │   │       ├── producto.servicio.ts
│   │   │       ├── producto.test.ts
│   │   │       ├── producto.types.ts
│   │   │       └── producto.validaciones.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── package-lock.json
│   ├── package.json
│   └── tsconfig.json
├── docs/
│   ├── api-pedidos.md
│   ├── bitacora-m2.md
│   └── comparativa-m1.md
├── web/
│   ├── src/
│   │   └── carrito/
│   │       ├── calcularTotal.test.ts
│   │       └── calcularTotal.ts
│   ├── package-lock.json
│   └── package.json
├── .gitignore
└── AGENTS.md
```
