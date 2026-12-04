import { ErrorAplicacion } from "../../compartido/errores/error-aplicacion";
import { UsuarioAutenticado } from "../../compartido/tipos/autenticacion";
import { PedidosRepositorio } from "./pedidos.repositorio";
import { CrearPedidoDto, PedidoConItems, PedidoRespuesta } from "./pedidos.tipos";

function aRespuesta(pedido: PedidoConItems): PedidoRespuesta {
  return {
    ...pedido,
    confirmadoEn: pedido.confirmadoEn ?? null,
  };
}

function exigirCompradorActivo(usuario: UsuarioAutenticado | undefined): UsuarioAutenticado {
  if (!usuario) {
    throw new ErrorAplicacion(401, "No autenticado");
  }
  if (usuario.rol !== "comprador" || !usuario.activo) {
    throw new ErrorAplicacion(403, "No autorizado");
  }
  return usuario;
}

export function crearPedidosServicio(repositorio: PedidosRepositorio) {
  return {
    async crearPedido(
      usuario: UsuarioAutenticado | undefined,
      datos: CrearPedidoDto,
    ): Promise<PedidoRespuesta> {
      const comprador = exigirCompradorActivo(usuario);

      const cooperativa = await repositorio.obtenerCooperativaPorId(datos.cooperativaId);
      if (!cooperativa || !cooperativa.activa) {
        throw new ErrorAplicacion(404, "Cooperativa no encontrada");
      }

      const idsProductosUnicos = [...new Set(datos.items.map((item) => item.productoId))];
      const productos = await repositorio.obtenerProductosPorIds(idsProductosUnicos);
      if (productos.length !== idsProductosUnicos.length) {
        throw new ErrorAplicacion(404, "Producto no encontrado");
      }

      const pedido = await repositorio.crearPedido(comprador.usuarioId, datos);
      return aRespuesta(pedido);
    },

    async confirmarPedido(
      usuario: UsuarioAutenticado | undefined,
      pedidoId: string,
    ): Promise<PedidoRespuesta> {
      const comprador = exigirCompradorActivo(usuario);

      const pedido = await repositorio.obtenerPedidoPorId(pedidoId);
      if (!pedido) {
        throw new ErrorAplicacion(404, "Pedido no encontrado");
      }
      if (pedido.compradorId !== comprador.usuarioId) {
        throw new ErrorAplicacion(403, "No autorizado");
      }

      const cooperativa = await repositorio.obtenerCooperativaPorId(pedido.cooperativaId);
      if (!cooperativa || !cooperativa.activa) {
        throw new ErrorAplicacion(404, "Cooperativa no encontrada");
      }

      const confirmado = await repositorio.confirmarPedido(pedidoId);
      return aRespuesta(confirmado);
    },
  };
}
