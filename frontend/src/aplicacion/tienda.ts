import { configureStore } from "@reduxjs/toolkit";
import { catalogoReducer } from "../modulos/catalogo/catalogoSlice";

export const tienda = configureStore({
  reducer: {
    catalogo: catalogoReducer,
  },
});

export type EstadoRaiz = ReturnType<typeof tienda.getState>;
export type DespachoApp = typeof tienda.dispatch;
