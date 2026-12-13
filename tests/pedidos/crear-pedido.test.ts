import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../../src/app";
import {
  crearPedidosRepositorioEnMemoria,
  PedidosRepositorio,
} from "../../src/modulos/pedidos/pedidos.repositorio";
import { Cooperativa, Producto } from "../../src/tipos/dominio";

const ID_COOPERATIVA = "11111111-1111-4111-8111-111111111111";
const ID_COOPERATIVA_OTRA = "22222222-2222-4222-8222-222222222222";
const ID_PRODUCTO_1 = "33333333-3333-4333-8333-333333333333";
const ID_PRODUCTO_2 = "44444444-4444-4444-8444-444444444444";
const ID_PRODUCTO_OTRA_COOP = "55555555-5555-4555-8555-555555555555";
const ID_PRODUCTO_INACTIVO = "66666666-6666-4666-8666-666666666666";
const ID_PRODUCTO_SIN_STOCK = "77777777-7777-4777-8777-777777777777";
const ID_COMPRADOR = "88888888-8888-4888-8888-888888888888";

function crearCooperativa(parcial?: Partial<Cooperativa>): Cooperativa {
  return {
    id: ID_COOPERATIVA,
    nombre: "Cooperativa Andina",
    activa: true,
    creadaEn: "2026-12-02T12:00:00.000Z",
    actualizadaEn: "2026-12-02T12:00:00.000Z",
    ...parcial,
  };
}

function crearProducto(parcial?: Partial<Producto>): Producto {
  return {
    id: ID_PRODUCTO_1,
    cooperativaId: ID_COOPERATIVA,
    nombre: "Miel",
    precioUnitario: 150000,
    stockDisponible: 10,
    activo: true,
    creadoEn: "2026-12-02T12:00:00.000Z",
    actualizadoEn: "2026-12-02T12:00:00.000Z",
    ...parcial,
  };
}

function crearItems(cantidad: number) {
  return Array.from({ length: cantidad }, (_, indice) => ({
    productoId: `33333333-3333-4333-8333-${String(indice + 1).padStart(12, "0")}`,
    cantidad: 1,
  }));
}

function crearAppDePrueba(datos?: {
  cooperativas?: Cooperativa[];
  productos?: Producto[];
}) {
  const repositorio = crearPedidosRepositorioEnMemoria({
    cooperativas: datos?.cooperativas ?? [crearCooperativa()],
    productos: datos?.productos ?? [
      crearProducto(),
      crearProducto({
        id: ID_PRODUCTO_2,
        nombre: "Quinua",
        precioUnitario: 150000,
        stockDisponible: 5,
      }),
      crearProducto({
        id: ID_PRODUCTO_OTRA_COOP,
        nombre: "Café",
        cooperativaId: ID_COOPERATIVA_OTRA,
      }),
      crearProducto({
        id: ID_PRODUCTO_INACTIVO,
        nombre: "Api",
        activo: false,
      }),
      crearProducto({
        id: ID_PRODUCTO_SIN_STOCK,
        nombre: "Harina",
        stockDisponible: 0,
      }),
    ],
  });

  return crearApp(repositorio);
}

function autenticacionComprador() {
  return {
    "x-usuario-id": ID_COMPRADOR,
    "x-rol": "comprador",
    "x-usuario-activo": "true",
  };
}

