import { PASSWORD_SALT_ROUNDS } from '@repo/shared';
import { compare, hash, hashSync } from 'bcrypt';

export function hashPassword(password: string): Promise<string> {
  return hash(password, PASSWORD_SALT_ROUNDS);
}

export function comparePassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

// Trava o processo por ~250 ms: só para gerar um hash no boot, nunca numa requisição
export function hashPasswordSync(password: string): string {
  return hashSync(password, PASSWORD_SALT_ROUNDS);
}
