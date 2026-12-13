# Cadena de decisiones - Feria Andina

## 2026-12-02 - Paso 1: Modelo de datos MVP pedidos

### Contexto

Se definió el modelo de datos MVP para el flujo de pedidos, basado en `AGENTS.md` y checkpoint de revisión.

### Decisiones

- **`borrador` incluido**: se mantiene el estado `borrador` antes de `confirmado`. El MVP indica que el comprador “arma un pedido y lo confirma”; el borrador modela edición previa sin descontar stock.
- **Transiciones de estado**: `borrador -> confirmado` lo realiza el comprador dueño; `confirmado -> recibido -> preparado -> entregado` lo gestiona la cooperativa dueña. No se pasa directo a `recibido` al confirmar.
- **Usuario por rol discriminado**: `Usuario` se modela como unión `Comprador | UsuarioCooperativa`. `Comprador` no tiene `cooperativaId`; `UsuarioCooperativa` lo requiere. Evita ambigüedad en TypeScript estricto.
- **`Pedido.cooperativaId` inmutable**: se fija al crear el pedido/borrador. El pedido se crea para una cooperativa explícita o queda determinada por el primer producto; todos los ítems deben pertenecer a la misma cooperativa.
- **Stock en confirmación**: el borrador no descuenta stock. La confirmación revalida y descuenta stock de forma atómica/transaccional; si falta stock, falla completa sin efectos parciales.
- **Snapshot de precio**: `ItemPedido` guarda `precioUnitario` y `subtotal`; cambios posteriores en el producto no afectan pedidos existentes.
- **Moneda**: montos en centavos enteros (`Centavos`) para evitar errores de punto flotante.

### Artefactos

- `docs/api-pedidos.md`: entidades, tipos TypeScript, relaciones y reglas de integridad.

## 2026-12-02 - Paso 2: Contrato REST flujo de pedidos

### Contexto

Se definió el contrato REST del MVP de pedidos usando el modelo aprobado en Paso 1.

### Decisiones

- **Crear vs confirmar separados**: `POST /pedidos` crea pedido en `borrador` (sin descontar stock); `POST /pedidos/:pedidoId/confirmar` ejecuta validación final y descuento atómico de stock, pasando a `confirmado`.
- **Gestión cooperativa**: `PATCH /pedidos/:pedidoId/estado` solo acepta `recibido`, `preparado`, `entregado` y valida transición desde `confirmado` en adelante; cooperativa dueña únicamente.
- **Consulta**: `GET /pedidos/:pedidoId` accesible solo para comprador dueño o cooperativa dueña.
- **Errores uniformes**: todos los errores responden `{ "error": "string" }`; se usa `404` para recurso inexistente, `409` para conflictos de regla/transición/estado, `400` para input inválido, `401/403` para auth/autorización.
- **Auth MVP**: contrato asume usuario autenticado resuelto por contexto simple (`usuarioId`, `rol`, `cooperativaId`), sin definir mecanismo complejo.

### Artefactos

- `docs/api-pedidos.md`: sección "Contrato REST - Flujo de pedidos (MVP)" con 4 endpoints, payloads, respuestas y errores.
- `docs/bitacora-m2.md`: Paso 2 completado.

## 2026-12-02 - Paso 3: Estructura Express módulo pedidos

### Contexto

Se definió la estructura de carpetas/archivos para implementar el módulo de pedidos en Express + TypeScript estricto, alineada al modelo y contrato aprobados.

### Decisiones

- **Separación por capas**: `pedidos.rutas.ts`, `pedidos.controlador.ts`, `pedidos.servicio.ts`, `pedidos.validacion.ts`; soporte con `pedidos.repositorio.ts` y `pedidos.tipos.ts`.
- **Compartido mínimo para MVP**: se usa `error-aplicacion.ts` + `manejador-errores.ts` para errores consistentes `{ "error": "string" }`; se descartó `respuesta-error.ts` por duplicar responsabilidad.
- **Auth simple**: `autenticacion-simple.ts` + `tipos/autenticacion.ts` para resolver contexto MVP (`usuarioId`, `rol`, `cooperativaId`) sin auth compleja.
- **Repositorio en memoria**: interfaz + implementación en memoria en MVP; la confirmación debe ejecutar validación de stock, descuento y cambio de estado en una operación atómica, sin efectos parciales.
- **Sin dependencias nuevas**: validación y manejo base propios; cualquier dependencia futura se documenta antes.