describe("POST /pedidos", () => {
  it("crea un pedido en borrador cuando los datos son válidos", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [
          { productoId: ID_PRODUCTO_1, cantidad: 2 },
          { productoId: ID_PRODUCTO_2, cantidad: 1 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      compradorId: ID_COMPRADOR,
      cooperativaId: ID_COOPERATIVA,
      estado: "borrador",
      total: 450000,
      confirmadoEn: null,
    });
    expect(respuesta.body.id).toEqual(expect.any(String));
    expect(respuesta.body.creadoEn).toEqual(expect.any(String));
    expect(respuesta.body.actualizadoEn).toEqual(expect.any(String));
    expect(respuesta.body.items).toHaveLength(2);
    expect(respuesta.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          pedidoId: respuesta.body.id,
          productoId: ID_PRODUCTO_1,
          cantidad: 2,
          precioUnitario: 150000,
          subtotal: 300000,
        }),
        expect.objectContaining({
          pedidoId: respuesta.body.id,
          productoId: ID_PRODUCTO_2,
          cantidad: 1,
          precioUnitario: 150000,
          subtotal: 150000,
        }),
      ]),
    );
  });

  it("crea borrador aunque no haya stock suficiente, porque el stock se valida al confirmar", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_SIN_STOCK, cantidad: 3 }],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.estado).toBe("borrador");
  });

  it.each([
    ["body vacío", {}],
    [
      "cooperativaId inválido",
      {
        cooperativaId: "no-uuid",
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
      },
    ],
    ["items vacío", { cooperativaId: ID_COOPERATIVA, items: [] }],
    [
      "cantidad cero",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 0 }],
      },
    ],
    [
      "cantidad negativa",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: -1 }],
      },
    ],
    [
      "cantidad decimal",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1.5 }],
      },
    ],
    [
      "productoId inválido",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: "x", cantidad: 1 }],
      },
    ],
    [
      "productoId duplicado",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [
          { productoId: ID_PRODUCTO_1, cantidad: 1 },
          { productoId: ID_PRODUCTO_1, cantidad: 2 },
        ],
      },
    ],
    [
      "cantidad fuera del entero seguro",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [
          {
            productoId: ID_PRODUCTO_1,
            cantidad: Number.MAX_SAFE_INTEGER + 1,
          },
        ],
      },
    ],
    [
      "cantidad mayor al máximo permitido",
      {
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1001 }],
      },
    ],
    [
      "demasiados ítems",
      {
        cooperativaId: ID_COOPERATIVA,
        items: crearItems(51),
      },
    ],
  ])("responde 400 cuando hay datos inválidos: %s", async (_caso, body) => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send(body);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El cuerpo de la solicitud es inválido",
    });
  });

  it("responde 400 cuando el JSON está mal formado", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set({
        ...autenticacionComprador(),
        "Content-Type": "application/json",
      })
      .send('{"cooperativaId":');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: "El cuerpo de la solicitud es inválido",
    });
  });

  it("responde 401 cuando no hay autenticación", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app).post("/pedidos").send({
      cooperativaId: ID_COOPERATIVA,
      items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
    });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body).toEqual({ error: "No autenticado" });
  });

  it.each([
    ["ausente", undefined],
    ["inválido", "yes"],
  ])(
    "responde 401 cuando x-usuario-activo está %s",
    async (_caso, usuarioActivo) => {
      const app = crearAppDePrueba();
      const headers: Record<string, string> = {
        "x-usuario-id": ID_COMPRADOR,
        "x-rol": "comprador",
      };
      if (usuarioActivo !== undefined) {
        headers["x-usuario-activo"] = usuarioActivo;
      }

      const respuesta = await request(app)
        .post("/pedidos")
        .set(headers)
        .send({
          cooperativaId: ID_COOPERATIVA,
          items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
        });

      expect(respuesta.status).toBe(401);
      expect(respuesta.body).toEqual({ error: "No autenticado" });
    },
  );

  it("responde 403 cuando el usuario no es comprador activo", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set({
        "x-usuario-id": ID_COMPRADOR,
        "x-rol": "cooperativa",
        "x-cooperativa-id": ID_COOPERATIVA,
        "x-usuario-activo": "true",
      })
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "No autorizado" });
  });

  it("responde 403 cuando el usuario tiene rol comprador pero está inactivo", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set({
        "x-usuario-id": ID_COMPRADOR,
        "x-rol": "comprador",
        "x-usuario-activo": "false",
      })
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ error: "No autorizado" });
  });

  it("responde 404 cuando la cooperativa no existe", async () => {
    const app = crearAppDePrueba({ cooperativas: [] });

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Cooperativa no encontrada" });
  });

  it("responde 404 cuando la cooperativa existe pero está inactiva", async () => {
    const app = crearAppDePrueba({
      cooperativas: [crearCooperativa({ activa: false })],
    });

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Cooperativa no encontrada" });
  });

  it("responde 404 cuando un producto no existe", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [
          {
            productoId: "99999999-9999-4999-8999-999999999999",
            cantidad: 1,
          },
        ],
      });

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: "Producto no encontrado" });
  });

  it("responde 409 cuando el producto pertenece a otra cooperativa", async () => {
    const app = crearAppDePrueba({
      cooperativas: [
        crearCooperativa(),
        crearCooperativa({
          id: ID_COOPERATIVA_OTRA,
          nombre: "Otra Cooperativa",
        }),
      ],
    });

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_OTRA_COOP, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({
      error: "El producto no pertenece a la cooperativa del pedido",
    });
  });

  it("responde 409 cuando el producto no está activo", async () => {
    const app = crearAppDePrueba();

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_INACTIVO, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ error: "El producto no está activo" });
  });

  it("responde 500 cuando ocurre un error inesperado", async () => {
    const repositorioConFalla: PedidosRepositorio = {
      obtenerCooperativaPorId: async () => {
        throw new Error("fallo inesperado");
      },
      crearPedido: async () => {
        throw new Error("no implementado");
      },
      obtenerPedidoPorId: async () => null,
      confirmarPedido: async () => {
        throw new Error("no implementado");
      },
      cambiarEstadoPedido: async () => {
        throw new Error("no implementado");
      },
    };
    const app = crearApp(repositorioConFalla);

    const respuesta = await request(app)
      .post("/pedidos")
      .set(autenticacionComprador())
      .send({
        cooperativaId: ID_COOPERATIVA,
        items: [{ productoId: ID_PRODUCTO_1, cantidad: 1 }],
      });

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: "Error interno del servidor" });
  });
});
