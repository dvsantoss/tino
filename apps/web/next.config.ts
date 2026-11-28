import type { NextConfig } from 'next';

// Lido quando o next dev ou o next build começa; trocar exige reiniciar o web
const apiUrl = process.env.API_URL ?? 'http://localhost:3333';

const nextConfig: NextConfig = {
  // Instruções para agentes ficam no CLAUDE.md da raiz, não num AGENTS.md gerado
  agentRules: false,
  // O pacote exporta TypeScript cru; o Next precisa compilá-lo junto com o app
  transpilePackages: ['@repo/shared'],
  // O navegador só fala com o web; o Next repassa /api/* para a API
  rewrites: () => Promise.resolve([{ source: '/api/:path*', destination: `${apiUrl}/:path*` }]),
};

export default nextConfig;
