# Cheatsheet del equipo · Feria Andina

## Prompt útil

“Trabajá en [módulo]. Leé primero `AGENTS.md` y el contrato en `docs/openapi.yaml`. Seguí el estilo existente, TypeScript estricto sin `any`, nombres del dominio en español y consultas SQL parametrizadas. No agregues dependencias ni cambies carpetas. Implementá [cambio], agregá casos normales y borde, corré lint/tests/build y resumí archivos y resultados.”

## Comandos

```sh
cd api && npm ci && npm run lint && npm test && npm run build
cd ../web && npm ci && npm run lint && npm test && npm run build
```

Para la demo, seguir los pasos de base de datos y ejecución de [README](../README.md). CI: `.github/workflows/ci.yml`.

## Reglas de `AGENTS.md`

- React + TypeScript + Redux Toolkit en `web`; Node + Express + PostgreSQL en `api`.
- TypeScript estricto; no usar `any`. Nombres del dominio en español.
- Commits Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`).
- No agregar dependencias sin avisar; no tocar `.env`; no cambiar carpetas; no hacer commit/push directo a `main`; no borrar ni deshabilitar tests.

## Errores típicos de IA a revisar

- Confiar en `cooperativa_id` enviado por el navegador en vez de derivar permisos de la sesión.
- Actualizar stock fuera de una transacción o no comprobar stock al confirmar el pedido.
- Aceptar saltos de estado o permitir pedidos con productos de varias cooperativas.
- Documentar rutas o respuestas que el código no implementa.
- Suponer que “compila” significa que permisos y casos borde están bien.

Antes de aceptar código, revisar el diff y ejecutar las verificaciones del módulo; anotar también sugerencias descartadas en `docs/bitacora.md`.
