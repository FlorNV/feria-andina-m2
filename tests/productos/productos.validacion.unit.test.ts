import { describe, expect, it } from "vitest";
import { ErrorAplicacion } from "../../src/compartido/errores/error-aplicacion";
import { validarListarProductosQuery } from "../../src/modulos/productos/productos.validacion";

const ID_COOPERATIVA = "11111111-1111-4111-8111-111111111111";

function validarError(query: Record<string, unknown>): ErrorAplicacion {
  try {
    validarListarProductosQuery(query);
  } catch (error) {
    if (error instanceof ErrorAplicacion) {
      return error;
    }
    throw error;
  }
  throw new Error("Se esperaba un error de validación");
}

describe("validarListarProductosQuery", () => {
  it.each<[string, Record<string, unknown>]>([
    ["ausente", {}],
    ["vacío", { cooperativaId: "" }],
    ["con formato inválido", { cooperativaId: "no-es-uuid" }],
    [
      "repetido",
      { cooperativaId: [ID_COOPERATIVA, ID_COOPERATIVA] },
    ],
  ])("rechaza cooperativaId %s", (_caso, query) => {
    const error = validarError(query);

    expect(error.codigoHttp).toBe(400);
    expect(error.mensaje).toBe("cooperativaId inválido");
  });

  it.each<[string, Record<string, unknown>]>([
    ["vacía", { cooperativaId: ID_COOPERATIVA, pagina: "" }],
    ["cero", { cooperativaId: ID_COOPERATIVA, pagina: "0" }],
    ["negativa", { cooperativaId: ID_COOPERATIVA, pagina: "-1" }],
    ["decimal", { cooperativaId: ID_COOPERATIVA, pagina: "1.5" }],
    ["no numérica", { cooperativaId: ID_COOPERATIVA, pagina: "abc" }],
    [
      "en notación científica",
      { cooperativaId: ID_COOPERATIVA, pagina: "1e2" },
    ],
    ["con signo", { cooperativaId: ID_COOPERATIVA, pagina: "+1" }],
    ["con espacios", { cooperativaId: ID_COOPERATIVA, pagina: " 1 " }],
    ["repetida", { cooperativaId: ID_COOPERATIVA, pagina: ["1", "2"] }],
    [
      "fuera del entero seguro",
      { cooperativaId: ID_COOPERATIVA, pagina: "9007199254740992" },
    ],
  ])("rechaza pagina %s", (_caso, query) => {
    const error = validarError(query);

    expect(error.codigoHttp).toBe(400);
    expect(error.mensaje).toBe("pagina inválida");
  });

  it("usa página 1 cuando pagina no se envía", () => {
    const resultado = validarListarProductosQuery({
      cooperativaId: ID_COOPERATIVA,
    });

    expect(resultado).toEqual({
      cooperativaId: ID_COOPERATIVA,
      pagina: 1,
    });
  });

  it("acepta pagina 1 explícita", () => {
    const resultado = validarListarProductosQuery({
      cooperativaId: ID_COOPERATIVA,
      pagina: "1",
    });

    expect(resultado).toEqual({
      cooperativaId: ID_COOPERATIVA,
      pagina: 1,
    });
  });

  it("acepta pagina con ceros a la izquierda como página 1", () => {
    const resultado = validarListarProductosQuery({
      cooperativaId: ID_COOPERATIVA,
      pagina: "01",
    });

    expect(resultado).toEqual({
      cooperativaId: ID_COOPERATIVA,
      pagina: 1,
    });
  });

  it("ignora parámetros de query desconocidos", () => {
    const resultado = validarListarProductosQuery({
      cooperativaId: ID_COOPERATIVA,
      pagina: "2",
      orden: "nombre",
      incluirInactivos: "true",
    });

    expect(resultado).toEqual({
      cooperativaId: ID_COOPERATIVA,
      pagina: 2,
    });
  });
});
