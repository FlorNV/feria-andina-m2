# Bitácora M4 · Calidad antes del deploy

## Tests

- Regla elegida: cubrir las reglas críticas del MVP: paginación/filtrado de `GET /productos` y flujo `borrador → confirmado`, validando stock recién al confirmar.
- Casos borde de la IA (✅ validados / ❌ descartados):
  - ✅ `POST /pedidos`: body/items vacíos, cantidades `0`/negativas/decimales, `productoId` inválido/duplicado, `401/403`, cooperativa inexistente/inactiva, producto inexistente/de otra cooperativa/inactivo, error `500`, borrador sin stock y `409` al confirmar.
  - ✅ `GET /productos`: solo activos, proyección sin campos internos, páginas de 20, página fuera de rango vacía, `pagina=01` aceptada, rechazo de `0`, negativos, decimales, `1e2`, `+1`, espacios, valores repetidos y fuera del entero seguro.
  - ✅ Repositorio de pedidos: no muta datos iniciales, aísla repositorios y devuelve copias en lecturas.
  - ❌ Concurrencia real y persistencia externa: el repositorio del MVP es en memoria.
  - ❌ Inyección de reloj/IDs y autenticación real: fuera del alcance actual; seguridad queda para la próxima etapa.
- Qué mostró la cobertura: no hay reporte porcentual configurado. La rama sumó 49 tests nuevos (3 de integración de pedidos, 42 unitarios de productos y 4 unitarios del repositorio de pedidos); la suite total quedó en **79 tests pasando**.

## Refactors

| Smell | Archivo | Commit |
| ----- | ------- | ------ |
| Validaciones de producto duplicadas entre crear y confirmar | `src/modulos/pedidos/pedidos.repositorio.ts` | Pendiente (working tree) |
| Consulta/validación de productos duplicada entre servicio y repositorio | `src/modulos/pedidos/pedidos.servicio.ts`, `src/modulos/pedidos/pedidos.repositorio.ts` | Pendiente (working tree) |
| Referencias compartidas entre datos iniciales, repositorios y lecturas | `src/modulos/pedidos/pedidos.repositorio.ts` | Pendiente (working tree) |
| Método interno sin uso en la interfaz del repositorio | `src/modulos/pedidos/pedidos.repositorio.ts` | Pendiente (working tree) |

El refactor mantiene intactos rutas, códigos HTTP, DTOs y formato de error, y no agrega dependencias.

## Code review (PR: pendiente)

| Comentario de la IA | Veredicto | Motivo |
| ------------------- | --------- | ------ |
| Pendiente de revisión | — | Se completará en la próxima etapa. |

- Mi observación: Pendiente de revisión.

## Seguridad

- npm audit: pendiente.
- Vulnerabilidad corregida: pendiente (categoría OWASP: pendiente).
- Test que lo demuestra: pendiente.
