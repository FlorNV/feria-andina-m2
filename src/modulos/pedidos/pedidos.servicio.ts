import { ErrorAplicacion } from "../../compartido/errores/error-aplicacion";
import { UsuarioAutenticado } from "../../compartido/tipos/autenticacion";
import { PedidosRepositorio } from "./pedidos.repositorio";
import {
  CambiarEstadoPedidoDto,
  CrearPedidoDto,
  EstadoGestionPedido,
  PedidoConItems,
  PedidoRespuesta,
} from "./pedidos.tipos";
import { EstadoPedido } from "../../tipos/dominio";

const TRANSICIONES_ESTADO: Record<EstadoGestionPedido, EstadoPedido> = {
  recibido: "confirmado",
  preparado: "recibido",
  entregado: "preparado",
};

type CooperativaAutenticada = UsuarioAutenticado & {
  rol: "cooperativa";
  cooperativaId: string;
};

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

function exigirCooperativaActiva(
  usuario: UsuarioAutenticado | undefined,
): CooperativaAutenticada {
  if (!usuario) {
    throw new ErrorAplicacion(401, "No autenticado");
  }
  if (
    usuario.rol !== "cooperativa" ||
    !usuario.activo ||
    !usuario.cooperativaId
  ) {
    throw new ErrorAplicacion(403, "No autorizado");
  }
  return {
    usuarioId: usuario.usuarioId,
    rol: "cooperativa",
    cooperativaId: usuario.cooperativaId,
    activo: true,
  };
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

    async cambiarEstadoPedido(
      usuario: UsuarioAutenticado | undefined,
      pedidoId: string,
      datos: CambiarEstadoPedidoDto,
    ): Promise<PedidoRespuesta> {
      const cooperativa = exigirCooperativaActiva(usuario);

      const pedido = await repositorio.obtenerPedidoPorId(pedidoId);
      if (!pedido) {
        throw new ErrorAplicacion(404, "Pedido no encontrado");
      }
      if (pedido.cooperativaId !== cooperativa.cooperativaId) {
        throw new ErrorAplicacion(403, "No autorizado");
      }
      if (pedido.estado !== TRANSICIONES_ESTADO[datos.estado]) {
        throw new ErrorAplicacion(409, "Transición de estado inválida");
      }

      const actualizado = await repositorio.cambiarEstadoPedido(
        pedidoId,
        datos.estado,
      );
      return aRespuesta(actualizado);
    },
  };
}
