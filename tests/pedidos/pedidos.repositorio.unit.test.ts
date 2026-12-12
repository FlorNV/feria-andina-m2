import { describe, expect, it } from "vitest";
import { crearDatosSemilla, IDS_SEMILLA } from "../../src/datos-semilla";
import { crearPedidosRepositorioEnMemoria } from "../../src/modulos/pedidos/pedidos.repositorio";

function crearPedidoDeMiel(cantidad: number) {
  return {
    cooperativaId: IDS_SEMILLA.cooperativaAndina,
    items: [{ productoId: IDS_SEMILLA.productoMiel, cantidad }],
  };
}

function obtenerStockMiel(datos: ReturnType<typeof crearDatosSemilla>): number {
  const producto = datos.productos.find(
    (candidato) => candidato.id === IDS_SEMILLA.productoMiel,
  );
  if (!producto) {
    throw new Error("Producto de semilla no encontrado");
  }
  return producto.stockDisponible;
}

describe("repositorio de pedidos en memoria", () => {
  it("no modifica los datos iniciales al confirmar un pedido", async () => {
    const datos = crearDatosSemilla();
    const stockInicial = obtenerStockMiel(datos);
    const repositorio = crearPedidosRepositorioEnMemoria(datos);

    const pedido = await repositorio.crearPedido(
      IDS_SEMILLA.comprador,
      crearPedidoDeMiel(2),
    );
    await repositorio.confirmarPedido(pedido.id);

    expect(obtenerStockMiel(datos)).toBe(stockInicial);
  });

  it("aísla el estado entre repositorios que comparten datos iniciales", async () => {
    const datos = crearDatosSemilla();
    const repositorioA = crearPedidosRepositorioEnMemoria(datos);
    const repositorioB = crearPedidosRepositorioEnMemoria(datos);

    const pedidoA = await repositorioA.crearPedido(
      IDS_SEMILLA.comprador,
      crearPedidoDeMiel(2),
    );
    await repositorioA.confirmarPedido(pedidoA.id);

    const pedidoB = await repositorioB.crearPedido(
      IDS_SEMILLA.comprador,
      crearPedidoDeMiel(100),
    );
    const confirmadoB = await repositorioB.confirmarPedido(pedidoB.id);

    expect(confirmadoB.estado).toBe("confirmado");
  });

  it("devuelve una copia al consultar un pedido", async () => {
    const repositorio = crearPedidosRepositorioEnMemoria(crearDatosSemilla());
    const pedido = await repositorio.crearPedido(
      IDS_SEMILLA.comprador,
      crearPedidoDeMiel(2),
    );

    const consultado = await repositorio.obtenerPedidoPorId(pedido.id);
    if (!consultado) {
      throw new Error("Pedido no encontrado");
    }
    const primerItem = consultado.items[0];
    if (!primerItem) {
      throw new Error("Pedido sin ítems");
    }
    consultado.estado = "entregado";
    primerItem.cantidad = 99;

    const nuevamenteConsultado = await repositorio.obtenerPedidoPorId(pedido.id);
    expect(nuevamenteConsultado?.estado).toBe("borrador");
    expect(nuevamenteConsultado?.items[0]?.cantidad).toBe(2);
  });

  it("devuelve una copia al consultar una cooperativa", async () => {
    const repositorio = crearPedidosRepositorioEnMemoria(crearDatosSemilla());

    const cooperativa = await repositorio.obtenerCooperativaPorId(
      IDS_SEMILLA.cooperativaAndina,
    );
    if (!cooperativa) {
      throw new Error("Cooperativa no encontrada");
    }
    cooperativa.activa = false;

    const nuevamenteConsultada = await repositorio.obtenerCooperativaPorId(
      IDS_SEMILLA.cooperativaAndina,
    );
    expect(nuevamenteConsultada?.activa).toBe(true);
  });
});
