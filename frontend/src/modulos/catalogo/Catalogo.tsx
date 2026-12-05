import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../../aplicacion/hooks";
import { cargarProductos } from "./catalogoSlice";
import { TarjetaProducto } from "./TarjetaProducto";
import estilos from "./Catalogo.module.css";

interface CatalogoProps {
  cooperativaId: string;
}

export function Catalogo({ cooperativaId }: CatalogoProps) {
  const despachar = useAppDispatch();
  const { productos, estado, error } = useAppSelector(
    (state) => state.catalogo,
  );

  useEffect(() => {
    void despachar(cargarProductos({ cooperativaId }));
  }, [despachar, cooperativaId]);

  if (estado === "inactivo" || estado === "cargando") {
    return (
      <p className={estilos.mensaje} role="status">
        Cargando productos…
      </p>
    );
  }

  if (estado === "fallido") {
    return (
      <p className={estilos.error} role="alert">
        {error ?? "No se pudo cargar el catálogo"}
      </p>
    );
  }

  if (productos.length === 0) {
    return <p className={estilos.mensaje}>No hay productos disponibles.</p>;
  }

  return (
    <section className={estilos.catalogo} aria-labelledby="titulo-catalogo">
      <h2 id="titulo-catalogo" className={estilos.titulo}>
        Catálogo de productos
      </h2>
      <ul className={estilos.grilla}>
        {productos.map((producto) => (
          <li key={producto.id} className={estilos.item}>
            <TarjetaProducto producto={producto} />
          </li>
        ))}
      </ul>
    </section>
  );
}
