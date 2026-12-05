import { crearApp } from "./app";
import { crearDatosSemilla } from "./datos-semilla";
import { crearPedidosRepositorioEnMemoria } from "./modulos/pedidos/pedidos.repositorio";

const puerto = Number(process.env.PUERTO ?? 3000);
const repositorioPedidos = crearPedidosRepositorioEnMemoria(crearDatosSemilla());
const app = crearApp(repositorioPedidos);

app.listen(puerto, () => {
  console.log(`Servidor escuchando en puerto ${puerto}`);
});
