import { ErrorAplicacion } from "../../compartido/errores/error-aplicacion";
import { esUuid } from "../../compartido/validaciones/identificadores";
import { ListarProductosQueryDto } from "./productos.tipos";

const PAGINA_REGEX = /^\d+$/;

export function validarListarProductosQuery(
  query: Record<string, unknown>,
): ListarProductosQueryDto {
  const { cooperativaId, pagina } = query;

  if (typeof cooperativaId !== "string" || !esUuid(cooperativaId)) {
    throw new ErrorAplicacion(400, "cooperativaId inválido");
  }

  if (pagina === undefined) {
    return { cooperativaId, pagina: 1 };
  }

  if (typeof pagina !== "string" || !PAGINA_REGEX.test(pagina)) {
    throw new ErrorAplicacion(400, "pagina inválida");
  }

  const paginaNumero = Number(pagina);
  if (!Number.isSafeInteger(paginaNumero) || paginaNumero < 1) {
    throw new ErrorAplicacion(400, "pagina inválida");
  }

  return { cooperativaId, pagina: paginaNumero };
}
