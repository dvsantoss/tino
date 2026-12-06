import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createServer } from '../../server.js';

export type TestServer = {
  baseUrl: string;
  close: () => Promise<void>;
};

// Porta 0: o sistema escolhe uma livre, evitando conflito com a API em dev
export async function startTestServer(
  options?: Parameters<typeof createServer>[0],
): Promise<TestServer> {
  const server: Server = createServer(options).listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    baseUrl: `http://localhost:${port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
