# Modelo de datos MVP - Pedidos Feria Andina

Propuesta enfocada en el flujo MVP: usuarios/roles, cooperativas, productos, pedidos e ítems. Sin panel de ventas, pagos, envíos ni CI.

## Supuestos MVP

- **Login simple**: credencial básica (`contrasenaHash`); autenticación/sesión se define en implementación.
- **Flujo**: comprador arma pedido en `borrador`, lo confirma (`confirmado`); cooperativa gestiona `recibido`, `preparado`, `entregado`.
- **IDs**: UUID string.
- **Moneda**: enteros en centavos (`Centavos`) para evitar errores de punto flotante.
- **Baja lógica**: `activo` en entidades con historial.

## Tipos base y enums

```ts
export type Id = string;
export type Centavos = number; // entero >= 0
export type FechaISO = string; // ISO 8601

export type RolUsuario = "comprador" | "cooperativa";

export type EstadoPedido =
  | "borrador" // comprador armando; no descuenta stock
  | "confirmado" // comprador confirmó; pendiente de gestión cooperativa
  | "recibido" // cooperativa recibió
  | "preparado" // cooperativa preparó
  | "entregado"; // cooperativa entregó
```

## Entidades

### Usuario

Unión discriminada por `rol` para hacer explícita la relación con cooperativa.

```ts
export interface UsuarioBase {
  id: Id;
  nombre: string;
  email: string; // único, normalizado
  contrasenaHash: string; // nunca exponer en respuestas API
  activo: boolean;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}

export interface Comprador extends UsuarioBase {
  rol: "comprador";
  // sin cooperativaId
}

export interface UsuarioCooperativa extends UsuarioBase {
  rol: "cooperativa";
  cooperativaId: Id; // FK Cooperativa, obligatorio
}

export type Usuario = Comprador | UsuarioCooperativa;
```

### Cooperativa

```ts
export interface Cooperativa {
  id: Id;
  nombre: string; // único
  activa: boolean;
  creadaEn: FechaISO;
  actualizadaEn: FechaISO;
}
```

### Producto

```ts
export interface Producto {
  id: Id;
  cooperativaId: Id; // FK Cooperativa
  nombre: string;
  descripcion?: string;
  precioUnitario: Centavos; // entero >= 0, precio actual
  stockDisponible: number; // entero >= 0
  activo: boolean; // baja lógica ABM
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}
```

### Pedido

```ts
export interface Pedido {
  id: Id;
  compradorId: Id; // FK Usuario, rol comprador
  cooperativaId: Id; // FK Cooperativa, inmutable tras creación
  estado: EstadoPedido;
  total: Centavos; // suma de subtotales; calculado
  confirmadoEn?: FechaISO; // presente cuando estado != "borrador"
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}
```

### ItemPedido

Snapshot de precio para preservar coherencia histórica.

```ts
export interface ItemPedido {
  id: Id;
  pedidoId: Id; // FK Pedido
  productoId: Id; // FK Producto
  cantidad: number; // entero > 0
  precioUnitario: Centavos; // snapshot al agregar/confirmar
  subtotal: Centavos; // cantidad * precioUnitario
}
```

## Relaciones

| Relación                         | Cardinalidad | Clave/FK                                             | Notas                                        |
| -------------------------------- | -----------: | ---------------------------------------------------- | -------------------------------------------- |
| Cooperativa - UsuarioCooperativa |          1:N | `UsuarioCooperativa.cooperativaId -> Cooperativa.id` | Solo usuarios rol `cooperativa`.             |
| Cooperativa - Producto           |          1:N | `Producto.cooperativaId -> Cooperativa.id`           | Producto pertenece a una sola cooperativa.   |
| Cooperativa - Pedido             |          1:N | `Pedido.cooperativaId -> Cooperativa.id`             | Pedido pertenece a una sola cooperativa.     |
| Comprador - Pedido               |          1:N | `Pedido.compradorId -> Usuario.id`                   | Usuario debe ser `Comprador` activo.         |
| Pedido - ItemPedido              |          1:N | `ItemPedido.pedidoId -> Pedido.id`                   | Composición; ítems no existen sin pedido.    |
| Producto - ItemPedido            |          1:N | `ItemPedido.productoId -> Producto.id`               | Referencia producto; ítem conserva snapshot. |

