import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../../src/app";
import { crearDatosSemilla, IDS_SEMILLA } from "../../src/datos-semilla";
import {
  crearPedidosRepositorioEnMemoria,
  PedidosRepositorio,
} from "../../src/modulos/pedidos/pedidos.repositorio";

const ID_COOPERATIVA_USUARIO = "99999999-9999-4999-8999-999999999999";

type AppDePrueba = ReturnType<typeof crearApp>;

function crearAppDePrueba(): {
  app: AppDePrueba;
  repositorio: PedidosRepositorio;
} {
  const repositorio = crearPedidosRepositorioEnMemoria(crearDatosSemilla());
  return { app: crearApp(repositorio), repositorio };
}

function autenticacionComprador(): Record<string, string> {
  return {
    "x-usuario-id": IDS_SEMILLA.comprador,
    "x-rol": "comprador",
    "x-usuario-activo": "true",
  };
}

function autenticacionCooperativa(
  parcial?: Record<string, string>,
): Record<string, string> {
  return {
    "x-usuario-id": ID_COOPERATIVA_USUARIO,
    "x-rol": "cooperativa",
    "x-cooperativa-id": IDS_SEMILLA.cooperativaAndina,
    "x-usuario-activo": "true",
    ...parcial,
  };
}

async function crearPedidoBorrador(app: AppDePrueba): Promise<{ id: string }> {
  const respuesta = await request(app)
    .post("/pedidos")
    .set(autenticacionComprador())
    .send({
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      items: [{ productoId: IDS_SEMILLA.productoMiel, cantidad: 1 }],
    });

  expect(respuesta.status).toBe(201);
  return respuesta.body as { id: string };
}

async function confirmarPedido(app: AppDePrueba, pedidoId: string): Promise<void> {
  const respuesta = await request(app)
    .post(`/pedidos/${pedidoId}/confirmar`)
    .set(autenticacionComprador());

  expect(respuesta.status).toBe(200);
}

function cambiarEstado(
  app: AppDePrueba,
  pedidoId: string,
  estado: unknown,
  headers: Record<string, string> = autenticacionCooperativa(),
) {
  return request(app)
    .patch(`/pedidos/${pedidoId}/estado`)
    .set(headers)
    .send({ estado });
}

async function crearPedidoConfirmado(app: AppDePrueba): Promise<{ id: string }> {
  const pedido = await crearPedidoBorrador(app);
  await confirmarPedido(app, pedido.id);
  return pedido;
}

async function crearPedidoEnEstado(
  app: AppDePrueba,
  estado: "confirmado" | "recibido" | "preparado" | "entregado",
): Promise<{ id: string }> {
  const pedido = await crearPedidoConfirmado(app);
  if (estado === "confirmado") {
    return pedido;
  }

  for (const siguiente of ["recibido", "preparado", "entregado"] as const) {
    const respuesta = await cambiarEstado(app, pedido.id, siguiente);
    expect(respuesta.status).toBe(200);
    if (siguiente === estado) {
      return pedido;
    }
  }

  throw new Error(`No se pudo preparar el pedido en estado ${estado}`);
}

describe("PATCH /pedidos/:pedidoId/estado", () => {
  it("permite confirmado -> recibido -> preparado -> entregado", async () => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    for (const estado of ["recibido", "preparado", "entregado"] as const) {
      const respuesta = await cambiarEstado(app, pedido.id, estado);

      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toMatchObject({
        id: pedido.id,
        estado,
        confirmadoEn: expect.any(String),
        actualizadoEn: expect.any(String),
      });
      expect(respuesta.body.items).toHaveLength(1);
    }
  });

  it("responde 409 cuando el pedido todavía está en borrador", async () => {
    const { app, repositorio } = crearAppDePrueba();
    const pedido = await crearPedidoBorrador(app);

    const respuesta = await cambiarEstado(app, pedido.id, "recibido");

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({
      error: "Transición de estado inválida",
    });

    const persistido = await repositorio.obtenerPedidoPorId(pedido.id);
    expect(persistido?.estado).toBe("borrador");
  });

  it.each([
    ["confirmado a preparado", "confirmado", "preparado"],
    ["confirmado a entregado", "confirmado", "entregado"],
    ["recibido a entregado", "recibido", "entregado"],
    ["preparado a recibido", "preparado", "recibido"],
    ["entregado a recibido", "entregado", "recibido"],
  ] as const)(
    "responde 409 y no muta el pedido en transición inválida: %s",
    async (_caso, estadoInicial, estadoSolicitado) => {
      const { app, repositorio } = crearAppDePrueba();
      const pedido = await crearPedidoEnEstado(app, estadoInicial);

      const respuesta = await cambiarEstado(app, pedido.id, estadoSolicitado);

      expect(respuesta.status).toBe(409);
      expect(respuesta.body).toEqual({
        error: "Transición de estado inválida",
      });

      const persistido = await repositorio.obtenerPedidoPorId(pedido.id);
      expect(persistido?.estado).toBe(estadoInicial);
    },
  );

  it.each([
    ["sin body", undefined],
    ["sin estado", {}],
    ["estado confirmado", { estado: "confirmado" }],
    ["estado vacío", { estado: "" }],
    ["estado nulo", { estado: null }],
    ["estado con espacios", { estado: "recibido " }],
  ])("responde 400 cuando el body es inválido: %s", async (_caso, body) => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    const respuesta = await request(app)
      .patch(`/pedidos/${pedido.id}/estado`)
      .set(autenticacionCooperativa())
      .send(body);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: "El estado es inválido" });
  });

  it("responde 400 cuando pedidoId es inválido", async () => {
    const { app } = crearAppDePrueba();

    const respuesta = await request(app)
      .patch("/pedidos/no-es-uuid/estado")
      .set(autenticacionCooperativa())
      .send({ estado: "recibido" });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: "pedidoId inválido" });
  });

  it("responde 401 cuando no hay autenticación", async () => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    const respuesta = await request(app)
      .patch(`/pedidos/${pedido.id}/estado`)
      .send({ estado: "recibido" });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "No autenticado" });
  });

  it("responde 401 cuando falta x-usuario-activo", async () => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    const headers = autenticacionCooperativa();
    delete headers["x-usuario-activo"];

    const respuesta = await cambiarEstado(app, pedido.id, "recibido", headers);

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "No autenticado" });
  });

  it("responde 403 cuando el usuario es comprador", async () => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    const respuesta = await cambiarEstado(
      app,
      pedido.id,
      "recibido",
      autenticacionComprador(),
    );

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "No autorizado" });
  });

  it("responde 403 cuando la cooperativa no es dueña del pedido", async () => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    const respuesta = await cambiarEstado(
      app,
      pedido.id,
      "recibido",
      autenticacionCooperativa({
        "x-cooperativa-id": IDS_SEMILLA.cooperativaOtra,
      }),
    );

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "No autorizado" });
  });

  it("responde 403 cuando el usuario de cooperativa está inactivo", async () => {
    const { app } = crearAppDePrueba();
    const pedido = await crearPedidoConfirmado(app);

    const respuesta = await cambiarEstado(
      app,
      pedido.id,
      "recibido",
      autenticacionCooperativa({ "x-usuario-activo": "false" }),
    );

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "No autorizado" });
  });

  it("responde 404 cuando el pedido no existe", async () => {
    const { app } = crearAppDePrueba();

    const respuesta = await cambiarEstado(
      app,
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "recibido",
    );

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Pedido no encontrado" });
  });
});
