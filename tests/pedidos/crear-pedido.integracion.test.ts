import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../../src/app";
import { crearDatosSemilla, IDS_SEMILLA } from "../../src/datos-semilla";
import { crearPedidosRepositorioEnMemoria } from "../../src/modulos/pedidos/pedidos.repositorio";

function crearAppDePrueba() {
  return crearApp(crearPedidosRepositorioEnMemoria(crearDatosSemilla()));
}

function autenticacionComprador() {
  return {
    "x-usuario-id": IDS_SEMILLA.comprador,
    "x-rol": "comprador",
    "x-usuario-activo": "true",
  };
}

describe("POST /pedidos (integración)", () => {
  it("crea un pedido borrador cuando los datos son válidos", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: IDS_SEMILLA.cooperativaAndina,
        items: [
          { productoId: IDS_SEMILLA.productoMiel, cantidad: 2 },
          { productoId: IDS_SEMILLA.productoQuinua, cantidad: 1 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      compradorId: IDS_SEMILLA.comprador,
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      estado: "borrador",
      total: 450000,
      confirmadoEn: null,
    });
    expect(respuesta.body.id).toEqual(expect.any(String));
    expect(respuesta.body.items).toHaveLength(2);
  });

  it("responde 400 cuando el cuerpo de la solicitud es inválido", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: IDS_SEMILLA.cooperativaAndina,
        items: [],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El cuerpo de la solicitud es inválido",
    });
  });

  it("permite crear un borrador sin stock y responde 409 al confirmarlo", async () => {
    const app = crearAppDePrueba();

    const creacion = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: IDS_SEMILLA.cooperativaAndina,
        items: [{ productoId: IDS_SEMILLA.productoSinStock, cantidad: 1 }],
      });

    expect(creacion.status).toBe(201);
    expect(creacion.body.estado).toBe("borrador");

    const confirmacion = await request(app)
      .post(`/pedidos/${creacion.body.id}/confirmar`)
      .set(autenticacionComprador());

    expect(confirmacion.status).toBe(409);
    expect(confirmacion.body).toEqual({
      error: "Stock insuficiente para el producto",
    });
  });
});
