import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Instruções para agentes ficam no CLAUDE.md da raiz, não num AGENTS.md gerado
  agentRules: false,
  // O pacote exporta TypeScript cru; o Next precisa compilá-lo junto com o app
  transpilePackages: ['@repo/shared'],
};

export default nextConfig;
