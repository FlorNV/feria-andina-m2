export interface ProductoCatalogo {
  id: string;
  cooperativaId: string;
  nombre: string;
  descripcion: string | null;
  precioUnitario: number;
  stockDisponible: number;
}

export interface PaginacionCatalogo {
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
}

export interface ListarProductosRespuesta {
  productos: ProductoCatalogo[];
  paginacion: PaginacionCatalogo;
}

export interface CargarProductosArgs {
  cooperativaId: string;
  pagina?: number;
}

export type EstadoCatalogo = "inactivo" | "cargando" | "exitoso" | "fallido";

export interface CatalogoState {
  productos: ProductoCatalogo[];
  paginacion: PaginacionCatalogo | null;
  estado: EstadoCatalogo;
  error: string | null;
}
