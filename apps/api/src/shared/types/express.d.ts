// Preenchido pelo middleware do usuário atual em toda rota de dados
declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}

export {};
