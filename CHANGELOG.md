# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Added

- README con stack, instalación, scripts, variables, endpoints y flujo de prueba.
- Especificación OpenAPI para los endpoints implementados de productos y pedidos.

### Changed

- Contrato y cadena de decisiones alineados con el código real: límites de pedido, duplicados, errores de confirmación y estado de `GET /pedidos/:pedidoId` pendiente.

## [0.2.0] - 2026-12-13

### Added

- Datos semilla y colección Postman para probar pedidos manualmente.
- Endpoint `GET /productos` con paginación y filtrado de productos activos por cooperativa.
- Catálogo frontend con React, Vite, Redux Toolkit y tests de TarjetaProducto.
- Endpoint `PATCH /pedidos/:pedidoId/estado` para las transiciones `confirmado -> recibido -> preparado -> entregado`.
- Tests de integración y unitarios para pedidos y productos.

### Changed

- Validación de productos centralizada en el repositorio de pedidos.
- Repositorio en memoria con aislamiento de datos para evitar mutaciones compartidas.
- Validación de creación de pedidos con máximo de 50 ítems y cantidad máxima de 1000 por ítem.
- Autenticación simple exige headers válidos y `x-usuario-activo` con valor `true` o `false`.

### Fixed

- JSON malformado responde `400` con el formato de error del contrato.
- Headers de autenticación incompletos o inválidos responden `401`.

## [0.1.0] - 2026-12-04

### Added

- Inicialización del backend con Express y TypeScript estricto.
- Autenticación simple por headers para comprador y cooperativa.
- Creación y confirmación de pedidos con validaciones y descuento atómico de stock.
- Manejo uniforme de errores y tests iniciales del flujo de pedidos.