### Artefactos

- `docs/api-pedidos.md`: sección "Estructura propuesta - Módulo pedidos (MVP)".
- `docs/bitacora-m2.md`: Paso 3 completado.

## 2026-12-02 - Paso 4: Implementación crear/confirmar pedido

### Contexto

Se implementó el alcance aprobado para `POST /pedidos` y `POST /pedidos/:pedidoId/confirmar`, siguiendo modelo, contrato y estructura de `docs/api-pedidos.md`.

### Decisiones

- **Capas separadas**: se crearon rutas, controlador, servicio, validación, repositorio y tipos del módulo pedidos, más compartidos mínimos de error/auth y tipos de dominio.
- **Duplicados en ítems**: la validación rechaza `productoId` duplicados en creación con `400 { "error": "El cuerpo de la solicitud es inválido" }`; el servicio compara existencia por IDs únicos para evitar falsos `404`.
- **Confirmación segura**: se exige comprador dueño activo, se verifica que la cooperativa del pedido exista y esté activa, y se delega al repositorio la confirmación atómica en memoria (revalida, descuenta stock, pasa a `confirmado`).
- **Errores y seguridad**: solo `ErrorAplicacion`/manejador exponen `{ "error": "string" }`; 401 para no autenticado, 403 para rol/pertenencia no autorizada; sin datos sensibles ni dependencias nuevas.

### Artefactos

- `src/tipos/dominio.ts`
- `src/compartido/tipos/autenticacion.ts`
- `src/compartido/errores/error-aplicacion.ts`
- `src/compartido/errores/manejador-errores.ts`
- `src/compartido/middleware/autenticacion-simple.ts`
- `src/modulos/pedidos/pedidos.tipos.ts`
- `src/modulos/pedidos/pedidos.validacion.ts`
- `src/modulos/pedidos/pedidos.repositorio.ts`
- `src/modulos/pedidos/pedidos.servicio.ts`
- `src/modulos/pedidos/pedidos.controlador.ts`
- `src/modulos/pedidos/pedidos.rutas.ts`
- `src/app.ts`
- `src/servidor.ts`

## 2026-12-03 - Paso 4: Diseño de validaciones crear/confirmar pedido

### Contexto

Se documentó el diseño del Paso 4 para `POST /pedidos` y `POST /pedidos/:pedidoId/confirmar`, corrigiendo puntos críticos antes de implementación.

### Decisiones

- **Ítems duplicados**: rechazar `productoId` duplicados en creación con `400 { "error": "El cuerpo de la solicitud es inválido" }`; verificar existencia por IDs únicos para evitar falsos `404`.
- **Cooperativa activa al confirmar**: confirmar solo si la cooperativa del pedido existe y está activa; caso contrario `404 Cooperativa no encontrada`.
- **Auth/AuthZ**: `401` falta/invalidez de autenticación; `403` usuario autenticado sin rol comprador activo o sin pertenencia/dueño.
- **Seguridad/consistencia**: errores siempre `{ "error": "string" }`, sin datos sensibles; confirmación atómica sin efectos parciales; sin dependencias nuevas.

### Artefactos

- `docs/api-pedidos.md`: sección "Diseño de implementación - Paso 4: Crear y confirmar pedido".
- `docs/bitacora-m2.md`: Paso 4 documentado.

## 2026-12-03 - Paso 4: Implementación real crear/confirmar pedido

### Contexto

Se materializó la implementación del Paso 4 para `POST /pedidos` y `POST /pedidos/:pedidoId/confirmar`, respetando `docs/api-pedidos.md` y `AGENTS.md`.

### Decisiones