## Claves e índices sugeridos

- **PK**: `id` en todas las entidades.
- **Únicos**: `Usuario.email`, `Cooperativa.nombre`.
- **Único recomendado**: `(pedidoId, productoId)` en `ItemPedido`; agregar mismo producto actualiza cantidad.
- **Índices**: `Usuario.cooperativaId`, `Producto.cooperativaId`, `Producto.activo`, `Pedido.compradorId`, `Pedido.cooperativaId`, `Pedido.estado`, `ItemPedido.pedidoId`, `ItemPedido.productoId`.

## Reglas de integridad

### Identidad y roles

- `Usuario.email` único, obligatorio, normalizado.
- `UsuarioCooperativa.cooperativaId` obligatorio y FK válida a `Cooperativa` activa/existente.
- `Comprador` no tiene `cooperativaId`.
- `Pedido.compradorId` referencia un `Comprador` activo.

### Coherencia de cooperativa

- `Pedido.cooperativaId` se fija al crear el pedido y **no cambia**.
- El pedido se crea para una cooperativa explícita, o la cooperativa queda determinada por el primer producto agregado; esa regla debe ser consistente en la API.
- Todo `ItemPedido` debe referenciar un `Producto` con `Producto.cooperativaId === Pedido.cooperativaId`.
- No se permiten ítems de distintas cooperativas en un mismo pedido.

### Stock y productos

- `Producto.stockDisponible >= 0`, entero.
- `Producto.precioUnitario >= 0`, entero en centavos.
- Solo productos `activo === true` y de la cooperativa del pedido pueden agregarse.
- **Borrador**: no descuenta stock; permite editar ítems.
- **Confirmación**: operación atómica/transaccional. Revalida existencia, pertenencia a cooperativa, actividad y stock de cada ítem; si falta stock, falla toda la confirmación sin efectos parciales. Al confirmar, descuenta stock y fija snapshots/precios/subtotales/total.
- No se modela reposición de stock por cancelación en MVP.

### Pedido e ítems

- `ItemPedido.cantidad > 0`, entero.
- `ItemPedido.subtotal === cantidad * precioUnitario`.
- `Pedido.total === suma(ItemPedido.subtotal)`.
- Pedido `confirmado` (o posterior) debe tener al menos un ítem.
- Cambios en `Producto.precioUnitario` no afectan ítems/pedidos existentes.

### Estados y permisos

Transiciones permitidas:

```text
borrador  -> confirmado  (comprador dueño)
confirmado -> recibido   (usuario cooperativa dueña)
recibido  -> preparado   (usuario cooperativa dueña)
preparado -> entregado   (usuario cooperativa dueña)
```

- Cualquier otra transición se rechaza.
- Solo el comprador dueño puede crear borrador, modificar ítems en `borrador` y confirmar.
- Solo usuarios de la cooperativa dueña (`Pedido.cooperativaId`) pueden aplicar cambios de gestión.
- Desde `confirmado` en adelante, el comprador no modifica ítems.

## Fuera de alcance MVP

- Panel de ventas por producto/mes.
- Pagos, facturación, envíos, direcciones.
- Carritos multi-cooperativa.
- Cancelaciones/devoluciones con reposición de stock.
- Auditoría detallada, notificaciones, CI/README.

---

## Contrato REST - Flujo de pedidos (MVP)

Supuestos: autenticación simple ya resuelta; la API identifica al usuario autenticado (`usuarioId`, `rol`, `cooperativaId` si aplica). Todos los errores usan `{ "error": "string" }`. Fechas en ISO 8601, montos en centavos enteros.

### Recurso `Pedido` (respuesta)

```json
{
  "id": "uuid-pedido",
  "compradorId": "uuid-comprador",
  "cooperativaId": "uuid-cooperativa",
  "estado": "borrador",
  "total": 450000,
  "confirmadoEn": null,
  "creadoEn": "2026-12-02T12:00:00.000Z",
  "actualizadoEn": "2026-12-02T12:00:00.000Z",
  "items": [
    {
      "id": "uuid-item",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto",
      "cantidad": 2,
      "precioUnitario": 150000,
      "subtotal": 300000
    }
  ]
}
```

---

### 1) Crear pedido (borrador)

