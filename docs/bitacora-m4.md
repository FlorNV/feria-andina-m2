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

| Smell                                                                   | Archivo                                                                                 | Commit  |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------- |
| Validaciones de producto duplicadas entre crear y confirmar             | `src/modulos/pedidos/pedidos.repositorio.ts`                                            | 642201d |
| Consulta/validación de productos duplicada entre servicio y repositorio | `src/modulos/pedidos/pedidos.servicio.ts`, `src/modulos/pedidos/pedidos.repositorio.ts` | 642201d |
| Referencias compartidas entre datos iniciales, repositorios y lecturas  | `src/modulos/pedidos/pedidos.repositorio.ts`                                            | 642201d |
| Método interno sin uso en la interfaz del repositorio                   | `src/modulos/pedidos/pedidos.repositorio.ts`                                            | 642201d |

El refactor mantiene intactos rutas, códigos HTTP, DTOs y formato de error, y no agrega dependencias.

## Code review (PR #3: estados de pedido)

Revisión de la IA sobre `feature/estados-pedido` contra `main`; no hubo bloqueantes.

| Comentario de la IA                                               | Veredicto     | Motivo                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Transición validada sobre una copia y persistida sin revalidar | 🟢 correcto   | Distingue bien el comportamiento actual en memoria, sin `await` intermedio ni fallo reproducible por HTTP hoy, del riesgo real al migrar a DB/concurrencia, y que llamar directo al repositorio podría saltear reglas. Es una sugerencia de diseño/futuro, no bloqueante para el MVP. |
| 2. Auth simple: el nuevo endpoint confía en headers falsificables | 🟡 discutible | Técnicamente es cierto, pero los headers de auth simple son parte del diseño acordado del MVP/entorno de pruebas y no un bug nuevo del PATCH. Tratarlo como hallazgo de seguridad de la PR genera ruido para un MVP local/educativo.                                                  |
| 3. No se valida que la cooperativa dueña exista o esté activa     | 🟢 correcto   | Inconsistencia real frente a crear y confirmar pedidos: permitir avanzar estados con una cooperativa inexistente o inactiva puede contradecir las reglas del dominio. Correcto pedir primero definir el código esperado (403/404).                                                    |
| 4. Faltan asserts de preservación de campos e inmutabilidad       | 🟢 correcto   | Verificar que `total`, `items`, `compradorId`, `cooperativaId`, `creadoEn` y `confirmadoEn` no cambien en un PATCH, y que un 409 no mute el pedido, hace los tests más confiables y alinea las pruebas con `docs/cadena.md`.                                                          |
| 5. Falta el caso 500 del contrato en PATCH                        | 🟡 discutible | Aunque el contrato mencione 500 y POST ya tenga ese test, cubrir cada error interno inesperado en cada endpoint no siempre es prioritario en un MVP con flujos de negocio y validaciones cubiertos. Mejora opcional, no imprescindible para mergear.                                  |
| 6. Huecos de casos borde en transiciones y body                   | 🟢 correcto   | Detectar saltos no permitidos, reintentos al mismo estado, tipos inválidos en `estado` o JSON malformado evita regresiones y ayuda a alinear `docs/api-pedidos.md` con el comportamiento real del handler.                                                                            |
| 7. `docs/cadena.md:285` registra mal el 403                       | 🟢 correcto   | La documentación afirma que un error de estado o transición devuelve 403 cuando en realidad devuelve 400 o 409. Corregir ese texto mantiene la bitácora y el contrato fieles a lo implementado.                                                                                       |
| 8. `AGENTS.md:38`: CI y README siguen pendientes                  | 🟡 discutible | La ausencia de `.github/workflows` y README es un punto de proyecto/proceso general, no un problema específico de esta PR de estados de pedido. Mezclarlo desvía la atención de los cambios del endpoint.                                                                             |
| 9. UUID válido en mayúsculas termina en 404                       | 🟡 discutible | Detalle preexistente de validación/comparación de IDs heredado por el endpoint nuevo. Vale tenerlo presente si aparece un caso real, pero no es un bug grave del flujo de estados ni justifica complicar la PR salvo que el contrato exija normalización explícita.                   |

- Mi observación: Al confirmar un pedido, el stock se descuenta en el repositorio de pedidos, pero `GET /productos` lee de otro repositorio en memoria (`src/servidor.ts:7-10`). Confirmando 2 unidades de Miel, el pedido descuenta el stock a `98`, pero el catálogo sigue mostrando `100`; si se intenta confirmar otro pedido de `99`, falla con `409` porque el repositorio de pedidos sí sabe que quedan `98`. Es un bug de consistencia entre módulos, preexistente a la PR de estados.

## Seguridad

- npm audit: backend raíz con 3 vulnerabilidades en dev/test (2 críticas, 1 moderada) en `vitest@3.2.7`, `tinypool@1.1.1` y `@vitest/mocker@3.2.7`; producción 0; frontend 0. No se actualizó `vitest` para evitar un cambio mayor dentro de este alcance.
- Vulnerabilidad corregida: `x-usuario-activo` fallaba abierto (A01/A07: control de acceso/autenticación). Un header ausente o inválido se interpretaba como usuario activo. Ahora solo `"true"` y `"false"` son válidos; ausente o inválido responde `401 { "error": "No autenticado" }`.
- Vulnerabilidad corregida: JSON malformado (A10: manejo de condiciones excepcionales) terminaba en `500`. Ahora responde `400 { "error": "El cuerpo de la solicitud es inválido" }`.
- Endurecimiento adicional: máximo `50` ítems por pedido, cantidad máxima `1000` y validación de entero seguro.
- Test que lo demuestra: `tests/pedidos/crear-pedido.test.ts`, casos de `x-usuario-activo` ausente/inválido, JSON malformado, cantidad fuera del entero seguro, cantidad mayor a `1000` y más de `50` ítems.
- Evidencia antes/después: con los fixes de auth y JSON revertidos temporalmente con `git stash`, `npx vitest run tests/pedidos/crear-pedido.test.ts` dio **3 fallos** (JSON: `500` vs `400`; header ausente/inválido: `201` vs `401`). Restaurados los fixes, `npm test` pasó con **85 tests**, `npm run lint` y `npm run typecheck` quedaron OK.
- Secretos: `.env*` agregado a `.gitignore`; escaneo manual del árbol e historial sin secretos de alta confianza. No hay `gitleaks`/`trufflehog` instalados.
- Mejoras futuras: actualizar `vitest` major, autenticación server-side, rate limiting/security headers y decidir si `GET /productos` debe seguir siendo público.
