import { Cooperativa, Producto } from "./tipos/dominio";

const FECHA_SEMILLA = "2026-12-02T12:00:00.000Z";

export const IDS_SEMILLA = {
  cooperativaAndina: "11111111-1111-4111-8111-111111111111",
  cooperativaOtra: "22222222-2222-4222-8222-222222222222",
  productoMiel: "33333333-3333-4333-8333-333333333333",
  productoQuinua: "44444444-4444-4444-8444-444444444444",
  productoOtraCooperativa: "55555555-5555-4555-8555-555555555555",
  productoInactivo: "66666666-6666-4666-8666-666666666666",
  productoSinStock: "77777777-7777-4777-8777-777777777777",
  comprador: "88888888-8888-4888-8888-888888888888",
} as const;

export function crearDatosSemilla(): {
  cooperativas: Cooperativa[];
  productos: Producto[];
} {
  const cooperativas: Cooperativa[] = [
    {
      id: IDS_SEMILLA.cooperativaAndina,
      nombre: "Cooperativa Andina",
      activa: true,
      creadaEn: FECHA_SEMILLA,
      actualizadaEn: FECHA_SEMILLA,
    },
    {
      id: IDS_SEMILLA.cooperativaOtra,
      nombre: "Cooperativa del Valle",
      activa: true,
      creadaEn: FECHA_SEMILLA,
      actualizadaEn: FECHA_SEMILLA,
    },
  ];

  const productos: Producto[] = [
    {
      id: IDS_SEMILLA.productoMiel,
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      nombre: "Miel",
      descripcion: "Miel de abeja artesanal",
      precioUnitario: 150000,
      stockDisponible: 100,
      activo: true,
      creadoEn: FECHA_SEMILLA,
      actualizadoEn: FECHA_SEMILLA,
    },
    {
      id: IDS_SEMILLA.productoQuinua,
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      nombre: "Quinua",
      descripcion: "Quinua real en grano",
      precioUnitario: 150000,
      stockDisponible: 50,
      activo: true,
      creadoEn: FECHA_SEMILLA,
      actualizadoEn: FECHA_SEMILLA,
    },
    {
      id: IDS_SEMILLA.productoOtraCooperativa,
      cooperativaId: IDS_SEMILLA.cooperativaOtra,
      nombre: "Café",
      descripcion: "Café de los valles",
      precioUnitario: 120000,
      stockDisponible: 20,
      activo: true,
      creadoEn: FECHA_SEMILLA,
      actualizadoEn: FECHA_SEMILLA,
    },
    {
      id: IDS_SEMILLA.productoInactivo,
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      nombre: "Api",
      descripcion: "Bebida de maíz morado",
      precioUnitario: 80000,
      stockDisponible: 10,
      activo: false,
      creadoEn: FECHA_SEMILLA,
      actualizadoEn: FECHA_SEMILLA,
    },
    {
      id: IDS_SEMILLA.productoSinStock,
      cooperativaId: IDS_SEMILLA.cooperativaAndina,
      nombre: "Harina",
      descripcion: "Harina de trigo",
      precioUnitario: 90000,
      stockDisponible: 0,
      activo: true,
      creadoEn: FECHA_SEMILLA,
      actualizadoEn: FECHA_SEMILLA,
    },
  ];

  return { cooperativas, productos };
}