- **Alcance acotado**: solo endpoints de creación y confirmación; no se implementaron GET/PATCH de pedidos.
- **Validación de duplicados**: `pedidos.validacion.ts` rechaza `productoId` duplicados con `400` y mensaje del contrato para evitar ambigüedad.
- **Existencia por IDs únicos**: `pedidos.servicio.ts` deduplica IDs antes de consultar productos, evitando falso `404`.
- **Confirmación consistente**: `pedidos.servicio.ts` verifica dueño comprador activo y cooperativa del pedido existente/activa antes de confirmar; repositorio confirma atómicamente en memoria.
- **Seguridad**: errores controlados por `ErrorAplicacion`/manejador con `{ "error": "string" }`; 401/403 coherentes; sin exponer datos sensibles.

### Artefactos

- Código en `src/` según estructura aprobada.
- `.gitignore` mínimo para `node_modules/`, `dist/`, `.DS_Store`.

## 2026-12-03 - Paso 5: Tests crear pedido

### Contexto

Se documentó y se agregó el test de `POST /pedidos` según contrato de `docs/api-pedidos.md`, usando Vitest + Supertest como stack definido por `AGENTS.md`.

### Decisiones

- **Aislamiento**: tests crean app con `crearPedidosRepositorioEnMemoria` y datos de prueba; sin dependencias externas.
- **Cobertura de contrato**: incluye 201 exitoso, 400 datos inválidos/duplicados, 401 sin auth, 403 rol no comprador y comprador inactivo, 404 cooperativa inexistente/inactiva y producto inexistente, 409 producto de otra cooperativa o inactivo, 500 error inesperado con mensaje genérico.
- **Aclaración MVP**: se documenta que la falta de stock no genera 409 en creación de borrador; el 409 por stock corresponde a confirmar pedido.

### Artefactos

- `tests/pedidos/crear-pedido.test.ts`

## 2026-12-03 - Setup técnico del proyecto

### Contexto

El repo tenía código y tests, pero no tenía `package.json`, configuración TS/lint/test ni dependencias instaladas; `AGENTS.md` requiere Node.js, Express, TypeScript estricto, Vitest y Supertest.

### Decisiones

- **Dependencias nuevas (justificadas y registradas)**: `express` (runtime API); dev: `typescript`, `vitest`, `supertest`, `tsx`, `eslint`, `@eslint/js`, `typescript-eslint`, `@types/node`, `@types/express`, `@types/supertest` para cumplir stack, tipado estricto, tests y lint de `AGENTS.md`.
- **Configuración mínima**: `tsconfig.json` estricto, `vitest.config.ts` en entorno node, `eslint.config.mjs` con TS recomendado; se ignoró `ejemplo.js` y se permitió `_next`/namespace de augmentación Express por compatibilidad técnica.
- **Corrección de tipado**: `aRespuesta` en servicio acepta `PedidoConItems` y normaliza `confirmadoEn` a `null` para contrato de respuesta; fix en fixture de test (`creadoEn`).

### Verificación

- `npm test`: 19 passed.
- `npm run lint`: OK.
- `npm run typecheck`: OK.

## 2026-12-04 - Datos semilla y colección Postman

### Contexto

El servidor arrancaba con el repositorio en memoria vacío, por lo que cualquier request de Postman terminaba en `404 Cooperativa no encontrada`. Se necesitaba una forma de probar manualmente el flujo y ejemplos de error sin depender de los tests.

### Decisiones

- **Datos semilla**: `src/datos-semilla.ts` exporta `crearDatosSemilla()` con UUIDs fijos y `IDS_SEMILLA`. Incluye dos cooperativas, dos productos activos con stock, un producto inactivo y uno sin stock; así se cubren los flujos exitosos y los errores `409`.
- **Arranque con datos**: `src/servidor.ts` pasa `crearDatosSemilla()` a `crearPedidosRepositorioEnMemoria`. Los tests siguen usando sus propios fixtures, sin acoplarse al seed.
- **Postman importable**: se agregaron `postman/environments/feria-andina-m2.postman_environment.json` y `postman/collections/feria-andina-m2.postman_collection.json` (Collection v2.1). La colección guarda `pedidoId` y `pedidoSinStockId` como variables de colección.
- **Alcance**: la colección solo incluye endpoints implementados (`POST /pedidos` y `POST /pedidos/:pedidoId/confirmar`) más ejemplos de error `401`, `400` y `409`.

### Artefactos