| Campo | Valor |
|---|---|
| Método | `POST` |
| Ruta | `/pedidos` |
| Auth | Requerida. Rol: `comprador`. |
| Descripción | Crea un pedido en estado `borrador` para una cooperativa, con ítems iniciales. No descuenta stock. |

**Body (ejemplo)**

```json
{
  "cooperativaId": "uuid-cooperativa",
  "items": [
    { "productoId": "uuid-producto-1", "cantidad": 2 },
    { "productoId": "uuid-producto-2", "cantidad": 1 }
  ]
}
```

**Respuesta exitosa**

- Código: `201 Created`

```json
{
  "id": "uuid-pedido",
  "compradorId": "uuid-comprador",
  "cooperativaId": "uuid-cooperativa",
  "estado": "borrador",
  "total": 450000,
  "confirmadoEn": null,
  "creadoEn": "2026-12-02T12:00:00.000Z",
  "actualizadoEn": "2026-12-02T12:00:00.000Z",
  "items": [
    {
      "id": "uuid-item-1",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto-1",
      "cantidad": 2,
      "precioUnitario": 150000,
      "subtotal": 300000
    },
    {
      "id": "uuid-item-2",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto-2",
      "cantidad": 1,
      "precioUnitario": 150000,
      "subtotal": 150000
    }
  ]
}
```

**Errores**

| Código | Cuerpo | Cuándo |
|---:|---|---|
| 400 | `{ "error": "El cuerpo de la solicitud es inválido" }` | JSON mal formado, campos faltantes, tipos inválidos, `cantidad <= 0`, `items` vacío, más de 50 ítems, `cantidad > 1000` o `productoId` repetido. |
| 401 | `{ "error": "No autenticado" }` | Falta o es inválida la autenticación. |
| 403 | `{ "error": "No autorizado" }` | Usuario autenticado no es `comprador` activo. |
| 404 | `{ "error": "Cooperativa no encontrada" }` | `cooperativaId` no existe o está inactiva. |
| 404 | `{ "error": "Producto no encontrado" }` | Algún `productoId` no existe. |
| 409 | `{ "error": "El producto no pertenece a la cooperativa del pedido" }` | Producto existe pero su `cooperativaId` no coincide. |
| 409 | `{ "error": "El producto no está activo" }` | Producto inactivo en ABM. |
| 500 | `{ "error": "Error interno del servidor" }` | Falla inesperada; detalle solo en log. |

---

### 2) Confirmar pedido

| Campo | Valor |
|---|---|
| Método | `POST` |
| Ruta | `/pedidos/:pedidoId/confirmar` |
| Auth | Requerida. Rol: `comprador` dueño del pedido. |
| Descripción | Confirma un pedido `borrador`. Revalida ítems, stock y cooperativa; descuenta stock atómicamente; cambia estado a `confirmado`. |

**Parámetros de ruta**

| Parámetro | Tipo | Descripción |
|---|---|---|
| `pedidoId` | `Id` (UUID) | Identificador del pedido. |

**Body**

Sin body.

**Respuesta exitosa**

- Código: `200 OK`

```json
{
  "id": "uuid-pedido",
  "compradorId": "uuid-comprador",
  "cooperativaId": "uuid-cooperativa",
  "estado": "confirmado",
  "total": 450000,
  "confirmadoEn": "2026-12-02T12:05:00.000Z",
  "creadoEn": "2026-12-02T12:00:00.000Z",
  "actualizadoEn": "2026-12-02T12:05:00.000Z",
  "items": [
    {
      "id": "uuid-item-1",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto-1",
      "cantidad": 2,
      "precioUnitario": 150000,
      "subtotal": 300000
    },
    {
      "id": "uuid-item-2",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto-2",
      "cantidad": 1,
      "precioUnitario": 150000,
      "subtotal": 150000
    }
  ]
}
```

**Errores**

