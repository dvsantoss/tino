export const LOGIN_PATH = '/entrar';
export const REGISTER_PATH = '/criar-conta';
export const RETURN_TO_PARAM = 'returnTo';

const HOME_PATH = '/';
const AUTH_PATHS = [LOGIN_PATH, REGISTER_PATH];

export function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.includes(pathname);
}

// Contra open redirect: só caminho interno. "//x.com", "/\x.com" e caractere de controle
// viram outro site em alguns navegadores
export function sanitizeReturnTo(value: string | null | undefined): string {
  const isInternal =
    !!value &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    ![...value].some((char) => char.charCodeAt(0) < 0x20);
  if (!isInternal) return HOME_PATH;

  const pathname = value.split(/[?#]/, 1)[0] ?? '';
  return isAuthPath(pathname) ? HOME_PATH : value;
}

export function buildLoginUrl(returnTo: string): string {
  const safe = sanitizeReturnTo(returnTo);
  if (safe === HOME_PATH) return LOGIN_PATH;
  return `${LOGIN_PATH}?${new URLSearchParams({ [RETURN_TO_PARAM]: safe })}`;
}

export function currentReturnTo(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function consumeReturnTo(searchParams: Pick<URLSearchParams, 'get'>): string {
  return sanitizeReturnTo(searchParams.get(RETURN_TO_PARAM));
}
