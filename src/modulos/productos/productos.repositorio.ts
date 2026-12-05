import { Id, Producto } from "../../tipos/dominio";
import { ProductoListado } from "./productos.tipos";

export interface ProductosRepositorio {
  listarActivosPorCooperativa(params: {
    cooperativaId: Id;
    limite: number;
    desplazamiento: number;
  }): Promise<{ productos: ProductoListado[]; total: number }>;
}

function aListado(producto: Producto): ProductoListado {
  return {
    id: producto.id,
    cooperativaId: producto.cooperativaId,
    nombre: producto.nombre,
    descripcion: producto.descripcion ?? null,
    precioUnitario: producto.precioUnitario,
    stockDisponible: producto.stockDisponible,
  };
}

export function crearProductosRepositorioEnMemoria(
  productosIniciales: Producto[] = [],
): ProductosRepositorio {
  const productos = [...productosIniciales];

  return {
    async listarActivosPorCooperativa({
      cooperativaId,
      limite,
      desplazamiento,
    }): Promise<{ productos: ProductoListado[]; total: number }> {
      const filtrados = productos.filter(
        (producto) =>
          producto.cooperativaId === cooperativaId && producto.activo,
      );

      return {
        productos: filtrados
          .slice(desplazamiento, desplazamiento + limite)
          .map(aListado),
        total: filtrados.length,
      };
    },
  };
}
