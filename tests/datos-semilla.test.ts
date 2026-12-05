import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app";
import { crearDatosSemilla, IDS_SEMILLA } from "../src/datos-semilla";
import { crearPedidosRepositorioEnMemoria } from "../src/modulos/pedidos/pedidos.repositorio";

function autenticacionComprador() {
  return {
    "x-usuario-id": IDS_SEMILLA.comprador,
    "x-rol": "comprador",
    "x-usuario-activo": "true",
  };
}

describe("datos semilla", () => {
  it("permite crear y confirmar un pedido con los datos de arranque", async () => {
    const app = crearApp(crearPedidosRepositorioEnMemoria(crearDatosSemilla()));

    const creacion = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: IDS_SEMILLA.cooperativaAndina,
        items: [
          { productoId: IDS_SEMILLA.productoMiel, cantidad: 2 },
          { productoId: IDS_SEMILLA.productoQuinua, cantidad: 1 },
        ],
      });

    expect(creacion.status).toBe(201);
    expect(creacion.body).toMatchObject({
      compradorId: IDS_SEMILLA.comprador,
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      estado: "borrador",
      total: 450000,
      confirmadoEn: null,
    });

    const confirmacion = await request(app)
      .post(`/pedidos/${creacion.body.id}/confirmar`)
      .set(autenticacionComprador());

    expect(confirmacion.status).toBe(200);
    expect(confirmacion.body.estado).toBe("confirmado");
    expect(confirmacion.body.confirmadoEn).toEqual(expect.any(String));
  });

  it("expone un producto inactivo y otro sin stock para los ejemplos de error", async () => {
    const app = crearApp(crearPedidosRepositorioEnMemoria(crearDatosSemilla()));

    const inactivo = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: IDS_SEMILLA.cooperativaAndina,
        items: [{ productoId: IDS_SEMILLA.productoInactivo, cantidad: 1 }],
      });

    expect(inactivo.status).toBe(409);
    expect(inactivo.body).toEqual({ error: "El producto no está activo" });

    const sinStockCreado = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: IDS_SEMILLA.cooperativaAndina,
        items: [{ productoId: IDS_SEMILLA.productoSinStock, cantidad: 1 }],
      });

    expect(sinStockCreado.status).toBe(201);

    const sinStockConfirmado = await request(app)
      .post(`/pedidos/${sinStockCreado.body.id}/confirmar`)
      .set(autenticacionComprador());

    expect(sinStockConfirmado.status).toBe(409);
    expect(sinStockConfirmado.body).toEqual({
      error: "Stock insuficiente para el producto",
    });
  });
});
