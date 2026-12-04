export class ErrorAplicacion extends Error {
  public readonly codigoHttp: number;
  public readonly mensaje: string;

  constructor(codigoHttp: number, mensaje: string) {
    super(mensaje);
    this.codigoHttp = codigoHttp;
    this.mensaje = mensaje;
    this.name = "ErrorAplicacion";
  }
}
