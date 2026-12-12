import { describe, expect, it } from "vitest";
import { ProductosRepositorio } from "../../src/modulos/productos/productos.repositorio";
import { crearProductosServicio } from "../../src/modulos/productos/productos.servicio";
import { ProductoListado } from "../../src/modulos/productos/productos.tipos";

const ID_COOPERATIVA = "11111111-1111-4111-8111-111111111111";

interface LlamadaRepositorio {
  cooperativaId: string;
  limite: number;
  desplazamiento: number;
}

const PRODUCTO: ProductoListado = {
  id: "33333333-3333-4333-8333-333333333333",
  cooperativaId: ID_COOPERATIVA,
  nombre: "Miel",
  descripcion: "Miel de abeja artesanal",
  precioUnitario: 150000,
  stockDisponible: 100,
};

function crearRepositorioFake(productos: ProductoListado[], total: number) {
  const llamadas: LlamadaRepositorio[] = [];
  const repositorio: ProductosRepositorio = {
    async listarActivosPorCooperativa(params) {
      llamadas.push(params);
      return { productos, total };
    },
  };

  return { repositorio, llamadas };
}

describe("crearProductosServicio", () => {
  it("devuelve el contrato { productos, paginacion } y propaga la proyección", async () => {
    const { repositorio } = crearRepositorioFake([PRODUCTO], 1);
    const servicio = crearProductosServicio(repositorio);

    const respuesta = await servicio.listarProductos({
      cooperativaId: ID_COOPERATIVA,
      pagina: 1,
    });

    expect(respuesta).toEqual({
      productos: [PRODUCTO],
      paginacion: {
        pagina: 1,
        porPagina: 20,
        total: 1,
        totalPaginas: 1,
      },
    });
    expect(Object.keys(respuesta).sort()).toEqual(["paginacion", "productos"]);
    expect(Object.keys(respuesta.paginacion).sort()).toEqual([
      "pagina",
      "porPagina",
      "total",
      "totalPaginas",
    ]);
  });

  it.each<[number, number]>([
    [1, 0],
    [2, 20],
    [3, 40],
  ])(
    "calcula el desplazamiento para la página %i",
    async (pagina, desplazamientoEsperado) => {
      const { repositorio, llamadas } = crearRepositorioFake([], 0);
      const servicio = crearProductosServicio(repositorio);

      await servicio.listarProductos({
        cooperativaId: ID_COOPERATIVA,
        pagina,
      });

      expect(llamadas).toEqual([
        {
          cooperativaId: ID_COOPERATIVA,
          limite: 20,
          desplazamiento: desplazamientoEsperado,
        },
      ]);
    },
  );

  it.each<[number, number]>([
    [0, 0],
    [1, 1],
    [19, 1],
    [20, 1],
    [21, 2],
    [40, 2],
    [41, 3],
  ])(
    "calcula totalPaginas para un total de %i",
    async (total, totalPaginasEsperadas) => {
      const { repositorio } = crearRepositorioFake([], total);
      const servicio = crearProductosServicio(repositorio);

      const respuesta = await servicio.listarProductos({
        cooperativaId: ID_COOPERATIVA,
        pagina: 1,
      });

      expect(respuesta.paginacion.total).toBe(total);
      expect(respuesta.paginacion.porPagina).toBe(20);
      expect(respuesta.paginacion.totalPaginas).toBe(totalPaginasEsperadas);
    },
  );

  it("devuelve una página vacía cuando se excede el total conservando la metadata", async () => {
    const { repositorio, llamadas } = crearRepositorioFake([], 25);
    const servicio = crearProductosServicio(repositorio);

    const respuesta = await servicio.listarProductos({
      cooperativaId: ID_COOPERATIVA,
      pagina: 3,
    });

    expect(respuesta).toEqual({
      productos: [],
      paginacion: {
        pagina: 3,
        porPagina: 20,
        total: 25,
        totalPaginas: 2,
      },
    });
    expect(llamadas).toEqual([
      {
        cooperativaId: ID_COOPERATIVA,
        limite: 20,
        desplazamiento: 40,
      },
    ]);
  });
});