| Código | Cuerpo | Cuándo |
|---:|---|---|
| 400 | `{ "error": "pedidoId inválido" }` | Formato de ID inválido. |
| 401 | `{ "error": "No autenticado" }` | Falta o es inválida la autenticación. |
| 403 | `{ "error": "No autorizado" }` | No es comprador dueño del pedido. |
| 404 | `{ "error": "Pedido no encontrado" }` | Pedido inexistente. |
| 404 | `{ "error": "Cooperativa no encontrada" }` | La cooperativa del pedido no existe o está inactiva. |
| 404 | `{ "error": "Producto no encontrado" }` | Algún producto del pedido dejó de existir antes de confirmar. |
| 409 | `{ "error": "El pedido no está en estado borrador" }` | Transición inválida; solo `borrador -> confirmado`. |
| 409 | `{ "error": "El pedido no tiene ítems" }` | Pedido vacío. |
| 409 | `{ "error": "Stock insuficiente para el producto" }` | Algún ítem supera stock disponible al confirmar. |
| 409 | `{ "error": "El producto no pertenece a la cooperativa del pedido" }` | Incoherencia de cooperativa detectada al confirmar. |
| 409 | `{ "error": "El producto no está activo" }` | Producto dado de baja antes de confirmar. |
| 500 | `{ "error": "Error interno del servidor" }` | Falla inesperada; detalle solo en log. |

---

### 3) Consultar pedido

| Campo | Valor |
|---|---|
| Método | `GET` |
| Ruta | `/pedidos/:pedidoId` |
| Auth | Requerida. Rol: `comprador` dueño o `cooperativa` dueña del pedido. |
| Descripción | Obtiene el detalle de un pedido con sus ítems. |

> Estado de implementación: pendiente. La ruta todavía no existe en el backend ni en `docs/openapi.yaml`.

**Parámetros de ruta**

| Parámetro | Tipo | Descripción |
|---|---|---|
| `pedidoId` | `Id` (UUID) | Identificador del pedido. |

**Respuesta exitosa**

- Código: `200 OK`

```json
{
  "id": "uuid-pedido",
  "compradorId": "uuid-comprador",
  "cooperativaId": "uuid-cooperativa",
  "estado": "confirmado",
  "total": 450000,
  "confirmadoEn": "2026-12-02T12:05:00.000Z",
  "creadoEn": "2026-12-02T12:00:00.000Z",
  "actualizadoEn": "2026-12-02T12:05:00.000Z",
  "items": [
    {
      "id": "uuid-item-1",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto-1",
      "cantidad": 2,
      "precioUnitario": 150000,
      "subtotal": 300000
    }
  ]
}
```

**Errores**

| Código | Cuerpo | Cuándo |
|---:|---|---|
| 400 | `{ "error": "pedidoId inválido" }` | Formato de ID inválido. |
| 401 | `{ "error": "No autenticado" }` | Falta o es inválida la autenticación. |
| 403 | `{ "error": "No autorizado" }` | Usuario no es dueño comprador ni cooperativa dueña. |
| 404 | `{ "error": "Pedido no encontrado" }` | Pedido inexistente. |
| 500 | `{ "error": "Error interno del servidor" }` | Falla inesperada; detalle solo en log. |

---

### 4) Cambiar estado del pedido (gestión cooperativa)

| Campo | Valor |
|---|---|
| Método | `PATCH` |
| Ruta | `/pedidos/:pedidoId/estado` |
| Auth | Requerida. Rol: `cooperativa` dueña del pedido. |
| Descripción | Cambia el estado de gestión del pedido. Solo permite `recibido`, `preparado`, `entregado` según transición válida. |

**Parámetros de ruta**

| Parámetro | Tipo | Descripción |
|---|---|---|
| `pedidoId` | `Id` (UUID) | Identificador del pedido. |

**Body (ejemplo)**

```json
{
  "estado": "recibido"
}
```

Valores permitidos en body: `"recibido" | "preparado" | "entregado"`.

**Respuesta exitosa**

- Código: `200 OK`

```json
{
  "id": "uuid-pedido",
  "compradorId": "uuid-comprador",
  "cooperativaId": "uuid-cooperativa",
  "estado": "recibido",
  "total": 450000,
  "confirmadoEn": "2026-12-02T12:05:00.000Z",
  "creadoEn": "2026-12-02T12:00:00.000Z",
  "actualizadoEn": "2026-12-02T12:30:00.000Z",
  "items": [
    {
      "id": "uuid-item-1",
      "pedidoId": "uuid-pedido",
      "productoId": "uuid-producto-1",
      "cantidad": 2,
      "precioUnitario": 150000,
      "subtotal": 300000
    }
  ]
}
```

