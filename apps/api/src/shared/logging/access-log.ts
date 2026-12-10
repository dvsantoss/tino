type AccessEvent = 'access:login' | 'access:logout';

// Só estes campos: senha, hash e token não têm por onde entrar no log
export type AccessLogFields = {
  ip: string;
  target?: string;
  result?: 'success' | 'failure';
  reason?: 'user-not-found' | 'invalid-password';
};

// Uma linha JSON por evento, fácil de filtrar e de trocar por um logger depois
export function logAccess(event: AccessEvent, fields: AccessLogFields) {
  console.info(JSON.stringify({ event, at: new Date().toISOString(), ...fields }));
}
