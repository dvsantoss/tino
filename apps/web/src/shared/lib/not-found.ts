import { isAxiosError } from 'axios';
import { notFound } from 'next/navigation';

// Recurso inexistente e recurso de outro usuário chegam iguais: a API responde 404 aos dois
export function isNotFoundError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

// Chame no corpo do componente, logo após o hook: notFound() só chega ao not-found.tsx durante a renderização
export function notFoundOn404(error: unknown): void {
  if (isNotFoundError(error)) notFound();
}
