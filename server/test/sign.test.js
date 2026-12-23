import { describe, it, expect } from 'vitest';
import { signBody, createNexoraClient } from '../src/nexoraClient.js';

describe('firma HMAC', () => {
  it('coincide con el vector fijo (verificado con openssl)', () => {
    expect(signBody('whsec_test_secret', '1700000000', '{"a":1}')).toBe(
      'aecbc681fe3d2604c08ff8e880a0988d997a12367fcf9545e6a3b90c1dfc04b7',
    );
  });

  it('firma exactamente los bytes enviados y pone las cabeceras obligatorias', async () => {
    let seen;
    const client = createNexoraClient({
      baseUrl: 'https://nexora.test',
      secret: 'whsec_test_secret',
      nowSeconds: () => 1700000000,
      fetchImpl: async (url, init) => {
        seen = { url, init };
        return { status: 200, json: async () => ({ status: 'ok' }) };
      },
    });
    const res = await client.post('/api/ingest/orders', { a: 1 });
    expect(res.status).toBe(200);
    expect(seen.url).toBe('https://nexora.test/api/ingest/orders');
    expect(seen.init.body).toBe('{"a":1}');
    expect(seen.init.headers).toMatchObject({
      'content-type': 'application/json',
      'x-samvete-timestamp': '1700000000',
      'x-samvete-ingest-version': '1',
      'x-samvete-signature': 'sha256=aecbc681fe3d2604c08ff8e880a0988d997a12367fcf9545e6a3b90c1dfc04b7',
    });
  });

  it('un fallo de red devuelve status 0 sin lanzar', async () => {
    const client = createNexoraClient({
      baseUrl: 'https://nexora.test',
      secret: 's',
      fetchImpl: async () => {
        throw new Error('ECONNREFUSED');
      },
    });
    expect((await client.post('/x', {})).status).toBe(0);
  });
});
