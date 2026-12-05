import { crearApp } from "./app";
import { crearDatosSemilla } from "./datos-semilla";
import { crearPedidosRepositorioEnMemoria } from "./modulos/pedidos/pedidos.repositorio";
import { crearProductosRepositorioEnMemoria } from "./modulos/productos/productos.repositorio";

const puerto = Number(process.env.PUERTO ?? 3000);
const datos = crearDatosSemilla();
const repositorioPedidos = crearPedidosRepositorioEnMemoria(datos);
const repositorioProductos = crearProductosRepositorioEnMemoria(datos.productos);
const app = crearApp(repositorioPedidos, repositorioProductos);

app.listen(puerto, () => {
  console.log(`Servidor escuchando en puerto ${puerto}`);
});
