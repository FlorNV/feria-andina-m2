import { ErrorAplicacion } from "../../compartido/errores/error-aplicacion";
import { CrearPedidoDto } from "./pedidos.tipos";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esUuid(valor: unknown): valor is string {
  return typeof valor === "string" && UUID_REGEX.test(valor);
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}

export function validarCrearPedido(body: unknown): CrearPedidoDto {
  if (!esObjeto(body)) {
    throw new ErrorAplicacion(400, "El cuerpo de la solicitud es inválido");
  }

  const { cooperativaId, items } = body;

  if (!esUuid(cooperativaId) || !Array.isArray(items) || items.length === 0) {
    throw new ErrorAplicacion(400, "El cuerpo de la solicitud es inválido");
  }

  const productosVistos = new Set<string>();
  const itemsValidados = items.map((item) => {
    if (
      !esObjeto(item) ||
      !esUuid(item.productoId) ||
      !esEnteroPositivo(item.cantidad)
    ) {
      throw new ErrorAplicacion(400, "El cuerpo de la solicitud es inválido");
    }

    if (productosVistos.has(item.productoId)) {
      throw new ErrorAplicacion(400, "El cuerpo de la solicitud es inválido");
    }
    productosVistos.add(item.productoId);

    return { productoId: item.productoId, cantidad: item.cantidad };
  });

  return { cooperativaId, items: itemsValidados };
}

export function validarPedidoId(pedidoId: unknown): string {
  if (!esUuid(pedidoId)) {
    throw new ErrorAplicacion(400, "pedidoId inválido");
  }
  return pedidoId;
}
