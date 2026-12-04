# Bitácora M2 · Diseño de la API de pedidos

## Herramienta usada

OpenCode en modo Plan (modelo Big Pickle), leyendo `AGENTS.md` y archivos de contexto del repo (`tabla.md` y `ejemplo.js`).

## Cadena de prompts

### Paso 1 · Modelo de datos

- Prompt:
  Actuá como desarrollador backend especializado en modelado de datos y APIs REST para Feria Andina, usando TypeScript estricto y nombres del dominio en español.
  Objetivo: Proponé el modelo de datos del MVP de pedidos (usuarios/roles cooperativa y comprador, cooperativas, productos, pedidos e ítems del pedido) con sus tipos, campos y relaciones.
  Contexto: Revisá AGENTS.md. En el MVP hay dos roles (cooperativa y comprador con login simple), ABM de productos con stock, armado/confirmación de pedidos por el comprador y cambio de estado por la cooperativa a "recibido", "preparado" o "entregado". Un pedido pertenece a una sola cooperativa y a un comprador.
  Restricciones: Mantenelo enfocado en lo necesario para el flujo de pedidos del MVP (sin panel de ventas, pagos, envíos ni CI). Indicá claves/relaciones y reglas de integridad (como stock disponible y coherencia de cooperativa/estado).
  Formato: Markdown claro con entidades, campos tipados en TypeScript y relaciones, listo para guardar en docs/api-pedidos.md.
- Qué revisé: Que el modelo reflejara el flujo del MVP, que quedara claro que un pedido pertenece a una sola cooperativa y que los roles no mezclaran responsabilidades ni campos innecesarios.
- Qué corregí y por qué: Refiné la entidad `Usuario` como unión discriminada (`Comprador` vs. `UsuarioCooperativa`) para dejar explícito que `cooperativaId` aplica solo a usuarios de cooperativa, y precisé las reglas de snapshot de precio y descuento atómico de stock al confirmar para evitar ambigüedades en los siguientes pasos.

### Paso 2 · Contrato de endpoints

- Prompt:
  Actuá como desarrollador backend diseñando una API REST en TypeScript estricto para Feria Andina.
  Objetivo: Definí el contrato REST para crear/confirmar un pedido, consultarlo y cambiar su estado a "recibido", "preparado" o "entregado".
  Contexto: Revisa el modelo de datos aprobado en el Paso 1.
  Restricciones: Enfocá el contrato en el flujo de pedidos del MVP (sin panel de ventas, pagos ni envíos). Cada error debe indicar código HTTP y cuerpo con formato { "error": "string" }. Usá nombres en español.
  Formato: Tablas o bloques en Markdown por endpoint (método, ruta, body/parámetros de ejemplo, respuesta exitosa con código HTTP y errores con código HTTP + { "error": "string" }), listos para agregar a docs/api-pedidos.md.
- Qué revisé: Coherencia con MVP y Paso 1 (borrador->confirmado por comprador; confirmado->recibido->preparado->entregado por cooperativa), métodos/rutas, auth por rol, payloads, respuestas exitosas, códigos HTTP y formato uniforme de errores.
- Qué corregí y por qué: Separé `POST /pedidos` (crea borrador) de `POST /pedidos/:pedidoId/confirmar` para hacer explícita la confirmación y el descuento atómico de stock; diferencié `404` (recurso inexistente) de `409` (conflicto/regla de negocio/transición inválida); alineé el ejemplo de respuesta de creación para incluir los 2 ítems del request.

### Paso 3 · Estructura en Express

- Prompt:
  Actuá como arquitecto backend en Node.js, Express y TypeScript estricto.
  Objetivo: Proponé la estructura de carpetas y archivos para el módulo de pedidos manteniendo separadas rutas, controladores, servicios y validaciones.
  Contexto: Revisa el modelo de datos y el contrato de endpoints aprobado en `api-pedidos.md`.
  Respetá las convenciones de AGENTS.md (nombres en español, sin dependencias nuevas sin explicar).
  Restricciones: Mantené una estructura simple y modular para el MVP, sin sobreingeniería. Detallá qué hace cada capa.
  Formato: Árbol de carpetas en bloque de código y breve explicación por capa, listo para sumar a docs/api-pedidos.md.