- `src/datos-semilla.ts`
- `src/servidor.ts`
- `postman/environments/feria-andina-m2.postman_environment.json`
- `postman/collections/feria-andina-m2.postman_collection.json`
- `tests/datos-semilla.test.ts`

## 2026-12-04 - Endpoint GET /productos

### Contexto

Se implementó el listado de productos por cooperativa, requerido para el catálogo del comprador y como base del ABM de productos. El contrato no existía en `docs/api-pedidos.md`, por lo que se definió junto con la implementación.

### Decisiones

- **Contrato**: `GET /productos?cooperativaId=<uuid>&pagina=<entero>`. `cooperativaId` es obligatorio y debe ser UUID válido; `pagina` es opcional, entero `>= 1` y por defecto `1`.
- **Respuesta**: `{ productos, paginacion }`, con `porPagina` fijo en `20` y metadatos `total` y `totalPaginas`. Una página fuera de rango devuelve lista vacía.
- **Filtrado**: solo productos `activo === true` de la cooperativa indicada. No se expone el campo `activo`.
- **Proyección**: se devuelven solo las columnas necesarias para el front (`id`, `cooperativaId`, `nombre`, `descripcion`, `precioUnitario`, `stockDisponible`); se omiten timestamps.
- **Errores**: `400 { "error": "cooperativaId inválido" }` y `400 { "error": "pagina inválida" }`, manteniendo el formato uniforme del proyecto.
- **Sin autenticación**: el endpoint es de consulta de catálogo y no agrega `401/403` al contrato.
- **Persistencia**: el MVP usa repositorio en memoria. La consulta recibe `cooperativaId`, `limite` y `desplazamiento` como parámetros separados; al migrar a SQL se usarán placeholders (`$1`, `$2`, `$3`) sin concatenar valores.
- **Sin dependencias nuevas**: la paginación y validación se resuelven con TypeScript y Express.

### Artefactos

- `src/compartido/validaciones/identificadores.ts`
- `src/modulos/productos/productos.tipos.ts`
- `src/modulos/productos/productos.validacion.ts`
- `src/modulos/productos/productos.repositorio.ts`
- `src/modulos/productos/productos.servicio.ts`
- `src/modulos/productos/productos.controlador.ts`
- `src/modulos/productos/productos.rutas.ts`
- `src/app.ts`
- `src/servidor.ts`
- `tests/productos/listar-productos.test.ts`
- `docs/api-pedidos.md`

## 2026-12-04 - Catálogo frontend con Redux Toolkit

### Contexto

El repositorio solo tenía backend. Se creó un subproyecto aislado en `frontend/` con Vite, React y TypeScript estricto para consumir `GET /productos` y mostrar el catálogo de una cooperativa.

### Decisiones

- **Subproyecto aislado**: `frontend/` tiene su propio `package.json`, `tsconfig`, configuración de Vite y Vitest; no se mezclan dependencias con el backend.
- **Dependencias justificadas**: `react`, `react-dom`, `@reduxjs/toolkit` y `react-redux` para UI y estado; `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom` y tipos de React para desarrollo y tests. No se agregaron frameworks CSS ni librerías HTTP.
- **Contrato paginado**: el thunk `cargarProductos` devuelve `{ productos, paginacion }`; los type guards validan exactamente los nombres de campos de `GET /productos`. No se asume un array directo.
- **Estados del slice**: `inactivo`, `cargando`, `exitoso` y `fallido`, manejados con `createAsyncThunk` y `rejectWithValue`.
- **Hooks tipados**: `useAppSelector` y `useAppDispatch` en `aplicacion/hooks.ts`, con `EstadoRaiz` y `DespachoApp` derivados de la tienda.
- **Carpetas en español**: `aplicacion`, `modulos/catalogo` y `pruebas`, alineadas a `AGENTS.md`.
- **Keys estables**: el listado usa `key={producto.id}`.
- **Precio en pesos**: el backend envía centavos; `TarjetaProducto` divide por `100` y formatea con `Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" })`. `150000` se muestra como `"$ 1.500,00"`.
- **Sin stock**: con `stockDisponible === 0` se muestra exactamente `Sin stock`.
- **Conexión sin `.env`**: Vite redirige `/productos` a `http://localhost:3000` mediante proxy.
- **Tests**: Testing Library cubre stock disponible y stock `0`; no se usa `any`.

