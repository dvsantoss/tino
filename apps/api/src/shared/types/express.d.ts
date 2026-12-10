import type { SessionToken } from '@modules/auth/auth.token.js';

declare global {
  namespace Express {
    interface Request {
      // Preenchido pelo middleware do usuário atual em toda rota de dados
      userId: string;
      // Preenchido pelo authGuard nas rotas que exigem sessão
      session: SessionToken;
    }
  }
}

export {};
