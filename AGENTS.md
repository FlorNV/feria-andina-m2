# Feria Andina - Módulo 2

## Objetivo

Construir una API REST de pedidos paso a paso, usando los documentos aprobados en `docs/` como fuente de contexto.

## Stack

- Node.js
- Express
- TypeScript estricto
- Vitest y Supertest

## Convenciones

- Usar nombres del dominio en español.
- Mantener rutas, controladores, servicios y validaciones separados.
- Escribir primero un test cuando se investiga un error.
- No cambiar contratos públicos para hacer pasar un test.
- Registrar las decisiones y correcciones en `docs/cadena.md`.
- Ejecutar `npm test` y `npm run lint` después de los cambios.

## No hacer

- No implementar toda la API en un solo paso.
- No avanzar sin revisar el resultado del paso anterior.
- No agregar dependencias nuevas sin explicarlo.

Dos roles, cooperativa y comprador, con login simple.
ABM de productos con stock.

Un comprador arma un pedido y lo confirma.

La cooperativa cambia el estado del pedido: recibido, preparado, entregado.

Panel con ventas por producto y por mes.

Tests, pipeline de CI y README.
