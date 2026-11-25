import { env } from '@shared/config/env.js';
import { createServer } from './server.js';

createServer().listen(env.PORT, () => {
  console.log(`API rodando em http://localhost:${env.PORT}`);
});
