import { describe, it, expect } from 'vitest';
import { createOrderStore } from '../src/orderStore.js';
import { createNexoraClient } from '../src/nexoraClient.js';
import { createSyncer } from '../src/syncer.js';
import { computeTotals } from '../../shared/totals.js';

const item = { productId: 41001, name: 'Kit', sku: 'kit', quantity: 2, unitCents: 3990, requiresShipping: true };

function setup(responses) {
  const calls = [];
  const queue = [...responses];
  const fetchImpl = async (url, init) => {
    calls.push({ path: new URL(url).pathname, body: JSON.parse(init.body) });
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next === 'net') throw new Error('ECONNREFUSED');
    return { status: next, json: async () => ({ message: 'x', outcome: 'created' }) };
  };
  const store = createOrderStore({ file: null });
  const timers = [];
  const logs = [];
  const syncer = createSyncer({
    store,
    slug: 'vitalia-web',
    client: createNexoraClient({ baseUrl: 'https://n.test', secret: 's', fetchImpl }),
    setTimer: (fn, ms) => {
      const t = { fn, ms };
      timers.push(t);
      return t;
    },
    clearTimer: (t) => {
      const i = timers.indexOf(t);
      if (i >= 0) timers.splice(i, 1);
    },
    log: (m) => logs.push(m),
  });
  const order = store.create({
    status: 'processing',
    createdAt: new Date().toISOString(),
    paidAt: new Date().toISOString(),
    customer: { name: 'Ana', email: 'ana@correo.test', phone: '600000000' },
    address: { street: 'Calle 1', city: 'Madrid', postcode: '28001', country: 'ES' },
    items: [item],
    totals: computeTotals([{ ...item, priceCents: item.unitCents }]),
    sync: { state: 'pending', attempts: 0, error: null, lastAttemptAt: null, nextAttemptAt: null },
    nexora: { known: false, reported: null },
  });
  return { calls, store, syncer, order, timers, logs };
}

const fireTimer = async (ctx) => {
  const t = ctx.timers.shift();
  t.fn();
  await ctx.syncer.idle();
  return t.ms;
};

describe('sincronización con reintento', () => {
  it('Nexora caído (503): pending y se envía solo al recuperarse con backoff 1 s → 5 s', async () => {
    const ctx = setup([503, 503, 200]);
    await ctx.syncer.enqueue(ctx.order.id);
    expect(ctx.order.sync.state).toBe('pending');
    expect(ctx.timers[0].ms).toBe(1000);
    expect(await fireTimer(ctx)).toBe(1000);
    expect(ctx.order.sync.state).toBe('pending');
    expect(ctx.timers[0].ms).toBe(5000);
    await fireTimer(ctx);
    expect(ctx.order.sync.state).toBe('ok');
    expect(ctx.order.nexora.known).toBe(true);
    expect(ctx.calls.every((c) => c.path === '/api/ingest/orders')).toBe(true);
  });

  it('error de red también se reintenta', async () => {
    const ctx = setup(['net', 200]);
    await ctx.syncer.enqueue(ctx.order.id);
    expect(ctx.order.sync.state).toBe('pending');
    await fireTimer(ctx);
    expect(ctx.order.sync.state).toBe('ok');
  });

  it('401 (secreto mal puesto): error sin reintento y sin programar timers', async () => {
    const ctx = setup([401]);
    await ctx.syncer.enqueue(ctx.order.id);
    expect(ctx.order.sync.state).toBe('error');
    expect(ctx.timers).toHaveLength(0);
    expect(ctx.calls).toHaveLength(1);
    expect(ctx.order.sync.error).toContain('401');
  });

  it('tras 5 intentos fallidos queda en error (retrasos 1 s, 5 s, 30 s, 5 min)', async () => {
    const ctx = setup([500]);
    await ctx.syncer.enqueue(ctx.order.id);
    const delays = [ctx.timers[0].ms];
    for (let i = 0; i < 3; i++) {
      await fireTimer(ctx);
      delays.push(ctx.timers[0].ms);
    }
    expect(delays).toEqual([1000, 5000, 30000, 300000]);
    await fireTimer(ctx);
    expect(ctx.order.sync.state).toBe('error');
    expect(ctx.calls).toHaveLength(5);
    expect(ctx.timers).toHaveLength(0);
  });

  it('cancelar un pedido aún no sincronizado reenvía primero el pedido y luego el estado', async () => {
    const ctx = setup([200]);
    ctx.order.status = 'cancelled';
    await ctx.syncer.enqueue(ctx.order.id, { reset: true });
    expect(ctx.calls.map((c) => c.path)).toEqual(['/api/ingest/orders', '/api/ingest/orders/status']);
    expect(ctx.calls[0].body.wc_status).toBe('processing');
    expect(ctx.calls[1].body).toEqual({ store_slug: 'vitalia-web', source_order_id: ctx.order.id, wc_status: 'cancelled' });
    expect(ctx.order.sync.state).toBe('ok');
  });

  it('si el estado devuelve 404 reenvía el pedido y reintenta el estado', async () => {
    const ctx = setup([200]);
    await ctx.syncer.enqueue(ctx.order.id);
    ctx.order.nexora.known = true;
    ctx.order.status = 'completed';
    // 1.ª llamada (estado) → 404, luego todo 200
    const responses = [404, 200];
    ctx.calls.length = 0;
    const client = createNexoraClient({
      baseUrl: 'https://n.test',
      secret: 's',
      fetchImpl: async (url, init) => {
        ctx.calls.push({ path: new URL(url).pathname });
        return { status: responses.length > 1 ? responses.shift() : responses[0], json: async () => ({}) };
      },
    });
    const syncer = createSyncer({ store: ctx.store, slug: 'vitalia-web', client, log: () => {} });
    await syncer.enqueue(ctx.order.id, { reset: true });
    expect(ctx.calls.map((c) => c.path)).toEqual([
      '/api/ingest/orders/status',
      '/api/ingest/orders',
      '/api/ingest/orders/status',
    ]);
    expect(ctx.order.sync.state).toBe('ok');
  });

  it('sin configuración: error inmediato y nunca se llama a la red', async () => {
    const ctx = setup([200]);
    const syncer = createSyncer({
      store: ctx.store,
      slug: '',
      client: createNexoraClient({ baseUrl: 'https://n.test', secret: '' }),
      log: () => {},
    });
    await syncer.enqueue(ctx.order.id);
    expect(ctx.order.sync.state).toBe('error');
    expect(ctx.calls).toHaveLength(0);
  });

  it('los logs no contienen datos personales', async () => {
    const ctx = setup([200]);
    await ctx.syncer.enqueue(ctx.order.id);
    const all = ctx.logs.join('\n');
    expect(all).not.toContain('ana@correo.test');
    expect(all).not.toContain('Ana');
  });
});
