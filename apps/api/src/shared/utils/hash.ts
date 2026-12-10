import { compare, hash, hashSync } from 'bcrypt';

export const SALT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
  return hash(password, SALT_ROUNDS);
}

export function comparePassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

// Trava o processo por ~250 ms: só para gerar um hash no boot, nunca numa requisição
export function hashPasswordSync(password: string): string {
  return hashSync(password, SALT_ROUNDS);
}
