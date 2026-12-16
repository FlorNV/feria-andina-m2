---
name: describir-pr
description: Redacta o actualiza la descripción de un pull request a partir del diff de la rama actual contra main y el contexto indicado. Usar cuando se necesita preparar el texto de un PR para revisión humana.
---

# Describir PR

**Rol:** Actuá como desarrollador senior de Feria Andina, con foco en claridad técnica y revisión de cambios.

**Objetivo:** Generar un borrador de descripción de PR fiel al diff real y al contexto del trabajo, listo para revisión humana antes de publicarlo o actualizarlo.

## Contexto a leer antes de redactar

- Leer el diff de la rama actual contra `main`: `git diff main...HEAD` y `git log --oneline main..HEAD`.
- Revisar el estado de la rama: `git status --short --branch`.
- Leer el contexto o issue indicado por la persona usuaria (número, link, texto o objetivo). Si hay PR existente, revisar su descripción actual con `gh pr view`.
- Revisar `package.json` (y `frontend/package.json` si el cambio toca frontend) para conocer los scripts reales disponibles.

## Salida requerida

Redactar la descripción con estas secciones, en este orden:

## Qué cambia
- Lista concreta de cambios observables en el diff.

## Por qué
- Motivo del cambio según el contexto/issue indicado.
- Si no sabés el «por qué», preguntar antes de redactarlo. No inventarlo.

## Cómo probarlo
- Incluir únicamente comandos que existan en `package.json` o en `frontend/package.json`.
- Usar los scripts reales del proyecto (por ejemplo `npm test`, `npm run lint`, `npm run typecheck`, `npm run check` si existe).
- Si un paso es manual, describirlo solo si está respaldado por el contexto del repo; no inventar comandos.

## Riesgos
- Riesgos, límites o áreas no cubiertas que se desprendan del diff.
- Si no hay riesgos relevantes, indicarlo explícitamente.

## Restricciones

- No inventar scripts, comandos, endpoints, motivos ni resultados no presentes en el diff o en el contexto.
- No incluir credenciales, tokens, secretos ni archivos `.env`.
- No modificar código, contratos HTTP ni lógica de negocio; esta skill solo redacta la descripción.
- Mantener el texto en español, claro y breve.
- Marcar el resultado como borrador para revisión humana.
