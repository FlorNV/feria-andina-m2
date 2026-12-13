import { NextFunction, Request, Response } from "express";
import {
  validarCambiarEstadoPedido,
  validarCrearPedido,
  validarPedidoId,
} from "./pedidos.validacion";
import { crearPedidosServicio } from "./pedidos.servicio";

export function crearPedidosControlador(
  servicio: ReturnType<typeof crearPedidosServicio>,
) {
  return {
    async crearPedido(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const datos = validarCrearPedido(req.body);
        const pedido = await servicio.crearPedido(req.usuario, datos);
        res.status(201).json(pedido);
      } catch (error) {
        next(error);
      }
    },

    async confirmarPedido(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const pedidoId = validarPedidoId(req.params.pedidoId);
        const pedido = await servicio.confirmarPedido(req.usuario, pedidoId);
        res.status(200).json(pedido);
      } catch (error) {
        next(error);
      }
    },

    async cambiarEstadoPedido(
      req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> {
      try {
        const pedidoId = validarPedidoId(req.params.pedidoId);
        const datos = validarCambiarEstadoPedido(req.body);
        const pedido = await servicio.cambiarEstadoPedido(
          req.usuario,
          pedidoId,
          datos,
        );
        res.status(200).json(pedido);
      } catch (error) {
        next(error);
      }
    },
  };
}