**Errores**

| Código | Cuerpo | Cuándo |
|---:|---|---|
| 400 | `{ "error": "pedidoId inválido" }` | Formato de ID inválido. |
| 400 | `{ "error": "El estado es inválido" }` | `estado` ausente, mal formado o fuera de `recibido`, `preparado`, `entregado`. |
| 400 | `{ "error": "El cuerpo de la solicitud es inválido" }` | JSON mal formado. |
| 401 | `{ "error": "No autenticado" }` | Falta o es inválida la autenticación. |
| 403 | `{ "error": "No autorizado" }` | Usuario no es de la cooperativa dueña del pedido. |
| 404 | `{ "error": "Pedido no encontrado" }` | Pedido inexistente. |
| 409 | `{ "error": "Transición de estado inválida" }` | No respeta `confirmado->recibido->preparado->entregado`, o intenta cambiar desde `borrador`. |
| 500 | `{ "error": "Error interno del servidor" }` | Falla inesperada; detalle solo en log. |

---

### 5) Listar productos por cooperativa

| Campo | Valor |
|---|---|
| Método | `GET` |
| Ruta | `/productos` |
| Auth | No requerida. |
| Descripción | Lista productos activos de una cooperativa, paginados de a 20. |

**Parámetros de consulta**

| Parámetro | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `cooperativaId` | `Id` (UUID) | Sí | Cooperativa cuyos productos se listan. Si el formato es inválido, responde `400`. |
| `pagina` | entero `>= 1` | No | Página solicitada. Por defecto `1`. Si es inválida, responde `400`. |

**Ejemplo**

```http
GET /productos?cooperativaId=11111111-1111-4111-8111-111111111111&pagina=1
```

**Respuesta exitosa**

- Código: `200 OK`

```json
{
  "productos": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "cooperativaId": "11111111-1111-4111-8111-111111111111",
      "nombre": "Miel",
      "descripcion": "Miel de abeja artesanal",
      "precioUnitario": 150000,
      "stockDisponible": 100
    }
  ],
  "paginacion": {
    "pagina": 1,
    "porPagina": 20,
    "total": 1,
    "totalPaginas": 1
  }
}
```

**Errores**

| Código | Cuerpo | Cuándo |
|---:|---|---|
| 400 | `{ "error": "cooperativaId inválido" }` | `cooperativaId` ausente, repetido o con formato distinto de UUID. |
| 400 | `{ "error": "pagina inválida" }` | `pagina` presente pero vacía, no entera, menor a `1` o fuera del rango seguro. |
| 500 | `{ "error": "Error interno del servidor" }` | Falla inesperada; detalle solo en log. |

**Decisiones del endpoint**

- Solo se listan productos con `activo === true`.
- El tamaño de página es fijo: `20`.
- Se devuelven únicamente las columnas necesarias para el front: `id`, `cooperativaId`, `nombre`, `descripcion`, `precioUnitario` y `stockDisponible`. No se exponen `creadoEn`, `actualizadoEn` ni `activo`.
- Una página fuera del rango devuelve `productos: []` manteniendo `total` y `totalPaginas`.
- Un UUID válido de una cooperativa inexistente devuelve `200` con lista vacía y `total: 0`.

---

## Reglas del contrato

- **Inmutabilidad**: `cooperativaId` y `compradorId` no cambian. `items` no se modifican desde `confirmado`.
- **Transiciones válidas**: `borrador->confirmado` (comprador), `confirmado->recibido->preparado->entregado` (cooperativa). Cualquier otra: `409`.
- **Atomicidad en confirmación**: validación de stock y descuento en una transacción; sin efectos parciales.
- **Seguridad**: nunca exponer `contrasenaHash`. El detalle interno de errores 500 va solo a logs.

## Estructura propuesta - Módulo pedidos (MVP)

Estructura simple, modular y alineada a `AGENTS.md`: rutas, controladores, servicios y validaciones separados; nombres del dominio en español; sin dependencias nuevas.

