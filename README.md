# Feria Andina - Módulo 2

API REST para gestionar productos y pedidos de una feria de cooperativas. El backend permite listar productos activos por cooperativa, crear pedidos en borrador, confirmarlos y cambiar su estado de gestión. El repositorio incluye además un frontend mínimo de catálogo.

El proyecto es un MVP académico: los datos viven en memoria y la autenticación es simple, mediante headers. No usa base de datos, JWT ni servicios externos.

## Alcance actual

- Listado paginado de productos activos por cooperativa.
- Creación de pedidos en estado `borrador`.
- Confirmación de pedidos con validación de stock.
- Cambio de estado por parte de la cooperativa: `recibido`, `preparado` y `entregado`.
- Catálogo frontend que consume `GET /productos`.

No están implementados el ABM de productos, el panel de ventas ni la consulta de detalle de pedido.

## Stack

- Node.js
- Express 4
- TypeScript estricto
- Vitest y Supertest
- Frontend: React, Vite, Redux Toolkit y Testing Library

## Requisitos

- Node.js 22 LTS o compatible. El repositorio fue preparado con tipos de Node 22 y no declara `engines`.
- npm.

## Instalación

Backend, desde la raíz del repositorio:

```bash
npm ci
```

Frontend:

```bash
npm --prefix frontend ci
```

Si preferís trabajar dentro de `frontend/`, también podés ejecutar `cd frontend && npm ci`.

## Variables de entorno

No existe `.env.example` en el repositorio y no se necesita crear un archivo `.env` para ejecutar el proyecto.

La única variable de entorno leída por el backend es:

| Variable | Obligatoria | Default | Descripción |
|---|---|---|---|
| `PUERTO` | No | `3000` | Puerto HTTP del backend. Se lee en `src/servidor.ts`. |

Ejemplo para iniciar el backend en otro puerto:

```bash
PUERTO=3001 npm run dev
```

Importante: el frontend tiene un proxy fijo hacia `http://localhost:3000` en `frontend/vite.config.ts`. Si cambiás `PUERTO`, el catálogo no encontrará el backend salvo que también ajustes ese proxy.

No se deben versionar archivos `.env` ni credenciales reales. `.gitignore` ya ignora `.env*`.

## Ejecución

Backend:

```bash
npm run dev
```

El servidor queda disponible por defecto en `http://localhost:3000`.

Frontend, en otra terminal:

```bash
npm --prefix frontend run dev
```

El catálogo consume `/productos` a través del proxy de Vite.

### Build y modo producción

```bash
npm run build
npm start
```

Para el frontend:

```bash
npm --prefix frontend run build
npm --prefix frontend run preview
```

`npm start` requiere haber ejecutado antes `npm run build`.

## Autenticación simple

Los endpoints de pedidos requieren headers. No hay login con usuario y contraseña ni tokens.

| Header | Valores | Cuándo se usa |
|---|---|---|
| `x-usuario-id` | Identificador del usuario | Siempre en endpoints autenticados. |
| `x-rol` | `comprador` o `cooperativa` | Siempre en endpoints autenticados. |
| `x-usuario-activo` | `true` o `false` | Siempre en endpoints autenticados. |
| `x-cooperativa-id` | Identificador de la cooperativa | Obligatorio cuando `x-rol` es `cooperativa`. |

Reglas principales:

- Crear y confirmar pedidos requiere rol `comprador` activo.
- Confirmar un pedido requiere ser el comprador dueño.
- Cambiar el estado requiere rol `cooperativa` activo y pertenecer a la cooperativa dueña del pedido.
- La autenticación simple es parte del MVP. No debe usarse como mecanismo de seguridad en producción.

Los datos semilla están en `src/datos-semilla.ts`. La colección y el environment de Postman incluyen los identificadores locales para pruebas manuales.

## Endpoints implementados

| Método | Ruta | Autenticación | Descripción |
|---|---|---|---|
| `GET` | `/productos` | No | Lista productos activos de una cooperativa, paginados de a 20. |
| `POST` | `/pedidos` | Comprador activo | Crea un pedido en estado `borrador`. |
| `POST` | `/pedidos/:pedidoId/confirmar` | Comprador dueño | Confirma un pedido y descuenta stock. |
| `PATCH` | `/pedidos/:pedidoId/estado` | Cooperativa dueña | Cambia el estado de gestión del pedido. |

