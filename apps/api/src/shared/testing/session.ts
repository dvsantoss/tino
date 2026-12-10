import { SESSION_COOKIE } from '@modules/auth/auth.cookie.js';
import { signSessionToken } from '@modules/auth/auth.token.js';

// Header Cookie de uma sessão válida, sem passar pelo login
export function sessionCookie(userId: string): string {
  return `${SESSION_COOKIE}=${signSessionToken(userId)}`;
}
