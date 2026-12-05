import { ProductosRepositorio } from "./productos.repositorio";
import {
  ListarProductosQueryDto,
  ListarProductosRespuesta,
} from "./productos.tipos";

const PRODUCTOS_POR_PAGINA = 20;

export function crearProductosServicio(repositorio: ProductosRepositorio) {
  return {
    async listarProductos(
      datos: ListarProductosQueryDto,
    ): Promise<ListarProductosRespuesta> {
      const desplazamiento = (datos.pagina - 1) * PRODUCTOS_POR_PAGINA;

      const { productos, total } =
        await repositorio.listarActivosPorCooperativa({
          cooperativaId: datos.cooperativaId,
          limite: PRODUCTOS_POR_PAGINA,
          desplazamiento,
        });

      return {
        productos,
        paginacion: {
          pagina: datos.pagina,
          porPagina: PRODUCTOS_POR_PAGINA,
          total,
          totalPaginas:
            total === 0 ? 0 : Math.ceil(total / PRODUCTOS_POR_PAGINA),
        },
      };
    },
  };
}
