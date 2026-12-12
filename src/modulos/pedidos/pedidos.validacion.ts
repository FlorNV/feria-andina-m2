import { ErrorAplicacion } from "../../compartido/errores/error-aplicacion";
import { esUuid } from "../../compartido/validaciones/identificadores";
import {
  CambiarEstadoPedidoDto,
  CrearPedidoDto,
  EstadoGestionPedido,
} from "./pedidos.tipos";

const MAXIMO_ITEMS_POR_PEDIDO = 50;
const MAXIMO_CANTIDAD_POR_ITEM = 1000;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esCantidadValida(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isSafeInteger(valor) &&
    valor > 0 &&
    valor <= MAXIMO_CANTIDAD_POR_ITEM
  );
}

export function validarCrearPedido(body: unknown): CrearPedidoDto {
  if (!esObjeto(body)) {
    throw new ErrorAplicacion(400, "El cuerpo de la solicitud es inválido");
  }

  const { cooperativaId, items } = body;

  if (
    !esUuid(cooperativaId) ||
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > MAXIMO_ITEMS_POR_PEDIDO
  ) {
    throw new ErrorAplicacion(400, "El cuerpo de la solicitud es inválido");
  }

  const productosVistos = new Set<string>();
  const itemsValidados = items.map((item) => {
    if (
      !esObjeto(item) ||
      !esUuid(item.productoId) ||
      !esCantidadValida(item.cantidad)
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

function esEstadoGestionPedido(valor: unknown): valor is EstadoGestionPedido {
  return valor === "recibido" || valor === "preparado" || valor === "entregado";
}

export function validarCambiarEstadoPedido(
  body: unknown,
): CambiarEstadoPedidoDto {
  if (!esObjeto(body) || !esEstadoGestionPedido(body.estado)) {
    throw new ErrorAplicacion(400, "El estado es inválido");
  }
  return { estado: body.estado };
}

export function validarPedidoId(pedidoId: unknown): string {
  if (!esUuid(pedidoId)) {
    throw new ErrorAplicacion(400, "pedidoId inválido");
  }
  return pedidoId;
}