```text
src/
  app.ts                          # App Express: middlewares, rutas, manejador de errores
  servidor.ts                     # Arranque HTTP; separado para Supertest
  compartido/
    errores/
      error-aplicacion.ts         # Error controlado: codigoHttp + mensaje -> { "error": "string" }
      manejador-errores.ts        # Middleware final: mapea errores y responde 500 genérico
    middleware/
      autenticacion-simple.ts     # Contexto MVP: usuarioId, rol, cooperativaId
    tipos/
      autenticacion.ts            # Tipo UsuarioAutenticado
  modulos/
    pedidos/
      pedidos.rutas.ts            # Contrato HTTP: POST /, POST /:id/confirmar, GET /:id, PATCH /:id/estado
      pedidos.controlador.ts      # HTTP in/out; delega a validación/servicio
      pedidos.servicio.ts         # Reglas de negocio, permisos, transiciones, atomicidad
      pedidos.validacion.ts       # Validación runtime de body/params; datos tipados o 400
      pedidos.repositorio.ts      # Interfaz + memoria; confirmación atómica de stock/estado
      pedidos.tipos.ts            # DTOs request/response del módulo
  tipos/
    dominio.ts                    # Tipos/enums aprobados en Paso 1
tests/
  pedidos/
    crear-pedido.test.ts
    confirmar-pedido.test.ts
    consultar-pedido.test.ts
    cambiar-estado-pedido.test.ts
docs/
  api-pedidos.md
  cadena.md
  bitacora-m2.md
```

## Responsabilidad por capa

| Capa / archivo | Responsabilidad | Qué no hace |
|---|---|---|
| `app.ts` / `servidor.ts` | `app.ts` configura Express y montaje; `servidor.ts` inicia el listener. Separación útil para Supertest. | No contiene reglas de negocio. |
| `tipos/dominio.ts` | Tipos/enums del modelo aprobado (Paso 1). | No valida runtime ni accede a datos. |
| `compartido/errores/error-aplicacion.ts` | Error controlado con `codigoHttp` y `mensaje` para respuestas consistentes. | No conoce rutas específicas. |
| `compartido/errores/manejador-errores.ts` | Middleware final: mapea errores conocidos a `{ "error": "string" }`; 500 genérico con log interno. | No decide reglas de negocio. |
| `compartido/middleware/autenticacion-simple.ts` | Resuelve contexto MVP del usuario autenticado (`usuarioId`, `rol`, `cooperativaId`). | No implementa auth compleja/JWT. |
| `compartido/tipos/autenticacion.ts` | Tipo `UsuarioAutenticado` para el request. | No lógica. |
| `pedidos.rutas.ts` | Declara endpoints del contrato y encadena middlewares/controladores. | No valida reglas profundas ni accede a datos. |
| `pedidos.controlador.ts` | Orquesta HTTP: extrae input, invoca validación/servicio, responde status/JSON; delega con `next`. | No aplica reglas de dominio ni persistencia. |
| `pedidos.servicio.ts` | Lógica MVP: permisos, cooperativa única, estados válidos, creación borrador, confirmación atómica, consulta y cambio de estado. | No parsea `req/res`. |
| `pedidos.validacion.ts` | Validación runtime de entrada (body/params, tipos, campos requeridos, rangos). | No consulta BD ni verifica transiciones persistidas. |
| `pedidos.repositorio.ts` | Interfaz de acceso a datos e implementación en memoria para MVP; punto de atomicidad en confirmación. | No contiene HTTP ni reglas de autorización. |
| `pedidos.tipos.ts` | DTOs/tipos del módulo para entradas y respuestas. | No lógica runtime. |
| `tests/pedidos/*.test.ts` | Tests por endpoint con Vitest/Supertest; base para reproducir bugs antes de arreglar. | No código de producción. |

## Flujo por petición

```text
Request HTTP
  -> pedidos.rutas.ts
  -> autenticacion-simple.ts
  -> pedidos.validacion.ts
  -> pedidos.controlador.ts
  -> pedidos.servicio.ts
  -> pedidos.repositorio.ts
  -> controlador/respuesta o manejador-errores.ts
```

## Criterios aplicados

- **Simple y modular**: se eliminó `respuesta-error.ts` para evitar duplicar responsabilidades; alcanza con `ErrorAplicacion` + `manejador-errores`.
- **MVP**: repositorio en memoria detrás de interfaz; confirmación atómica en una operación crítica (revalida, descuenta stock, cambia estado).
- **AGENTS.md**: separación por capas, nombres en español, sin dependencias nuevas sin explicarlo; cambios a registrar en `docs/cadena.md`.

