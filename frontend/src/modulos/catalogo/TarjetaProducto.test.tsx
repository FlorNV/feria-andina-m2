import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TarjetaProducto } from "./TarjetaProducto";
import { ProductoCatalogo } from "./catalogo.tipos";

const PRECIO_FORMATEADO = /^\$\s1\.500,00$/;

function crearProducto(parcial?: Partial<ProductoCatalogo>): ProductoCatalogo {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    cooperativaId: "11111111-1111-4111-8111-111111111111",
    nombre: "Miel",
    descripcion: "Miel de abeja artesanal",
    precioUnitario: 150000,
    stockDisponible: 12,
    ...parcial,
  };
}

describe("TarjetaProducto", () => {
  it("muestra el nombre, el precio en pesos y el stock disponible", () => {
    render(<TarjetaProducto producto={crearProducto()} />);

    expect(screen.getByRole("heading", { name: "Miel" })).toBeInTheDocument();
    expect(screen.getByText(PRECIO_FORMATEADO)).toBeInTheDocument();
    expect(screen.getByText("Stock: 12")).toBeInTheDocument();
    expect(screen.queryByText("Sin stock")).not.toBeInTheDocument();
  });

  it("muestra «Sin stock» cuando el stock es 0", () => {
    render(
      <TarjetaProducto producto={crearProducto({ stockDisponible: 0 })} />,
    );

    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(screen.queryByText(/Stock:/)).not.toBeInTheDocument();
  });
});
