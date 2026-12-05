import { Router } from "express";
import { crearProductosControlador } from "./productos.controlador";
import { ProductosRepositorio } from "./productos.repositorio";
import { crearProductosServicio } from "./productos.servicio";

export function crearProductosRutas(
  repositorio: ProductosRepositorio,
): Router {
  const router = Router();
  const servicio = crearProductosServicio(repositorio);
  const controlador = crearProductosControlador(servicio);

  router.get("/", controlador.listarProductos);

  return router;
}
