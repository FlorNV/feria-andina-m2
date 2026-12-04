export type Id = string;
export type Centavos = number;
export type FechaISO = string;

export type RolUsuario = "comprador" | "cooperativa";

export type EstadoPedido =
  | "borrador"
  | "confirmado"
  | "recibido"
  | "preparado"
  | "entregado";

export interface UsuarioBase {
  id: Id;
  nombre: string;
  email: string;
  contrasenaHash: string;
  activo: boolean;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}

export interface Comprador extends UsuarioBase {
  rol: "comprador";
}

export interface UsuarioCooperativa extends UsuarioBase {
  rol: "cooperativa";
  cooperativaId: Id;
}

export type Usuario = Comprador | UsuarioCooperativa;

export interface Cooperativa {
  id: Id;
  nombre: string;
  activa: boolean;
  creadaEn: FechaISO;
  actualizadaEn: FechaISO;
}

export interface Producto {
  id: Id;
  cooperativaId: Id;
  nombre: string;
  descripcion?: string;
  precioUnitario: Centavos;
  stockDisponible: number;
  activo: boolean;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}

export interface Pedido {
  id: Id;
  compradorId: Id;
  cooperativaId: Id;
  estado: EstadoPedido;
  total: Centavos;
  confirmadoEn?: FechaISO;
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
}

export interface ItemPedido {
  id: Id;
  pedidoId: Id;
  productoId: Id;
  cantidad: number;
  precioUnitario: Centavos;
  subtotal: Centavos;
}
