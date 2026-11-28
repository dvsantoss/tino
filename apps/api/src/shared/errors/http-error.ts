// Erro com status HTTP e mensagem para o usuário, em pt-BR e sem detalhe interno
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
