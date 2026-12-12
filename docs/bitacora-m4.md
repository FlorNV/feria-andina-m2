# Bitácora M4 · Calidad antes del deploy

## Tests

- Regla elegida: cubrir las reglas críticas del MVP: paginación/filtrado de `GET /productos` y flujo `borrador → confirmado`, validando stock recién al confirmar.
- Casos borde de la IA (✅ validados / ❌ descartados):
  - ✅ `POST /pedidos`: body/items vacíos, cantidades `0`/negativas/decimales, `productoId` inválido/duplicado, `401/403`, cooperativa inexistente/inactiva, producto inexistente/de otra cooperativa/inactivo, error `500`, borrador sin stock y `409` al confirmar.
  - ✅ `GET /productos`: solo activos, proyección sin campos internos, páginas de 20, página fuera de rango vacía, `pagina=01` aceptada, rechazo de `0`, negativos, decimales, `1e2`, `+1`, espacios, valores repetidos y fuera del entero seguro.
  - ✅ Repositorio de pedidos: no muta datos iniciales, aísla repositorios y devuelve copias en lecturas.
  - ❌ Concurrencia real y persistencia externa: el repositorio del MVP es en memoria.
  - ❌ Inyección de reloj/IDs y autenticación real: fuera del alcance actual.
- Qué mostró la cobertura: no hay reporte porcentual configurado. La rama sumó 49 tests nuevos (3 de integración de pedidos, 42 unitarios de productos y 4 unitarios del repositorio de pedidos) y luego 6 casos de seguridad; la suite total quedó en **85 tests pasando**.

## Refactors

| Smell | Archivo | Commit |
| ----- | ------- | ------ |
| Validaciones de producto duplicadas entre crear y confirmar | `src/modulos/pedidos/pedidos.repositorio.ts` | 642201d |
| Consulta/validación de productos duplicada entre servicio y repositorio | `src/modulos/pedidos/pedidos.servicio.ts`, `src/modulos/pedidos/pedidos.repositorio.ts` | 642201d |
| Referencias compartidas entre datos iniciales, repositorios y lecturas | `src/modulos/pedidos/pedidos.repositorio.ts` | 642201d |
| Método interno sin uso en la interfaz del repositorio | `src/modulos/pedidos/pedidos.repositorio.ts` | 642201d |

El refactor mantiene intactos rutas, códigos HTTP, DTOs y formato de error, y no agrega dependencias.

## Code review (PR: pendiente)

| Comentario de la IA | Veredicto | Motivo |
| ------------------- | --------- | ------ |
| Pendiente de revisión | — | Se completará en la próxima etapa. |

- Mi observación: Pendiente de revisión.

## Seguridad

- npm audit: backend raíz con 3 vulnerabilidades en dev/test (2 críticas, 1 moderada) en `vitest@3.2.7`, `tinypool@1.1.1` y `@vitest/mocker@3.2.7`; producción 0; frontend 0. No se actualizó `vitest` para evitar un cambio mayor dentro de este alcance.
- Vulnerabilidad corregida: `x-usuario-activo` fallaba abierto (A01/A07: control de acceso/autenticación). Un header ausente o inválido se interpretaba como usuario activo. Ahora solo `"true"` y `"false"` son válidos; ausente o inválido responde `401 { "error": "No autenticado" }`.
- Vulnerabilidad corregida: JSON malformado (A10: manejo de condiciones excepcionales) terminaba en `500`. Ahora responde `400 { "error": "El cuerpo de la solicitud es inválido" }`.
- Endurecimiento adicional: máximo `50` ítems por pedido, cantidad máxima `1000` y validación de entero seguro.
- Test que lo demuestra: `tests/pedidos/crear-pedido.test.ts`, casos de `x-usuario-activo` ausente/inválido, JSON malformado, cantidad fuera del entero seguro, cantidad mayor a `1000` y más de `50` ítems.
- Evidencia antes/después: con los fixes de auth y JSON revertidos temporalmente con `git stash`, `npx vitest run tests/pedidos/crear-pedido.test.ts` dio **3 fallos** (JSON: `500` vs `400`; header ausente/inválido: `201` vs `401`). Restaurados los fixes, `npm test` pasó con **85 tests**, `npm run lint` y `npm run typecheck` quedaron OK.
- Secretos: `.env*` agregado a `.gitignore`; escaneo manual del árbol e historial sin secretos de alta confianza. No hay `gitleaks`/`trufflehog` instalados.
- Mejoras futuras: actualizar `vitest` major, autenticación server-side, rate limiting/security headers y decidir si `GET /productos` debe seguir siendo público.
