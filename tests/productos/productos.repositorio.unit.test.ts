import { describe, expect, it } from "vitest";
import { crearProductosRepositorioEnMemoria } from "../../src/modulos/productos/productos.repositorio";
import { Producto } from "../../src/tipos/dominio";

const ID_COOPERATIVA = "11111111-1111-4111-8111-111111111111";
const ID_COOPERATIVA_OTRA = "22222222-2222-4222-8222-222222222222";
const ID_COOPERATIVA_SIN_PRODUCTOS = "99999999-9999-4999-8999-999999999999";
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

function crearProductos(cantidad: number): Producto[] {
  return Array.from({ length: cantidad }, (_, indice) =>
    crearProducto({
      id: `33333333-3333-4333-8333-${String(indice + 1).padStart(12, "0")}`,
      nombre: `Producto ${indice + 1}`,
    }),
  );
}

function listar(
  repositorio: ReturnType<typeof crearProductosRepositorioEnMemoria>,
  pagina: number,
) {
  return repositorio.listarActivosPorCooperativa({
    cooperativaId: ID_COOPERATIVA,
    limite: 20,
    desplazamiento: (pagina - 1) * 20,
  });
}

describe("ProductosRepositorio en memoria", () => {
  it("lista solo productos activos de la cooperativa solicitada", async () => {
    const repositorio = crearProductosRepositorioEnMemoria([
      crearProducto(),
      crearProducto({
        id: ID_PRODUCTO_2,
        nombre: "Quinua",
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

    const resultado = await listar(repositorio, 1);

    expect(resultado.total).toBe(2);
    expect(resultado.productos.map((producto) => producto.nombre)).toEqual([
      "Miel",
      "Quinua",
    ]);
  });

  it("devuelve lista vacía cuando la cooperativa no tiene productos activos", async () => {
    const repositorio = crearProductosRepositorioEnMemoria([
      crearProducto({ activo: false }),
    ]);

    const resultado = await listar(repositorio, 1);

    expect(resultado).toEqual({ productos: [], total: 0 });
  });

  it("devuelve lista vacía cuando la cooperativa no existe", async () => {
    const repositorio = crearProductosRepositorioEnMemoria([
      crearProducto(),
    ]);

    const resultado = await repositorio.listarActivosPorCooperativa({
      cooperativaId: ID_COOPERATIVA_SIN_PRODUCTOS,
      limite: 20,
      desplazamiento: 0,
    });

    expect(resultado).toEqual({ productos: [], total: 0 });
  });

  it("proyecta solo las columnas necesarias y normaliza descripción ausente", async () => {
    const repositorio = crearProductosRepositorioEnMemoria([
      crearProducto({ descripcion: undefined }),
    ]);

    const resultado = await listar(repositorio, 1);

    expect(resultado.productos).toEqual([
      {
        id: ID_PRODUCTO_1,
        cooperativaId: ID_COOPERATIVA,
        nombre: "Miel",
        descripcion: null,
        precioUnitario: 150000,
        stockDisponible: 100,
      },
    ]);
    expect(Object.keys(resultado.productos[0]).sort()).toEqual([
      "cooperativaId",
      "descripcion",
      "id",
      "nombre",
      "precioUnitario",
      "stockDisponible",
    ]);
    expect(resultado.productos[0]).not.toHaveProperty("activo");
    expect(resultado.productos[0]).not.toHaveProperty("creadoEn");
    expect(resultado.productos[0]).not.toHaveProperty("actualizadoEn");
  });

  it("no muta el arreglo inicial entre llamadas", async () => {
    const productos = [crearProducto()];
    const repositorio = crearProductosRepositorioEnMemoria(productos);

    const primera = await listar(repositorio, 1);
    const segunda = await listar(repositorio, 1);

    expect(segunda).toEqual(primera);
    expect(productos).toHaveLength(1);
  });

  it.each<[number, number]>([
    [0, 0],
    [1, 1],
    [19, 19],
    [20, 20],
    [21, 20],
  ])(
    "pagina de a 20 sobre un total de %i productos",
    async (cantidad, esperadosEnPrimeraPagina) => {
      const repositorio = crearProductosRepositorioEnMemoria(
        crearProductos(cantidad),
      );

      const primeraPagina = await listar(repositorio, 1);

      expect(primeraPagina.total).toBe(cantidad);
      expect(primeraPagina.productos).toHaveLength(esperadosEnPrimeraPagina);
    },
  );

  it("devuelve el resto en la segunda página y vacío en la tercera", async () => {
    const repositorio = crearProductosRepositorioEnMemoria(
      crearProductos(21),
    );

    const segundaPagina = await listar(repositorio, 2);
    const terceraPagina = await listar(repositorio, 3);

    expect(segundaPagina.total).toBe(21);
    expect(segundaPagina.productos).toHaveLength(1);
    expect(segundaPagina.productos[0]?.id).toBe(
      "33333333-3333-4333-8333-000000000021",
    );
    expect(terceraPagina).toEqual({ productos: [], total: 21 });
  });

  it("devuelve lista vacía cuando el desplazamiento supera el total", async () => {
    const repositorio = crearProductosRepositorioEnMemoria(
      crearProductos(5),
    );

    const resultado = await repositorio.listarActivosPorCooperativa({
      cooperativaId: ID_COOPERATIVA,
      limite: 20,
      desplazamiento: 100,
    });

    expect(resultado).toEqual({ productos: [], total: 5 });
  });
});
