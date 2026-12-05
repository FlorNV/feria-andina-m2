import request from "supertest";
import { describe, expect, it } from "vitest";
import { crearApp } from "../../src/app";
import { crearPedidosRepositorioEnMemoria } from "../../src/modulos/pedidos/pedidos.repositorio";
import { crearProductosRepositorioEnMemoria } from "../../src/modulos/productos/productos.repositorio";
import { Producto } from "../../src/tipos/dominio";

const ID_COOPERATIVA = "11111111-1111-4111-8111-111111111111";
const ID_COOPERATIVA_OTRA = "22222222-2222-4222-8222-222222222222";
const ID_PRODUCTO_1 = "33333333-3333-4333-8333-333333333333";
const ID_PRODUCTO_2 = "44444444-4444-4444-8444-444444444444";
const ID_PRODUCTO_INACTIVO = "66666666-6666-4666-8666-666666666666";
const ID_PRODUCTO_OTRA_COOP = "55555555-5555-4555-8555-555555555555";

function crearProducto(parcial?: Partial<Producto>): Producto {
  return {
    id: ID_PRODUCTO_1,
    cooperativaId: ID_COOPERATIVA,
    nombre: "Miel",
    descripcion: "Miel de abeja artesanal",
    precioUnitario: 150000,
    stockDisponible: 100,
    activo: true,
    creadoEn: "2026-12-02T12:00:00.000Z",
    actualizadoEn: "2026-12-02T12:00:00.000Z",
    ...parcial,
  };
}

function crearAppDePrueba(productos: Producto[]) {
  return crearApp(
    crearPedidosRepositorioEnMemoria(),
    crearProductosRepositorioEnMemoria(productos),
  );
}

function crearProductosPaginados(cantidad: number): Producto[] {
  return Array.from({ length: cantidad }, (_, indice) =>
    crearProducto({
      id: `33333333-3333-4333-8333-${String(indice + 1).padStart(12, "0")}`,
      nombre: `Producto ${indice + 1}`,
    }),
  );
}

describe("GET /productos", () => {
  it("lista solo productos activos de la cooperativa con las columnas necesarias", async () => {
    const app = crearAppDePrueba([
      crearProducto(),
      crearProducto({
        id: ID_PRODUCTO_2,
        nombre: "Quinua",
        descripcion: "Quinua real en grano",
        precioUnitario: 120000,
        stockDisponible: 50,
      }),
      crearProducto({
        id: ID_PRODUCTO_INACTIVO,
        nombre: "Api",
        activo: false,
      }),
      crearProducto({
        id: ID_PRODUCTO_OTRA_COOP,
        cooperativaId: ID_COOPERATIVA_OTRA,
        nombre: "Café",
      }),
    ]);

    const respuesta = await request(app)
      .get("/productos")
      .query({ cooperativaId: ID_COOPERATIVA });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.productos).toEqual([
      {
        id: ID_PRODUCTO_1,
        cooperativaId: ID_COOPERATIVA,
        nombre: "Miel",
        descripcion: "Miel de abeja artesanal",
        precioUnitario: 150000,
        stockDisponible: 100,
      },
      {
        id: ID_PRODUCTO_2,
        cooperativaId: ID_COOPERATIVA,
        nombre: "Quinua",
        descripcion: "Quinua real en grano",
        precioUnitario: 120000,
        stockDisponible: 50,
      },
    ]);
    expect(respuesta.body.paginacion).toEqual({
      pagina: 1,
      porPagina: 20,
      total: 2,
      totalPaginas: 1,
    });
    expect(respuesta.body.productos[0]).not.toHaveProperty("activo");
    expect(respuesta.body.productos[0]).not.toHaveProperty("creadoEn");
    expect(respuesta.body.productos[0]).not.toHaveProperty("actualizadoEn");
  });

  it("pagina de a 20 productos y devuelve una página vacía cuando se excede el total", async () => {
    const app = crearAppDePrueba(crearProductosPaginados(25));

    const primeraPagina = await request(app)
      .get("/productos")
      .query({ cooperativaId: ID_COOPERATIVA, pagina: 1 });

    expect(primeraPagina.status).toBe(200);
    expect(primeraPagina.body.productos).toHaveLength(20);
    expect(primeraPagina.body.paginacion).toEqual({
      pagina: 1,
      porPagina: 20,
      total: 25,
      totalPaginas: 2,
    });

    const segundaPagina = await request(app)
      .get("/productos")
      .query({ cooperativaId: ID_COOPERATIVA, pagina: 2 });

    expect(segundaPagina.status).toBe(200);
    expect(segundaPagina.body.productos).toHaveLength(5);
    expect(segundaPagina.body.paginacion).toEqual({
      pagina: 2,
      porPagina: 20,
      total: 25,
      totalPaginas: 2,
    });

    const terceraPagina = await request(app)
      .get("/productos")
      .query({ cooperativaId: ID_COOPERATIVA, pagina: 3 });

    expect(terceraPagina.status).toBe(200);
    expect(terceraPagina.body.productos).toEqual([]);
    expect(terceraPagina.body.paginacion).toEqual({
      pagina: 3,
      porPagina: 20,
      total: 25,
      totalPaginas: 2,
    });
  });

  it.each([
    ["sin cooperativaId", "/productos", "cooperativaId inválido"],
    [
      "cooperativaId con formato inválido",
      "/productos?cooperativaId=no-es-uuid",
      "cooperativaId inválido",
    ],
    [
      "pagina cero",
      `/productos?cooperativaId=${ID_COOPERATIVA}&pagina=0`,
      "pagina inválida",
    ],
    [
      "pagina negativa",
      `/productos?cooperativaId=${ID_COOPERATIVA}&pagina=-1`,
      "pagina inválida",
    ],
    [
      "pagina decimal",
      `/productos?cooperativaId=${ID_COOPERATIVA}&pagina=1.5`,
      "pagina inválida",
    ],
    [
      "pagina no numérica",
      `/productos?cooperativaId=${ID_COOPERATIVA}&pagina=abc`,
      "pagina inválida",
    ],
    [
      "pagina vacía",
      `/productos?cooperativaId=${ID_COOPERATIVA}&pagina=`,
      "pagina inválida",
    ],
  ])("responde 400 cuando hay datos inválidos: %s", async (_caso, ruta, error) => {
    const app = crearAppDePrueba([]);

    const respuesta = await request(app).get(ruta);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error });
  });
});
