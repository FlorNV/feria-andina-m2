import { Router } from "express";
import { autenticacionSimple } from "../../compartido/middleware/autenticacion-simple";
import { crearPedidosControlador } from "./pedidos.controlador";
import { crearPedidosServicio } from "./pedidos.servicio";
import { PedidosRepositorio } from "./pedidos.repositorio";

export function crearPedidosRutas(repositorio: PedidosRepositorio): Router {
  const router = Router();
  const servicio = crearPedidosServicio(repositorio);
  const controlador = crearPedidosControlador(servicio);

  router.post("/", autenticacionSimple, controlador.crearPedido);
  router.post("/:pedidoId/confirmar", autenticacionSimple, controlador.confirmarPedido);
  router.patch("/:pedidoId/estado", autenticacionSimple, controlador.cambiarEstadoPedido);

  return router;
}
