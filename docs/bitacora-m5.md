# Bitácora M5 · Feria Andina se verifica sola

## README

- Qué falló al seguirlo en limpio: No hubo fallos bloqueantes al verificar en limpio; sí se detectaron desalineaciones entre documentación y código (límites de creación de pedido, error real al confirmar y estado de `GET /pedidos/:pedidoId`).
- Qué corregí: Se alineó `README.md` y `docs/api-pedidos.md` con el comportamiento real (máximo 50 ítems y 1000 unidades por ítem, `404 Producto no encontrado` al confirmar, `GET /pedidos/:pedidoId` pendiente), se documentó `PUERTO` opcional (default `3000`), la ausencia de `.env`, y que el proxy del frontend apunta fijo a `http://localhost:3000`.

## OpenAPI

- Diferencias que encontró la comparación: La spec se acotó a endpoints implementados (`GET /productos`, `POST /pedidos`, `POST /pedidos/:pedidoId/confirmar`, `PATCH /pedidos/:pedidoId/estado`) y se excluyó `GET /pedidos/:pedidoId` por no existir. Se corrigieron límites/códigos/mensajes reales (`400` por estado inválido, `409` por transición inválida, `404` de producto al confirmar) y se documentó auth por headers (`x-usuario-id`, `x-rol`, `x-usuario-activo`, `x-cooperativa-id`). `@redocly/cli lint docs/openapi.yaml` validó OK con 2 warnings esperados (licencia no declarada y servidor `localhost`).

## PR y versión

- PR: https://github.com/FlorNV/feria-andina-m2/pull/4 (README + OpenAPI), https://github.com/FlorNV/feria-andina-m2/pull/5 (CHANGELOG), https://github.com/FlorNV/feria-andina-m2/pull/6 (CI).
- Versión nueva y por qué (SemVer): `0.2.0` (MINOR). Base `0.1.0` sin tags previos; hubo commits `feat` compatibles posteriores (datos semilla/Postman, `GET /productos`, catálogo frontend, `PATCH /pedidos/:pedidoId/estado` y tests). No hubo breaking changes. Los cambios `docs` se dejaron en `[Unreleased]` y no justifican bump; no se modificó `package.json`.

## Pipeline

- Corrida en rojo: https://github.com/FlorNV/feria-andina-m2/actions/runs/49152765608 · se rompió a propósito `tests/productos/listar-productos.test.ts` (`GET /productos > lista solo productos activos de la cooperativa con las columnas necesarias`) cambiando `expect(respuesta.status).toBe(200)` por `toBe(201)`.
- Corrida en verde: https://github.com/FlorNV/feria-andina-m2/actions/runs/49151464077 (CI del PR #6, verde). También quedó verde la reversión del fallo controlado: https://github.com/FlorNV/feria-andina-m2/actions/runs/49152856080.

## Automatizaciones

| Tarea | Script o IA | Por qué |
| ----- | ----------- | ------- |
| Controles locales (lint, typecheck, tests, build frontend) | Script (`npm run check`) | Tarea fija, determinista y repetible; mismo resultado en cada ejecución. |
| Validación en PRs a `main` | Script/workflow (`.github/workflows/ci.yml`, `npm ci`, lint/tests) | Automatiza verificaciones obligatorias con permisos mínimos (`contents: read`) y acciones oficiales verificadas. |
| Descripción de PR | IA (skill `/describir-pr`) | Requiere leer diff/contexto y redactar texto; se deja revisión humana y no se inventa el “por qué”. |
| CHANGELOG / decisión de versión | IA + criterio SemVer | Requiere resumir historial y justificar bump; no se automatizó la publicación de tags/release. |

- Lo que decidí no automatizar: bump de versión en `package.json`/tags, merge/deploy, commits automáticos y correcciones de lógica de negocio (ej. desfase de stock entre repositorios) sin revisión.