## Diseño de implementación - Paso 4: Crear y confirmar pedido

Alcance: `POST /pedidos` y `POST /pedidos/:pedidoId/confirmar`, según contrato aprobado. Sin dependencias nuevas; TypeScript estricto; rutas, controladores, servicios y validaciones separados.

### 1. Objetivo del paso

- Implementar la creación de pedido en estado inicial `borrador`, sin descontar stock.
- Implementar la confirmación explícita del pedido por el comprador dueño, con validación final y descuento atómico de stock.
- Garantizar respuestas de error con formato `{ "error": "string" }` y códigos HTTP del contrato.

### 2. Diseño por capa

| Capa | Responsabilidad en este paso | Entradas | Salidas / Efectos |
|---|---|---|---|
| `pedidos.rutas.ts` | Exponer `POST /` y `POST /:pedidoId/confirmar`, con autenticación simple previa al controlador. | Request HTTP | Delegación al controlador. |
| `pedidos.validacion.ts` | Validar forma y tipos del input. No consulta persistencia. | `body`, `params` | DTO tipado o `ErrorAplicacion` 400. |
| `pedidos.controlador.ts` | Orquestar HTTP: tomar input validado, invocar servicio, responder 201/200; delegar errores a `next`. | `req`, `res`, `next` | Respuesta JSON o error propagado. |
| `pedidos.servicio.ts` | Aplicar reglas de negocio/autorización: rol dueño, cooperativa existente/activa, existencia de productos, coherencia de pedido, confirmación atómica. | Usuario autenticado + DTO/ID | `PedidoRespuesta` o `ErrorAplicacion`. |
| `pedidos.repositorio.ts` | Acceso a datos y atomicidad. En MVP, memoria; la confirmación revalida y muta stock+estado en una operación crítica sin efectos parciales. | Datos validados por servicio | Pedido persistido/actualizado o error de dominio. |
| `compartido/errores/*` | Normalizar errores. | `ErrorAplicacion` o error desconocido | `{ "error": "string" }` con código HTTP; 500 genérico sin detalles sensibles. |

### 3. Flujo `POST /pedidos` (crear borrador)

1. **Autenticación**: middleware resuelve `usuarioId`, `rol`, `cooperativaId`, `activo`. Si falta contexto válido, `401`.
2. **Validación de entrada**:
   - `body` debe ser objeto.
   - `cooperativaId` debe ser UUID válido.
   - `items` debe ser arreglo no vacío.
   - Cada ítem: `productoId` UUID válido, `cantidad` entero > 0.
   - **Ítems duplicados**: si se repite el mismo `productoId`, se rechaza con `400 { "error": "El cuerpo de la solicitud es inválido" }`. Esto evita ambigüedad y previene falsos `404` por comparar longitudes con listas deduplicadas.
3. **Autorización**: usuario autenticado, `rol = comprador` y `activo = true`; si no, `403`.
4. **Reglas de negocio**:
   - Cooperativa existe y está activa; si no, `404 Cooperativa no encontrada`.
   - Todos los productos existen; si falta alguno, `404 Producto no encontrado`. La verificación de existencia usa IDs únicos.
   - Cada producto pertenece a `cooperativaId` del pedido; si no, `409 El producto no pertenece a la cooperativa del pedido`.
   - Cada producto está activo; si no, `409 El producto no está activo`.
5. **Persistencia**:
   - Crea pedido con `estado = "borrador"`, `confirmadoEn = null`, `total` calculado.
   - Genera ítems con snapshot `precioUnitario` y `subtotal`.
   - No descuenta stock.
6. **Respuesta**: `201 Created` con pedido e ítems.

### 4. Flujo `POST /pedidos/:pedidoId/confirmar`

1. **Autenticación**: contexto válido requerido; si falta, `401`.
2. **Validación de entrada**: `pedidoId` UUID válido; si no, `400 { "error": "pedidoId inválido" }`. Sin body.
3. **Autorización**: usuario autenticado, `rol = comprador`, `activo = true`; si no, `403`. Debe ser dueño del pedido (`pedido.compradorId === usuario.usuarioId`); si no, `403`.
4. **Reglas previas de negocio**:
   - Pedido existe; si no, `404 Pedido no encontrado`.
   - Cooperativa del pedido existe y está activa; si no, `404 { "error": "Cooperativa no encontrada" }`. Esta verificación evita confirmar pedidos asociados a cooperativas inactivas o inconsistentes.