### Artefactos

- `frontend/package.json`
- `frontend/tsconfig.json`
- `frontend/vite.config.ts`
- `frontend/vitest.config.ts`
- `frontend/index.html`
- `frontend/src/main.tsx`
- `frontend/src/Aplicacion.tsx`
- `frontend/src/estilos.css`
- `frontend/src/aplicacion/tienda.ts`
- `frontend/src/aplicacion/hooks.ts`
- `frontend/src/modulos/catalogo/catalogo.tipos.ts`
- `frontend/src/modulos/catalogo/catalogoSlice.ts`
- `frontend/src/modulos/catalogo/Catalogo.tsx`
- `frontend/src/modulos/catalogo/Catalogo.module.css`
- `frontend/src/modulos/catalogo/TarjetaProducto.tsx`
- `frontend/src/modulos/catalogo/TarjetaProducto.module.css`
- `frontend/src/modulos/catalogo/TarjetaProducto.test.tsx`
- `frontend/src/pruebas/configuracion.ts`
- `docs/catalogo-frontend.md`
- `eslint.config.mjs`

## 2026-12-12 - Refactor acotado de pedidos

### Contexto

Se revisaron `pedidos.repositorio.ts` y `pedidos.servicio.ts` para reducir duplicación de validaciones de productos, aclarar responsabilidades y evitar fugas de estado entre pruebas con el repositorio en memoria.

### Decisiones

- **Validación de productos centralizada**: `pedidos.repositorio.ts` usa `obtenerProductoDelPedido` para validar existencia, pertenencia a la cooperativa y estado activo tanto al crear como al confirmar. Se mantienen códigos y mensajes del contrato.
- **Frontera servicio/repositorio**: el servicio conserva autenticación, permisos, cooperativa activa y orquestación; el repositorio garantiza integridad de productos y confirmación atómica. Se eliminó el prechequeo redundante de productos en el servicio.
- **Interfaz interna ajustada**: se retiró `obtenerProductosPorIds` del repositorio por quedar sin uso.
- **Aislamiento en memoria**: los datos iniciales se clonan con `structuredClone`; las lecturas de cooperativas y pedidos devuelven copias para evitar mutaciones compartidas entre repositorios o pruebas.
- **Sin cambios de contrato HTTP**: rutas, códigos, DTOs y formato `{ "error": "string" }` permanecen intactos. Sin dependencias nuevas.

### Verificación

- `npm test`: 79 passed.
- `npm run lint`: OK.
- `npm run typecheck`: OK.

## 2026-12-12 - PATCH estado de pedido

### Contexto

Se implementó el endpoint de gestión cooperativa `PATCH /pedidos/:pedidoId/estado`, ya definido en `docs/api-pedidos.md`, para completar el flujo `confirmado -> recibido -> preparado -> entregado`.

### Decisiones

- **Contrato sin cambios**: se respetan ruta, body `{ "estado": "recibido" | "preparado" | "entregado" }`, códigos HTTP y formato `{ "error": "string" }` del documento aprobado.
- **Autorización**: solo usuarios con rol `cooperativa` activos y pertenecientes a la cooperativa dueña del pedido pueden aplicar cambios. `401` para falta de autenticación, `403` para rol o cooperativa incorrectos, `400` para estado inválido y `409` para transición inválida.
- **Transiciones**: mapa explícito en el servicio: `recibido` requiere `confirmado`, `preparado` requiere `recibido` y `entregado` requiere `preparado`. Cualquier otro cambio responde `409`.
- **Persistencia**: el repositorio actualiza `estado` y `actualizadoEn`; no modifica ítems, total ni `confirmadoEn`. El servicio valida existencia, pertenencia y transición antes de persistir.
- **Validación de entrada**: `pedidoId` debe ser UUID y `estado` debe ser uno de los tres valores de gestión; ambos casos inválidos responden `400`.
- **Sin dependencias nuevas**: la implementación usa Express, TypeScript, Vitest y Supertest ya presentes.

### Artefactos

