import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { Aplicacion } from "./Aplicacion";
import { tienda } from "./aplicacion/tienda";
import "./estilos.css";

const elementoRaiz = document.getElementById("root");

if (!elementoRaiz) {
  throw new Error("No se encontró el elemento raíz");
}

createRoot(elementoRaiz).render(
  <StrictMode>
    <Provider store={tienda}>
      <Aplicacion />
    </Provider>
  </StrictMode>,
);
