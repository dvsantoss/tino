import { afterEach, describe, expect, it, vi } from 'vitest';

import { logAccess } from '@shared/logging/access-log.js';

describe('logAccess', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('escreve uma linha JSON com o evento, a hora e os campos', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    logAccess('access:login', { ip: '127.0.0.1', result: 'failure', reason: 'user-not-found' });

    expect(info).toHaveBeenCalledTimes(1);
    const line = info.mock.calls[0]![0] as string;
    expect(line).not.toContain('\n');
    expect(JSON.parse(line)).toEqual({
      event: 'access:login',
      at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/) as unknown,
      ip: '127.0.0.1',
      result: 'failure',
      reason: 'user-not-found',
    });
  });
});