5. **Confirmación atómica en repositorio/servicio**:
   - Revalida `estado === "borrador"`; si no, `409 El pedido no está en estado borrador`.
   - Revalida que tenga al menos un ítem; si no, `409 El pedido no tiene ítems`.
   - Por cada ítem, revalida: producto existe, pertenece a la cooperativa del pedido, está activo, tiene `stockDisponible >= cantidad`.
   - Si alguna validación falla, no aplica cambios parciales.
   - Si todo es válido, descuenta stock, setea `estado = "confirmado"`, `confirmadoEn = ahora`, actualiza `actualizadoEn` y `total`.
6. **Respuesta**: `200 OK` con pedido confirmado.

### 5. Matriz de validaciones y errores

| Endpoint | Caso | Código | Error |
|---|---|---:|---|
| POST /pedidos | Body mal formado / campos faltantes / tipos inválidos / `cantidad <= 0` / `items` vacío / `productoId` duplicado | 400 | `"El cuerpo de la solicitud es inválido"` |
| POST /pedidos | Sin contexto autenticado válido | 401 | `"No autenticado"` |
| POST /pedidos | Usuario no comprador o inactivo | 403 | `"No autorizado"` |
| POST /pedidos | Cooperativa inexistente/inactiva | 404 | `"Cooperativa no encontrada"` |
| POST /pedidos | Producto inexistente | 404 | `"Producto no encontrado"` |
| POST /pedidos | Producto de otra cooperativa | 409 | `"El producto no pertenece a la cooperativa del pedido"` |
| POST /pedidos | Producto inactivo | 409 | `"El producto no está activo"` |
| POST /pedidos/:pedidoId/confirmar | `pedidoId` inválido | 400 | `"pedidoId inválido"` |
| POST /pedidos/:pedidoId/confirmar | Sin contexto autenticado válido | 401 | `"No autenticado"` |
| POST /pedidos/:pedidoId/confirmar | No comprador activo o no dueño del pedido | 403 | `"No autorizado"` |
| POST /pedidos/:pedidoId/confirmar | Pedido inexistente | 404 | `"Pedido no encontrado"` |
| POST /pedidos/:pedidoId/confirmar | Cooperativa del pedido inexistente/inactiva | 404 | `"Cooperativa no encontrada"` |
| POST /pedidos/:pedidoId/confirmar | Pedido no está en borrador | 409 | `"El pedido no está en estado borrador"` |
| POST /pedidos/:pedidoId/confirmar | Pedido sin ítems | 409 | `"El pedido no tiene ítems"` |
| POST /pedidos/:pedidoId/confirmar | Stock insuficiente | 409 | `"Stock insuficiente para el producto"` |
| POST /pedidos/:pedidoId/confirmar | Producto de otra cooperativa | 409 | `"El producto no pertenece a la cooperativa del pedido"` |
| POST /pedidos/:pedidoId/confirmar | Producto inactivo | 409 | `"El producto no está activo"` |
| Ambos | Falla inesperada | 500 | `"Error interno del servidor"` |

### 6. Reglas de consistencia y seguridad

- **Estado inicial**: todo pedido creado por `POST /pedidos` inicia en `borrador`.
- **Stock**: no se descuenta en creación; se descuenta solo en confirmación exitosa.
- **Atomicidad**: la confirmación es todo-o-nada; ante cualquier conflicto de stock/estado/producto/cooperativa, no hay mutaciones parciales.
- **Inmutabilidad**: `compradorId` y `cooperativaId` no cambian; ítems no se modifican después de confirmado.
- **Auth/AuthZ**: `401` para falta/invalidez de autenticación; `403` para usuario autenticado sin permiso/rol/pertenencia válida.
- **Errores**: cuerpo siempre `{ "error": "string" }`; no exponer `contrasenaHash`, stack traces, SQL, ni detalles internos. Los 500 se registran en log interno.
- **Sin dependencias nuevas**: validaciones con código propio; cualquier dependencia futura se documenta antes.
