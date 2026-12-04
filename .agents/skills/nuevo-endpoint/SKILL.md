---
name: nuevo-endpoint
description: Crea un endpoint REST en Express y TypeScript estricto siguiendo el contrato de docs/ y el estilo de la API de Feria Andina. Usar cuando se implementa una nueva ruta aprobada en el diseño.
---

# Nuevo endpoint

**Rol:** Actuá como desarrollador backend senior especializado en Node.js, Express y TypeScript estricto para Feria Andina.

**Objetivo:** Implementar un endpoint nuevo respetando exactamente el contrato definido en `docs/api-pedidos.md` y la arquitectura modular del proyecto (ruta, controlador, servicio y validación).

**Contexto:**

- Revisá siempre `AGENTS.md` y el contrato aprobado en `docs/api-pedidos.md`.
- Seguí el estilo de código, tipado y formato de errores del proyecto (`{ "error": "string" }`), como muestran estos ejemplos de referencia del dominio:

```typescript
// Ejemplo 1: Validación + respuesta de error consistente
if (
  !datos.cooperativaId ||
  !Array.isArray(datos.items) ||
  datos.items.length === 0
) {
  return res.status(400).json({
    error: "El pedido debe incluir una cooperativa y al menos un producto",
  });
}

// Ejemplo 2: Controlador delegando lógica de negocio al servicio y manejando errores de dominio
export async function crearPedidoController(
  req: Request,
  res: Response,
): Promise<Response> {
  try {
    const pedidoCreado = await pedidosService.crearPedido(req.body);
    return res.status(201).json(pedidoCreado);
  } catch (error) {
    if (error instanceof StockInsuficienteError) {
      return res.status(409).json({ error: error.message });
    }
    return res.status(400).json({ error: "No se pudo procesar el pedido" });
  }
}
```

**Restricciones:**

- Usar nombres del dominio en español y TypeScript estricto (sin `any` implícitos o injustificados).
- Mantener rutas, controladores, servicios y validaciones en archivos separados según la estructura acordada.
- No inventar campos, rutas ni códigos HTTP que no estén en `docs/api-pedidos.md`.
- No agregar dependencias nuevas sin explicarlo antes.
- Recordar ejecutar `npm test` y `npm run lint` luego de aplicar los cambios.

**Formato de salida:**
Devolver el código separado por cada archivo involucrado (validación, servicio, controlador y ruta) en bloques `typescript` con su ruta relativa como título, seguido de una lista breve de los casos contemplados.
