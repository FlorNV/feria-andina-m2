import { NextFunction, Request, Response } from "express";
import { ErrorAplicacion } from "../errores/error-aplicacion";
import { RolUsuario } from "../../tipos/dominio";

const ROLES_VALIDOS: RolUsuario[] = ["comprador", "cooperativa"];

export function autenticacionSimple(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const usuarioId = req.header("x-usuario-id");
  const rol = req.header("x-rol");
  const cooperativaId = req.header("x-cooperativa-id");
  const activoHeader = req.header("x-usuario-activo");

  const activoValido = activoHeader === "true" || activoHeader === "false";

  if (
    !usuarioId ||
    !rol ||
    !ROLES_VALIDOS.includes(rol as RolUsuario) ||
    !activoValido
  ) {
    next(new ErrorAplicacion(401, "No autenticado"));
    return;
  }

  if (rol === "cooperativa" && !cooperativaId) {
    next(new ErrorAplicacion(401, "No autenticado"));
    return;
  }

  req.usuario = {
    usuarioId,
    rol: rol as RolUsuario,
    cooperativaId: cooperativaId || undefined,
    activo: activoHeader === "true",
  };

  next();
}
