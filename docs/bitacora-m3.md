# Bitácora M3 · Catálogo de Feria Andina

## Herramienta usada

OpenCode (con revisión de diseño, implementación y tests) sobre el repositorio del proyecto, respetando `AGENTS.md` y las convenciones del dominio en español.

## Decisiones sobre el código de la IA

### 1. Subproyecto aislado en `frontend/` con carpetas en español (`modulos/catalogo`, `aplicacion`, `pruebas`) y proxy sin `.env`

- Decisión: 🟡 ajustar
- Por qué: Mantener el frontend aislado de la configuración raíz del backend evita conflictos de tipos o lint, y usar proxy de desarrollo evita hardcodear URLs o depender de archivos `.env`.
- Qué cambié: Pedí reemplazar la estructura inicial (`features/`, `app/`, `test/`) por nombres alineados con el backend y `AGENTS.md` (`modulos/catalogo`, `aplicacion`, `pruebas`), además de excluir `frontend/**` en `eslint.config.mjs`.

### 2. Contrato del slice `catalogo` y type guards alineados a la respuesta paginada `{ productos, paginacion }`

- Decisión: 🟢 aceptar
- Por qué: `GET /productos` devuelve un objeto paginado (`productos` y `paginacion`) y precios en centavos enteros; validar la respuesta con type guards sobre `unknown` evita `any` y detecta respuestas inesperadas de forma controlada.
- Qué cambié: Verifiqué que el thunk `cargarProductos` use `URLSearchParams`, conserve `productos` y `paginacion` en el estado, y formatee `precioUnitario / 100` con `Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" })` en `TarjetaProducto`.

### 3. Regla visual de `stockDisponible === 0` («Sin stock») y keys estables por `producto.id`

- Decisión: 🟢 aceptar
- Por qué: Mostrar «Sin stock» cuando el stock es `0` (en lugar de `Stock: 0`) comunica mejor la disponibilidad al comprador, y usar `producto.id` como `key` evita re-renders o estados inconsistentes al filtrar/paginar.
- Qué cambié: Confirmé que `TarjetaProducto` renderice «Sin stock» sin el texto `Stock:` cuando `stockDisponible === 0` y que `Catalogo` use `key={producto.id}` en lugar del índice.

## Prueba de los tests

- Qué rompí a propósito: Cambié temporalmente la condición de stock cero en `TarjetaProducto.tsx` (por ejemplo, haciendo que también mostrara `Stock: 0` o no mostrara `Sin stock` cuando `stockDisponible === 0`).
- Qué test falló: Falló el test de `TarjetaProducto` con `stockDisponible: 0` en `TarjetaProducto.test.tsx`, ya que no encontró el texto `"Sin stock"` o encontró `"Stock: 0"` cuando esperaba que no estuviera. Luego revertí el cambio y volví a correr los tests para dejarlos en verde.

## Lo que sumaría al AGENTS.md

- Aclarar explícitamente el criterio para subproyectos o carpetas separadas (como `frontend/`) respecto a scripts de `lint` y `typecheck` propios, además de los comandos de la raíz.
- Documentar el formato estándar de conversión de montos (`precioUnitario` en centavos a pesos ARS en UI) y la regla de usar type guards en vez de `any` al consumir endpoints desde el frontend.
