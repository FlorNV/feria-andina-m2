# Catálogo frontend - Feria Andina

## Objetivo

Mostrar el catálogo de productos activos de una cooperativa usando React, TypeScript estricto, Redux Toolkit y CSS Modules.

## Estructura

```text
frontend/src/
  aplicacion/
    tienda.ts
    hooks.ts
  modulos/catalogo/
    catalogo.tipos.ts
    catalogoSlice.ts
    Catalogo.tsx
    Catalogo.module.css
    TarjetaProducto.tsx
    TarjetaProducto.module.css
    TarjetaProducto.test.tsx
  pruebas/configuracion.ts
```

## Uso

```bash
cd frontend
npm install
npm run dev
```

El servidor de Vite redirige `/productos` a `http://localhost:3000`, por lo que el backend debe estar corriendo con `npm run dev` desde la raíz.

Otros comandos:

```bash
npm test
npm run test:watch
npm run typecheck
npm run build
```

No se usan archivos `.env`.

## Contrato consumido

El thunk `cargarProductos` consume la respuesta paginada de `GET /productos`:

```json
{
  "productos": [
    {
      "id": "uuid",
      "cooperativaId": "uuid",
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

Los type guards del slice validan exactamente `productos` y `paginacion` antes de guardar la respuesta.

## Estado del slice `catalogo`

| Estado | Significado |
|---|---|
| `inactivo` | Estado inicial, antes de despachar la carga. |
| `cargando` | El thunk está en ejecución. |
| `exitoso` | Se recibieron productos y paginación. |
| `fallido` | La carga falló; `error` contiene un mensaje controlado. |

El estado también guarda `productos`, `paginacion` y `error`.

## Componentes

### `Catalogo`

Props:

| Prop | Tipo | Descripción |
|---|---|---|
| `cooperativaId` | `string` | UUID de la cooperativa cuyos productos se listan. |

Usa `useAppDispatch` y `useAppSelector`. Renderiza estados de carga, error, catálogo vacío o la grilla de productos. Cada producto se renderiza con `key={producto.id}`.

### `TarjetaProducto`

Props:

| Prop | Tipo | Descripción |
|---|---|---|
| `producto` | `ProductoCatalogo` | Producto a mostrar. |

Muestra:

- nombre en un `h3`;
- precio formateado en pesos argentinos;
- `Stock: N` si hay stock;
- `Sin stock` si `stockDisponible === 0`.

El backend envía `precioUnitario` en centavos. La tarjeta lo convierte a pesos dividiendo por `100` y usa:

```ts
new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});
```

Ejemplo: `150000` centavos se muestra como `"$ 1.500,00"`.

## Tests

`TarjetaProducto.test.tsx` cubre:

1. Producto con stock: nombre por rol, precio `"$ 1.500,00"` y texto `Stock: 12`.
2. Producto con stock `0`: muestra `Sin stock` y no muestra `Stock:`.

No se usa `any` en componentes, slice, hooks ni tests.
