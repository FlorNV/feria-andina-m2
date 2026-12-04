import express from "express";
import { manejadorErrores } from "./compartido/errores/manejador-errores";
import { crearPedidosRutas } from "./modulos/pedidos/pedidos.rutas";
import { PedidosRepositorio } from "./modulos/pedidos/pedidos.repositorio";

export function crearApp(repositorioPedidos: PedidosRepositorio) {
  const app = express();

  app.use(express.json());
  app.use("/pedidos", crearPedidosRutas(repositorioPedidos));
  app.use(manejadorErrores);

  return app;
}
