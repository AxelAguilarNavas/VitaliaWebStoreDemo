import { orderToPayload, statusPayload } from './mapping.js';

// Espera tras el intento nº 1, 2, 3 y 4 (el 5.º fallo marca error): 1 s, 5 s, 30 s, 5 min.
export const DEFAULT_DELAYS_MS = [1000, 5000, 30000, 300000];
export const MAX_ATTEMPTS = 5;

const nowIso = () => new Date().toISOString();

function classify(status, endpoint) {
  if (status >= 200 && status < 300) return 'ok';
  if (status === 404 && endpoint === 'status') return 'notfound'; // pedido aún no reportado
  if ([400, 401, 403, 404, 422].includes(status)) return 'permanent'; // no se reintenta
  return 'transient'; // red (0), 5xx, 408, 429…
}

/**
 * Sincroniza pedidos con Nexora Hub. Estados: ok | pending | error.
 * - transitorio → pending + reintento con backoff (máx. 5 intentos).
 * - 400/401/422 → error inmediato, sin reintento.
 */
export function createSyncer({
  store,
  client,
  slug,
  delaysMs = DEFAULT_DELAYS_MS,
  maxAttempts = MAX_ATTEMPTS,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  log = console.log,
}) {
  const running = new Map();
  const dirty = new Set();
  const timers = new Map();

  const describe = (r) =>
    r.status === 0
      ? 'Sin conexión con Nexora Hub'
      : `HTTP ${r.status}${r.body?.message ? ` — ${String(r.body.message).slice(0, 160)}` : r.body?.code ? ` — ${r.body.code}` : ''}`;

  function logSend(endpoint, order, r) {
    // Nunca se registra el secreto ni datos personales.
    log(
      `[nexora] POST ${endpoint} pedido=${order.id} -> ${r.status || 'sin respuesta'}${
        r.body?.outcome ? ` (${r.body.outcome})` : ''
      }`,
    );
  }

  async function pass(order) {
    if (!client.configured || !slug) {
      return { kind: 'permanent', msg: 'Nexora Hub no configurado (revisa NEXORA_STORE_SLUG y NEXORA_STORE_SECRET)' };
    }
    for (let step = 0; step < 4; step++) {
      if (!order.nexora.known) {
        const r = await client.post('/api/ingest/orders', orderToPayload(order, slug, 'processing'));
        logSend('/api/ingest/orders', order, r);
        const k = classify(r.status, 'orders');
        if (k !== 'ok') return { kind: k === 'permanent' ? 'permanent' : 'transient', msg: describe(r) };
        order.nexora.known = true;
        order.nexora.reported = 'processing';
        continue;
      }
      if (order.nexora.reported !== order.status) {
        const r = await client.post('/api/ingest/orders/status', statusPayload(order, slug));
        logSend('/api/ingest/orders/status', order, r);
        const k = classify(r.status, 'status');
        if (k === 'ok') {
          order.nexora.reported = order.status;
          continue;
        }
        if (k === 'notfound') {
          order.nexora.known = false; // reenviar primero el pedido completo
          continue;
        }
        return { kind: k === 'permanent' ? 'permanent' : 'transient', msg: describe(r) };
      }
      return { kind: 'ok' };
    }
    return { kind: 'transient', msg: 'Demasiados pasos de sincronización' };
  }

  async function runOnce(order) {
    const t = timers.get(order.id);
    if (t) {
      clearTimer(t);
      timers.delete(order.id);
    }
    let res;
    try {
      res = await pass(order);
    } catch (err) {
      res = { kind: 'transient', msg: `Error interno: ${err.message}` };
    }
    const sync = order.sync;
    sync.lastAttemptAt = nowIso();
    sync.nextAttemptAt = null;
    if (res.kind === 'ok') {
      Object.assign(sync, { state: 'ok', error: null, attempts: 0 });
    } else if (res.kind === 'permanent') {
      Object.assign(sync, { state: 'error', error: res.msg, attempts: sync.attempts + 1 });
      log(`[nexora] pedido=${order.id} error permanente: ${res.msg}`);
    } else {
      sync.attempts += 1;
      sync.error = res.msg;
      if (sync.attempts >= maxAttempts) {
        sync.state = 'error';
        sync.error = `Reintentos agotados — ${res.msg}`;
        log(`[nexora] pedido=${order.id} reintentos agotados`);
      } else {
        const delay = delaysMs[Math.min(sync.attempts - 1, delaysMs.length - 1)];
        sync.state = 'pending';
        sync.nextAttemptAt = new Date(Date.now() + delay).toISOString();
        const timer = setTimer(() => {
          timers.delete(order.id);
          enqueue(order.id);
        }, delay);
        timer?.unref?.();
        timers.set(order.id, timer);
        log(`[nexora] pedido=${order.id} reintento ${sync.attempts}/${maxAttempts - 1} en ${delay} ms`);
      }
    }
    store.save();
  }

  /** Lanza una pasada de sincronización. `reset` reinicia el contador (cambio nuevo o reintento manual). */
  function enqueue(id, { reset = false } = {}) {
    const order = store.get(id);
    if (!order) return Promise.resolve();
    if (reset) {
      order.sync.attempts = 0;
      order.sync.error = null;
    }
    order.sync.state = 'pending';
    if (running.has(id)) {
      dirty.add(id);
      return running.get(id);
    }
    const p = (async () => {
      do {
        dirty.delete(id);
        await runOnce(order);
      } while (dirty.has(id));
    })().finally(() => running.delete(id));
    running.set(id, p);
    return p;
  }

  function resumePending() {
    for (const o of store.list()) if (o.sync.state === 'pending') enqueue(o.id);
  }

  return { enqueue, resumePending, idle: () => Promise.all([...running.values()]) };
}
