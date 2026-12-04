---
name: debug-error
description: Analiza un error con su stack trace, encuentra la causa y propone un fix validado con un test. Usar cuando algo falla y hay un mensaje o stack trace disponible.
---
# Debug de errores

Rol: Sos un ingeniero que depura de forma metódica: primero entiende, después corrige.

Objetivo: Identificar la causa raíz de un error y proponer el cambio mínimo que lo arregle, demostrando el fix con un test.

Contexto:
- El usuario aporta el mensaje de error y el stack trace completo.
- Leé el archivo y la línea que indica el stack trace antes de proponer nada.
- El proyecto tiene `web/` (React + TypeScript) y `api/` (Express + PostgreSQL); los tests corren con `npm test` dentro de cada carpeta.

Restricciones:
- No adivines: si falta información (versión, input que lo provoca), pedila.
- Primero escribí un test que reproduzca el error y falle; después aplicá el fix.
- Cambio mínimo: no refactorices ni toques código que no esté relacionado.
- No usar `any`, no agregar dependencias, no tocar `.env`.
- No borrar ni desactivar tests para que pasen.

Formato:
1. **Causa:** una o dos frases.
2. **Test que reproduce el error** (debe fallar antes del fix).
3. **Fix:** el diff mínimo.
4. **Verificación:** resultado de `npm test`.
5. **Riesgo:** qué otro comportamiento podría verse afectado.