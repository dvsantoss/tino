import axios, { isAxiosError } from 'axios';

import { buildLoginUrl, currentReturnTo, isAuthPath } from '@/shared/lib/return-to';

// 401 nessas rotas é resposta esperada (senha errada, sessão já encerrada), não sessão que caiu
const OWN_401_URLS = ['/auth/login', '/auth/logout'];

// "/api" é repassado à API pelo rewrite do next.config.ts, então não há CORS
export const api = axios.create({ baseURL: '/api', withCredentials: true });

let isRedirecting = false;

// Sessão expirou ou foi encerrada durante o uso: vai ao login uma vez só, guardando a página
// O axios sempre rejeita com Error (AxiosError ou erro de rede)
export function handleUnauthorized(error: Error): Promise<never> {
  if (
    isAxiosError(error) &&
    error.response?.status === 401 &&
    !OWN_401_URLS.includes(error.config?.url ?? '') &&
    !isAuthPath(window.location.pathname) &&
    !isRedirecting
  ) {
    isRedirecting = true;
    // Navegação completa: descarta de uma vez o cache do usuário anterior
    window.location.assign(buildLoginUrl(currentReturnTo()));
  }
  return Promise.reject(error);
}

api.interceptors.response.use(undefined, handleUnauthorized);

export function resetUnauthorizedRedirect() {
  isRedirecting = false;
}
