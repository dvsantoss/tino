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

export class ValidationError extends HttpError {
  constructor(message: string) {
    super(400, message);
  }
}

// Sem sessão válida, ou credenciais erradas no login
export class UnauthorizedError extends HttpError {
  constructor(message: string) {
    super(401, message);
  }
}

// Também para registro de outro usuário: para quem chama, ele não existe
export class NotFoundError extends HttpError {
  constructor(message: string) {
    super(404, message);
  }
}

export class ConflictError extends HttpError {
  constructor(message: string) {
    super(409, message);
  }
}
