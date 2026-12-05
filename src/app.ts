import express from "express";
import { manejadorErrores } from "./compartido/errores/manejador-errores";
import { crearPedidosRutas } from "./modulos/pedidos/pedidos.rutas";
import { PedidosRepositorio } from "./modulos/pedidos/pedidos.repositorio";
import {
  crearProductosRepositorioEnMemoria,
  ProductosRepositorio,
} from "./modulos/productos/productos.repositorio";
import { crearProductosRutas } from "./modulos/productos/productos.rutas";

export function crearApp(
  repositorioPedidos: PedidosRepositorio,
  repositorioProductos: ProductosRepositorio =
    crearProductosRepositorioEnMemoria(),
) {
  const app = express();

  app.use(express.json());
  app.use("/pedidos", crearPedidosRutas(repositorioPedidos));
  app.use("/productos", crearProductosRutas(repositorioProductos));
  app.use(manejadorErrores);

  return app;
}
