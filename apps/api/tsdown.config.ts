import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  fixedExtension: false,
  // Os pacotes exportam TypeScript cru, que o Node não executa de dentro de node_modules
  noExternal: ['@repo/database', '@repo/shared'],
});