- Qué revisé: Que respetara `AGENTS.md` (rutas, controladores, servicios y validaciones separados; nombres en español; sin dependencias nuevas), simplicidad MVP y coherencia con el flujo de pedidos/confirmación atómica.
- Qué corregí y por qué: Simplifiqué la capa compartida eliminando `respuesta-error.ts` para evitar duplicar responsabilidades con `error-aplicacion.ts` y `manejador-errores.ts`; mantuve auth simple como middleware/tipo por requerimiento del contrato; dejé `pedidos.repositorio.ts` como interfaz + implementación en memoria con confirmación atómica.

### Paso 4 · Validaciones y errores

- Prompt:
  Usando /nuevo-endpoint:
  Actuá como desarrollador backend senior en Node.js, Express y TypeScript estricto.
  Objetivo: Implementá el endpoint de creación/confirmación de pedido con validación de datos, validación de stock disponible y estado inicial coherente con el MVP.
  Contexto: Usá el modelo, el contrato y la estructura aprobados:
  Revisa en el archivo api-pedidos.md el contrato del endpoint, el modelo y la estructura aprobada.
  Seguí AGENTS.md y mantené rutas, controladores, servicios y validaciones separados.
  Restricciones: Respetá { "error": "string" } y los códigos HTTP del contrato (por ejemplo 400 por datos inválidos y 409 sin stock). No agregues dependencias nuevas sin explicarlo.
  Formato: Código TypeScript separado por archivo/capa según la estructura acordada, sin mezclar otros endpoints ni cambios fuera del alcance.
- Qué revisé: Validaciones de body/params, auth 401 vs autorización 403, códigos HTTP del contrato, formato `{ "error": "string" }`, estado inicial `borrador`, coherencia de cooperativa, no descuento en borrador y descuento atómico al confirmar.
- Qué corregí y por qué: Rechacé `productoId` duplicados en creación para evitar ambigüedad/falso `404`; dedupliqué IDs al verificar existencia de productos; agregué verificación de cooperativa existente/activa al confirmar; normalicé control de comprador activo/dueño y manejo de errores sin exponer datos sensibles ni agregar dependencias.

### Paso 5 · Tests crear pedido

- Prompt:
  Actuá como desarrollador backend enfocado en calidad y testing automatizado.
  Objetivo: Escribí los tests para el endpoint POST /pedidos cubriendo el caso exitoso y los casos de error definidos en el contrato.
  Contexto: Revisa el contrato y la implementación aprobada de POST /pedidos en el archivo api-pedios.md.
  Usá el runner/framework de tests configurado en el proyecto (indicado en AGENTS.md o package.json).
  Restricciones: No te limites al caso feliz; incluí al menos casos para datos inválidos (400) y falta de stock (409). Mantené los tests aislados, legibles y alineados con el estilo del repo.
  Formato: Código de tests listo para ejecutar en un bloque de código, junto con una lista breve de los escenarios cubiertos.
- Qué revisé: Contrato de `docs/api-pedidos.md`, implementación de `POST /pedidos`, formato de errores `{ "error": "string" }` y códigos HTTP.
- Qué corregí y por qué: Agregué casos faltantes de `403` (comprador inactivo), `404` (cooperativa inactiva) y `500` genérico; aclaré que falta de stock no es `409` en creación de borrador sino en confirmación, para mantener coherencia con el contrato.

## Una decisión que tomó el equipo (y no la IA)

Definir el alcance estricto del MVP para la API de pedidos (enfocarnos en el flujo de pedidos con estados `recibido`, `preparado` y `entregado`, manteniendo fuera del diseño inicial cuestiones como pagos, envíos o el panel de ventas) y exigir que cada paso pase por revisión humana antes de avanzar.

## Qué skill usaría más y por qué

`nuevo-endpoint`, porque en el desarrollo incremental de una API REST permite mantener consistencia entre el contrato documentado en `docs/`, la separación por capas y el formato de errores (`{ "error": "string" }`) sin que el modelo invente convenciones distintas en cada ruta.
