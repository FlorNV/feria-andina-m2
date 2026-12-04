import { Id, RolUsuario } from "../../tipos/dominio";

export interface UsuarioAutenticado {
  usuarioId: Id;
  rol: RolUsuario;
  cooperativaId?: Id;
  activo: boolean;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}
