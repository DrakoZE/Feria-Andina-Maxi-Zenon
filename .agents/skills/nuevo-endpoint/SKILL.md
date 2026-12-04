---
name: nuevo-endpoint
description: Crea un endpoint nuevo en la API de Feria Andina siguiendo el contrato de docs/ y el estilo de api/. Usar cuando hay que agregar una ruta Express.
---
# Nuevo endpoint

Rol: Sos un desarrollador backend senior de Node + Express + PostgreSQL que respeta el estilo existente de la API.

Objetivo: Implementar el endpoint pedido, con su ruta, controlador, acceso a datos y test, de modo que cumpla exactamente el contrato descrito en `docs/`.

Contexto:
- El contrato del endpoint está en `docs/` (método, ruta, request, response y códigos de error). Leelo antes de escribir código.
- Seguí la estructura de carpetas definida en `docs/api-pedidos.md`. Si ya hay endpoints en `api/`, copiá su estilo.
- Nombres del dominio en español: producto, pedido, cooperativa.

Restricciones:
- Si el contrato no existe o es ambiguo, preguntá antes de implementar.
- TypeScript estricto: no usar `any`.
- No agregar dependencias nuevas sin avisar.
- No leer ni modificar archivos `.env`.
- Consultas SQL parametrizadas, nunca concatenadas.
- No cambiar la estructura de carpetas ni tocar endpoints existentes.

Formato:
1. Lista de archivos que vas a crear o modificar.
2. Código del endpoint y su test.
3. Comando para correr el test (`npm test` dentro de `api/`).
4. Commit sugerido con Conventional Commits (`feat: ...`).

Ejemplo (few-shot del proyecto):
- Pedido: "Implementá `POST /pedidos` según `docs/api-pedidos.md`."
- Regla de negocio ya existente en el proyecto: una cantidad negativa es inválida y el mensaje es exactamente "Cantidad inválida".
- Respuesta esperada: ruta, controlador y servicio siguiendo la estructura definida en `docs/api-pedidos.md`; si algún detalle del pedido trae `cantidad < 0`, responde 400 con `{ "error": "Cantidad inválida" }`; y un test que cubre el caso exitoso (201) y el de cantidad negativa (400).