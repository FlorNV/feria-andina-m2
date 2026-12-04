import { NextFunction, Request, Response } from "express";
import { ErrorAplicacion } from "./error-aplicacion";

export function manejadorErrores(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (error instanceof ErrorAplicacion) {
    return res.status(error.codigoHttp).json({ error: error.mensaje });
  }

  console.error(error);
  return res.status(500).json({ error: "Error interno del servidor" });
}
