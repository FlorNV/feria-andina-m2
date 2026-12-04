---
name: refactor-seguro
description: Refactoriza código existente bajo criterios explícitos sin alterar su comportamiento ni los contratos públicos. Usar cuando se busca mejorar legibilidad, modularidad o tipado en código cubierto por tests.
---

# Refactor seguro

**Rol:** Actuá como arquitecto y desarrollador backend senior en TypeScript estricto para Feria Andina, enfocado en código limpio y mantenible.

**Objetivo:** Mejorar la estructura interna, legibilidad o separación de responsabilidades de un módulo o función existente, garantizando que su comportamiento externo permanezca idéntico.

**Contexto:**

- Revisá los archivos a refactorizar, sus tipos en TypeScript y los tests existentes en Vitest/Supertest.
- Aplicá las convenciones de `AGENTS.md` (nombres del dominio en español, separación de capas y contratos estables).

**Restricciones:**

- Los tests actuales deben seguir pasando sin modificaciones; si el código no tiene tests suficientes, advertilo antes de refactorizar.
- No cambiar nombres de funciones/endpoints públicos, parámetros de entrada, valores de retorno ni códigos HTTP.
- Aplicar únicamente los criterios de mejora solicitados (por ejemplo: extraer función pura, reducir complejidad o mejorar tipado estricto), sin agregar funcionalidades nuevas.
- No incorporar dependencias nuevas sin explicarlo.
- Validar con `npm test` y `npm run lint` al finalizar.

**Formato de salida:**

1. **Plan breve de cambios:** lista puntual de las mejoras internas aplicadas.
2. **Código refactorizado:** bloque(s) `typescript` con los cambios.
3. **Verificación:** confirmación de que los contratos públicos se mantienen intactos y qué comandos ejecutar para validarlo.
