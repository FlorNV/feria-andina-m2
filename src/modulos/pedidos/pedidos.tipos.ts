import { Centavos, EstadoPedido, FechaISO, Id } from "../../tipos/dominio";

export interface ItemPedidoDto {
  productoId: Id;
  cantidad: number;
}

export interface CrearPedidoDto {
  cooperativaId: Id;
  items: ItemPedidoDto[];
}

export type EstadoGestionPedido = Extract<
  EstadoPedido,
  "recibido" | "preparado" | "entregado"
>;

export interface CambiarEstadoPedidoDto {
  estado: EstadoGestionPedido;
}

export interface ItemPedidoRespuesta {
  id: Id;
  pedidoId: Id;
  productoId: Id;
  cantidad: number;
  precioUnitario: Centavos;
  subtotal: Centavos;
}

export interface PedidoRespuesta {
  id: Id;
  compradorId: Id;
  cooperativaId: Id;
  estado: EstadoPedido;
  total: Centavos;
  confirmadoEn: FechaISO | null;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
  items: ItemPedidoRespuesta[];
}

export interface PedidoConItems {
  id: Id;
  compradorId: Id;
  cooperativaId: Id;
  estado: EstadoPedido;
  total: Centavos;
  confirmadoEn?: FechaISO;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
  items: ItemPedidoRespuesta[];
}
