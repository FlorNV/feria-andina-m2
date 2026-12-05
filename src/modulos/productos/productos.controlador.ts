import { NextFunction, Request, Response } from "express";
import { crearProductosServicio } from "./productos.servicio";
import { validarListarProductosQuery } from "./productos.validacion";

export function crearProductosControlador(
  servicio: ReturnType<typeof crearProductosServicio>,
) {
  return {
    async listarProductos(
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const datos = validarListarProductosQuery(req.query);
        const respuesta = await servicio.listarProductos(datos);
        res.status(200).json(respuesta);
      } catch (error) {
        next(error);
      }
    },
  };
}