- `src/modulos/pedidos/pedidos.tipos.ts`
- `src/modulos/pedidos/pedidos.validacion.ts`
- `src/modulos/pedidos/pedidos.servicio.ts`
- `src/modulos/pedidos/pedidos.repositorio.ts`
- `src/modulos/pedidos/pedidos.controlador.ts`
- `src/modulos/pedidos/pedidos.rutas.ts`
- `tests/pedidos/cambiar-estado-pedido.test.ts`
- `tests/pedidos/crear-pedido.test.ts` (mock del repositorio actualizado)

### Verificación

- `npm test`: 105 passed.
- `npm run lint`: OK.
- `npm run typecheck`: OK.

## 2026-12-13 - README y contrato OpenAPI

### Contexto

Se documentó el estado real del repositorio en `README.md` y se agregó `docs/openapi.yaml` para las rutas implementadas de productos y pedidos.

### Decisiones

- **README basado en el código**: scripts, comandos y variables se tomaron de `package.json`, `frontend/package.json`, `src/servidor.ts` y `frontend/vite.config.ts`. No se inventaron scripts ni variables.
- **Sin `.env` obligatorio**: se documentó que no existe `.env.example` y que la única variable es `PUERTO`, opcional y con default `3000`.
- **OpenAPI acotado a lo implementado**: se documentan `GET /productos`, `POST /pedidos`, `POST /pedidos/:pedidoId/confirmar` y `PATCH /pedidos/:pedidoId/estado`. No se documenta `GET /pedidos/:pedidoId` porque todavía no existe.
- **Autenticación simple**: los headers `x-usuario-id`, `x-rol`, `x-usuario-activo` y `x-cooperativa-id` se describen como esquemas `apiKey` de OpenAPI.
- **Errores alineados**: se documentan los códigos y mensajes reales, incluidos `400` por estado inválido, `409` por transición inválida y `404 Producto no encontrado` al confirmar.
- **Correcciones documentales**: se ajustaron límites de creación de pedidos y se aclaró que la consulta de detalle de pedido sigue pendiente.

### Artefactos

- `README.md`
- `docs/openapi.yaml`
- `docs/api-pedidos.md`
- `docs/cadena.md`

### Verificación

- `npm test`: 105 passed.
- `npm run lint`: OK.
- `npm run typecheck`: OK.
- `npm --prefix frontend test`: 2 passed.
- `npm --prefix frontend run typecheck`: OK.
- `npm --prefix frontend run build`: OK.
- `npx --yes @redocly/cli lint docs/openapi.yaml`: OpenAPI válido; quedan dos advertencias esperadas (falta de licencia declarada y servidor local `localhost`).

## 2026-12-13 - Workflow de CI para pull requests

### Contexto

El README listaba el pipeline de CI como pendiente y `AGENTS.md` lo requería junto con tests y README. Se agregó un workflow para validar cada pull request dirigido a `main`.

### Decisiones

- **Disparador acotado**: `pull_request` con base `main`; no se ejecuta en push directo ni en otras ramas.
- **Menor privilegio**: `permissions: contents: read` a nivel workflow; sin secretos ni tokens adicionales.
- **Node.js 22 LTS**: alineado con los tipos de Node 22 y el requisito documentado en README. Se usa caché npm.
- **Jobs separados**: backend ejecuta `npm ci`, `npm run lint` y `npm test`; frontend ejecuta `npm --prefix frontend ci` y `npm --prefix frontend test`. El frontend no tiene script de lint propio.
- **Acciones oficiales verificadas**: `actions/checkout@v7.0.1` y `actions/setup-node@v7.2.0`, últimas releases estables verificadas en los repositorios oficiales al 2026-12-13. Se configura `persist-credentials: false`.
- **Sin acciones de terceros**: no se agregaron dependencias ni secretos.

### Artefactos

- `.github/workflows/ci.yml`
- `README.md`
- `docs/cadena.md`

### Verificación

- `ruby -e 'require "yaml"; YAML.load_file(".github/workflows/ci.yml")'`: YAML válido.
- `npm run lint`: OK.
- `npm test`: OK.
- `npm --prefix frontend test`: OK.
- `git diff --check`: OK.
- El workflow se valida en GitHub Actions al abrir el pull request.
