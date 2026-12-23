// Nexora Hub SIMULADO para probar la integración en local (no es el servicio real).
// Uso: MOCK_SECRET=whsec_test node server/scripts/mock-nexora.js   (puerto MOCK_PORT, 6001 por defecto)
// Control: POST /__mode {"down":true|false} simula caída; GET /__orders lista lo recibido.
import http from 'node:http';
import crypto from 'node:crypto';

const SECRET = process.env.MOCK_SECRET || 'whsec_test_secret';
const SLUG = process.env.MOCK_SLUG || 'vitalia-web';
const PORT = Number(process.env.MOCK_PORT) || 6001;
const orders = new Map();
let down = false;
let seq = 1000;

const send = (res, status, obj) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(obj));
};

http
  .createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (req.url === '/__mode') {
        down = Boolean(JSON.parse(raw || '{}').down);
        return send(res, 200, { down });
      }
      if (req.url === '/__orders') return send(res, 200, [...orders.values()]);
      if (down) return send(res, 503, { status: 'error', message: 'Servicio no disponible (simulado)' });

      const ts = req.headers['x-samvete-timestamp'];
      const sig = String(req.headers['x-samvete-signature'] || '');
      const expected = `sha256=${crypto.createHmac('sha256', SECRET).update(`${ts}.`).update(raw).digest('hex')}`;
      const fresh = Math.abs(Date.now() / 1000 - Number(ts)) <= 300;
      const ok = sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
      if (!ok || !fresh || req.headers['x-samvete-ingest-version'] !== '1') {
        return send(res, 401, { status: 'error', message: 'Firma o timestamp no válidos' });
      }
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return send(res, 400, { status: 'error', message: 'JSON no válido' });
      }
      if (body.store_slug !== SLUG) return send(res, 422, { status: 'error', code: 'STORE_UNKNOWN', message: 'Tienda desconocida' });

      if (req.url === '/api/ingest/orders') {
        const need = ['source_order_id', 'wc_status', 'total', 'items', 'customer'];
        const missing = need.filter((k) => body[k] === undefined);
        if (missing.length) return send(res, 400, { status: 'error', message: `Faltan campos: ${missing.join(', ')}` });
        const prev = orders.get(body.source_order_id);
        const order_id = prev?.order_id ?? `ORD-${++seq}`;
        orders.set(body.source_order_id, { order_id, ...body });
        return send(res, 200, { status: 'ok', outcome: prev ? 'updated' : 'created', order_id });
      }
      if (req.url === '/api/ingest/orders/status') {
        const prev = orders.get(body.source_order_id);
        if (!prev) return send(res, 404, { status: 'error', message: 'Pedido no encontrado' });
        const outcome = prev.wc_status === body.wc_status ? 'noop' : 'updated';
        prev.wc_status = body.wc_status;
        return send(res, 200, { status: 'ok', outcome, order_id: prev.order_id });
      }
      send(res, 404, { status: 'error', message: 'Ruta no encontrada' });
    });
  })
  .listen(PORT, () => console.log(`[mock-nexora] http://localhost:${PORT} (tienda ${SLUG})`));
