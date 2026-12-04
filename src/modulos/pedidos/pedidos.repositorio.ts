import { randomUUID } from "crypto";
import { ErrorAplicacion } from "../../compartido/errores/error-aplicacion";
import { Cooperativa, Id, Producto } from "../../tipos/dominio";
import { CrearPedidoDto, PedidoConItems } from "./pedidos.tipos";

interface DatosMemoria {
  cooperativas: Cooperativa[];
  productos: Producto[];
  pedidos: PedidoConItems[];
}

export interface PedidosRepositorio {
  obtenerCooperativaPorId(id: Id): Promise<Cooperativa | null>;
  obtenerProductosPorIds(ids: Id[]): Promise<Producto[]>;
  crearPedido(compradorId: Id, datos: CrearPedidoDto): Promise<PedidoConItems>;
  obtenerPedidoPorId(id: Id): Promise<PedidoConItems | null>;
  confirmarPedido(pedidoId: Id): Promise<PedidoConItems>;
}

export function crearPedidosRepositorioEnMemoria(
  datosIniciales?: Partial<DatosMemoria>,
): PedidosRepositorio {
  const cooperativas = [...(datosIniciales?.cooperativas ?? [])];
  const productos = [...(datosIniciales?.productos ?? [])];
  const pedidos = [...(datosIniciales?.pedidos ?? [])];

  return {
    async obtenerCooperativaPorId(id: Id): Promise<Cooperativa | null> {
      return cooperativas.find((cooperativa) => cooperativa.id === id) ?? null;
    },

    async obtenerProductosPorIds(ids: Id[]): Promise<Producto[]> {
      return productos.filter((producto) => ids.includes(producto.id));
    },

    async crearPedido(compradorId: Id, datos: CrearPedidoDto): Promise<PedidoConItems> {
      const ahora = new Date().toISOString();
      const pedidoId = randomUUID();

      const items = datos.items.map((item) => {
        const producto = productos.find((p) => p.id === item.productoId);
        if (!producto) {
          throw new ErrorAplicacion(404, "Producto no encontrado");
        }
        if (producto.cooperativaId !== datos.cooperativaId) {
          throw new ErrorAplicacion(
            409,
            "El producto no pertenece a la cooperativa del pedido",
          );
        }
        if (!producto.activo) {
          throw new ErrorAplicacion(409, "El producto no está activo");
        }

        return {
          id: randomUUID(),
          pedidoId,
          productoId: producto.id,
          cantidad: item.cantidad,
          precioUnitario: producto.precioUnitario,
          subtotal: item.cantidad * producto.precioUnitario,
        };
      });

      const total = items.reduce((acumulado, item) => acumulado + item.subtotal, 0);
      const pedido: PedidoConItems = {
        id: pedidoId,
        compradorId,
        cooperativaId: datos.cooperativaId,
        estado: "borrador",
        total,
        creadoEn: ahora,
        actualizadoEn: ahora,
        items,
      };

      pedidos.push(pedido);
      return structuredClone(pedido);
    },

    async obtenerPedidoPorId(id: Id): Promise<PedidoConItems | null> {
      const pedido = pedidos.find((p) => p.id === id);
      return pedido ? structuredClone(pedido) : null;
    },

    async confirmarPedido(pedidoId: Id): Promise<PedidoConItems> {
      const pedido = pedidos.find((p) => p.id === pedidoId);
      if (!pedido) {
        throw new ErrorAplicacion(404, "Pedido no encontrado");
      }
      if (pedido.estado !== "borrador") {
        throw new ErrorAplicacion(409, "El pedido no está en estado borrador");
      }
      if (pedido.items.length === 0) {
        throw new ErrorAplicacion(409, "El pedido no tiene ítems");
      }

      const productosPedido = pedido.items.map((item) => {
        const producto = productos.find((p) => p.id === item.productoId);
        if (!producto) {
          throw new ErrorAplicacion(404, "Producto no encontrado");
        }
        if (producto.cooperativaId !== pedido.cooperativaId) {
          throw new ErrorAplicacion(
            409,
            "El producto no pertenece a la cooperativa del pedido",
          );
        }
        if (!producto.activo) {
          throw new ErrorAplicacion(409, "El producto no está activo");
        }
        if (producto.stockDisponible < item.cantidad) {
          throw new ErrorAplicacion(409, "Stock insuficiente para el producto");
        }
        return { producto, cantidad: item.cantidad };
      });

      for (const { producto, cantidad } of productosPedido) {
        producto.stockDisponible -= cantidad;
      }

      const ahora = new Date().toISOString();
      pedido.estado = "confirmado";
      pedido.confirmadoEn = ahora;
      pedido.actualizadoEn = ahora;
      pedido.total = pedido.items.reduce((acumulado, item) => acumulado + item.subtotal, 0);

      return structuredClone(pedido);
    },
  };
}
