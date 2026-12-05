import { ProductoCatalogo } from "./catalogo.tipos";
import estilos from "./TarjetaProducto.module.css";

const formateadorPesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

export interface TarjetaProductoProps {
  producto: ProductoCatalogo;
}

export function formatearPrecio(precioUnitario: number): string {
  return formateadorPesos.format(precioUnitario / 100);
}

export function TarjetaProducto({ producto }: TarjetaProductoProps) {
  const tituloId = `producto-${producto.id}`;
  const sinStock = producto.stockDisponible === 0;

  return (
    <article className={estilos.tarjeta} aria-labelledby={tituloId}>
      <h3 id={tituloId} className={estilos.nombre}>
        {producto.nombre}
      </h3>
      <p className={estilos.precio}>
        {formatearPrecio(producto.precioUnitario)}
      </p>
      {sinStock ? (
        <p className={estilos.sinStock}>Sin stock</p>
      ) : (
        <p className={estilos.stock}>Stock: {producto.stockDisponible}</p>
      )}
    </article>
  );
}
