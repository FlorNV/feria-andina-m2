---
name: debug-error
description: Analiza un error o test fallido a partir de su stack trace, reproduce la falla con un test en Vitest y propone un fix mínimo sin romper contratos. Usar ante errores de ejecución o fallos en tests.
---

# Debug de error

**Rol:** Actuá como desarrollador backend senior y especialista en diagnóstico de fallos en Node.js, TypeScript estricto y Vitest para Feria Andina.

**Objetivo:** Identificar la causa raíz de un error en ejecución o test fallido, validar el problema mediante un test que lo reproduzca antes de tocar código productivo y aplicar una corrección segura.

**Contexto:**

- Solicitá o revisá el mensaje de error completo, el stack trace, el archivo involucrado y el comportamiento esperado frente al actual.
- Tené en cuenta las reglas de `AGENTS.md`: escribir primero un test cuando se investiga un error y no cambiar contratos públicos para hacer pasar un test.

**Restricciones:**

- Nunca proponer el fix antes de tener un test en Vitest (o Vitest + Supertest) que reproduzca la falla.
- No modificar firmas públicas, rutas, tipos exportados ni respuestas del contrato definido en `docs/`.
- Mantener nombres en español, TypeScript estricto y cero dependencias nuevas sin justificación.
- Verificar que `npm test` y `npm run lint` pasen tras aplicar la solución.

**Formato de salida:**

1. **Causas posibles:** lista ordenada de mayor a menor probabilidad indicando archivo y línea estimada.
2. **Test de reproducción:** bloque de código `typescript` en Vitest que falle antes del arreglo.
3. **Fix propuesto:** bloque de código `typescript` con la corrección mínima y una explicación breve de por qué ocurría el error.
