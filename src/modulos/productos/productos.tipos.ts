import { Centavos, Id } from "../../tipos/dominio";

export interface ListarProductosQueryDto {
  cooperativaId: Id;
  pagina: number;
}

export interface ProductoListado {
  id: Id;
  cooperativaId: Id;
  nombre: string;
  descripcion: string | null;
  precioUnitario: Centavos;
  stockDisponible: number;
}

export interface PaginacionRespuesta {
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
}

export interface ListarProductosRespuesta {
  productos: ProductoListado[];
  paginacion: PaginacionRespuesta;
}
