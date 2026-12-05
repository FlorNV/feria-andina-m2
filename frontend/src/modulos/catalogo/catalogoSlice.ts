import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  CargarProductosArgs,
  CatalogoState,
  ListarProductosRespuesta,
  PaginacionCatalogo,
  ProductoCatalogo,
} from "./catalogo.tipos";

const MENSAJE_ERROR_GENERICO = "No se pudo cargar el catálogo";

const estadoInicial: CatalogoState = {
  productos: [],
  paginacion: null,
  estado: "inactivo",
  error: null,
};

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esProductoCatalogo(valor: unknown): valor is ProductoCatalogo {
  if (!esObjeto(valor)) {
    return false;
  }

  return (
    typeof valor.id === "string" &&
    typeof valor.cooperativaId === "string" &&
    typeof valor.nombre === "string" &&
    (typeof valor.descripcion === "string" || valor.descripcion === null) &&
    typeof valor.precioUnitario === "number" &&
    typeof valor.stockDisponible === "number"
  );
}

function esPaginacionCatalogo(valor: unknown): valor is PaginacionCatalogo {
  if (!esObjeto(valor)) {
    return false;
  }

  return (
    typeof valor.pagina === "number" &&
    typeof valor.porPagina === "number" &&
    typeof valor.total === "number" &&
    typeof valor.totalPaginas === "number"
  );
}

function esListarProductosRespuesta(
  valor: unknown,
): valor is ListarProductosRespuesta {
  if (!esObjeto(valor)) {
    return false;
  }

  return (
    Array.isArray(valor.productos) &&
    valor.productos.every(esProductoCatalogo) &&
    esPaginacionCatalogo(valor.paginacion)
  );
}

function esRespuestaError(valor: unknown): valor is { error: string } {
  return esObjeto(valor) && typeof valor.error === "string";
}

export const cargarProductos = createAsyncThunk<
  ListarProductosRespuesta,
  CargarProductosArgs,
  { rejectValue: string }
>(
  "catalogo/cargarProductos",
  async ({ cooperativaId, pagina = 1 }, { rejectWithValue }) => {
    try {
      const parametros = new URLSearchParams({
        cooperativaId,
        pagina: String(pagina),
      });
      const respuesta = await fetch(`/productos?${parametros.toString()}`);

      if (!respuesta.ok) {
        const cuerpo: unknown = await respuesta.json().catch(() => null);
        return rejectWithValue(
          esRespuestaError(cuerpo) ? cuerpo.error : MENSAJE_ERROR_GENERICO,
        );
      }

      const cuerpo: unknown = await respuesta.json();
      if (!esListarProductosRespuesta(cuerpo)) {
        return rejectWithValue("Respuesta inválida del servidor");
      }

      return cuerpo;
    } catch {
      return rejectWithValue(MENSAJE_ERROR_GENERICO);
    }
  },
);

const catalogoSlice = createSlice({
  name: "catalogo",
  initialState: estadoInicial,
  reducers: {
    reiniciarCatalogo: () => estadoInicial,
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductos.pending, (state) => {
        state.estado = "cargando";
        state.error = null;
      })
      .addCase(cargarProductos.fulfilled, (state, action) => {
        state.estado = "exitoso";
        state.productos = action.payload.productos;
        state.paginacion = action.payload.paginacion;
      })
      .addCase(cargarProductos.rejected, (state, action) => {
        state.estado = "fallido";
        state.error =
          action.payload ?? action.error.message ?? MENSAJE_ERROR_GENERICO;
      });
  },
});

export const { reiniciarCatalogo } = catalogoSlice.actions;
export const catalogoReducer = catalogoSlice.reducer;