El contrato formal de estas rutas está en [`docs/openapi.yaml`](docs/openapi.yaml). El documento de diseño funcional está en [`docs/api-pedidos.md`](docs/api-pedidos.md).

`GET /pedidos/:pedidoId` figura como pendiente en el diseño, pero todavía no está implementado.

## Estructura principal

```text
.
├── src/
│   ├── app.ts                    # Configuración de Express y montaje de rutas
│   ├── servidor.ts               # Arranque HTTP y lectura de PUERTO
│   ├── datos-semilla.ts          # Cooperativas, productos y comprador de prueba
│   ├── compartido/               # Errores, autenticación y validaciones comunes
│   ├── modulos/
│   │   ├── productos/            # Rutas, controlador, servicio y repositorio
│   │   └── pedidos/              # Rutas, controlador, servicio y repositorio
│   └── tipos/                    # Tipos de dominio
├── tests/
│   ├── productos/
│   └── pedidos/
├── frontend/                     # Catálogo React/Vite con su propio package.json
├── postman/                      # Colección y environment para pruebas manuales
├── docs/                         # Contrato, OpenAPI, bitácoras y decisiones
├── AGENTS.md
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── eslint.config.mjs
```

## Scripts

Backend, desde la raíz:

| Script | Descripción |
|---|---|
| `npm run dev` | Inicia el backend con `tsx watch`. |
| `npm run build` | Compila TypeScript a `dist/`. |
| `npm start` | Ejecuta el build compilado. |
| `npm test` | Ejecuta la suite una vez con Vitest. |
| `npm run test:watch` | Ejecuta Vitest en modo watch. |
| `npm run lint` | Ejecuta ESLint. |
| `npm run typecheck` | Verifica tipos sin emitir archivos. |

Frontend, usando `npm --prefix frontend <script>` o dentro de `frontend/`:

| Script | Descripción |
|---|---|
| `npm run dev` | Inicia Vite. |
| `npm run build` | Verifica tipos y genera el build. |
| `npm run preview` | Sirve el build generado. |
| `npm test` | Ejecuta la suite del frontend una vez. |
| `npm run test:watch` | Ejecuta Vitest en modo watch. |
| `npm run typecheck` | Verifica tipos sin emitir archivos. |

## Verificación

Antes de abrir un pull request, ejecutar:

```bash
npm test
npm run lint
npm run typecheck
npm --prefix frontend test
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

Los tests del backend usan Vitest y Supertest con repositorios en memoria. Los del frontend usan Vitest, jsdom y Testing Library.

## Integración continua

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en cada pull request dirigido a `main`. Usa Node.js 22, instala dependencias, ejecuta lint y tests del backend, y también instala dependencias y ejecuta los tests del frontend. El workflow declara permisos de solo lectura sobre el contenido del repositorio (`contents: read`).

## Pruebas manuales

1. Iniciar el backend con `npm run dev`.
2. Iniciar el frontend con `npm --prefix frontend run dev`.
3. Abrir la URL que muestra Vite.
4. Para probar pedidos, usar Postman o los ejemplos de `docs/openapi.yaml`.

La colección de Postman cubre creación y confirmación de pedidos. El `PATCH` de estados está documentado en OpenAPI y puede agregarse a la colección cuando se necesite.

## Limitaciones conocidas

- Los datos se guardan en memoria y se pierden al reiniciar el proceso.
- Los repositorios de productos y pedidos son independientes; sus stocks pueden desincronizarse en pruebas manuales.
- La autenticación por headers es deliberadamente simple y no es apta para producción.
- No hay base de datos, migraciones, JWT, ABM de productos ni panel de ventas.

## Documentación adicional

- [`docs/api-pedidos.md`](docs/api-pedidos.md): contrato funcional y diseño de los endpoints.
- [`docs/openapi.yaml`](docs/openapi.yaml): especificación OpenAPI de las rutas implementadas.
- [`docs/cadena.md`](docs/cadena.md): decisiones y verificación por módulo.
- [`AGENTS.md`](AGENTS.md): convenciones del proyecto.
