import { NextFunction, Request, Response } from "express";
import { ErrorAplicacion } from "./error-aplicacion";

function esErrorDeJsonMalformado(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.parse.failed"
  );
}

export function manejadorErrores(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (error instanceof ErrorAplicacion) {
    return res.status(error.codigoHttp).json({ error: error.mensaje });
  }

  if (esErrorDeJsonMalformado(error)) {
    return res
      .status(400)
      .json({ error: "El cuerpo de la solicitud es inválido" });
  }

  console.error(error);
  return res.status(500).json({ error: "Error interno del servidor" });
}
