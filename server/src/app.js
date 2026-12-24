import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import { PRODUCTS, getProductById } from '../../shared/catalog.js';
import { computeTotals } from '../../shared/totals.js';
import { checkoutSchema, lookupSchema, adminStatusSchema } from './schemas.js';

class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const parse = (schema, data) => {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const fields = {};
  for (const i of r.error.issues) fields[i.path.join('.') || '_'] ??= i.message;
  throw new HttpError(400, 'Revisa los datos enviados', fields);
};

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

export function maskEmail(email) {
  const [u, d = ''] = String(email).split('@');
  return `${u.slice(0, 1)}***@${d}`;
}

export function publicOrder(o) {
  return {
    id: o.id,
    number: String(o.id),
    status: o.status,
    createdAt: o.createdAt,
    customer: { name: o.customer.name, email: o.customer.email },
    items: o.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      quantity: i.quantity,
      unitCents: i.unitCents,
      requiresShipping: i.requiresShipping,
    })),
    totals: o.totals,
    canCancel: ['processing', 'pending', 'on-hold'].includes(o.status),
  };
}

const adminOrder = (o) => ({
  ...publicOrder(o),
  customer: { name: o.customer.name, email: maskEmail(o.customer.email) },
  sync: o.sync,
});

// Directivas CSP: valores por defecto de helmet + el origen del panel (NEXORA_BASE_URL)
// para el widget de chat (script, fetch/SSE y logo de la empresa).
export function buildCspDirectives(config) {
  const panel = new URL(config.baseUrl).origin;
  return {
    'script-src': ["'self'", panel],
    'connect-src': ["'self'", panel],
    'img-src': ["'self'", 'data:', panel],
    'media-src': ["'self'", 'blob:', panel],
    ...(config.production ? {} : { 'upgrade-insecure-requests': null }),
  };
}

export function createApp({ config, store, syncer, rateLimits = {} }) {
  const app = express();
  if (config.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: buildCspDirectives(config),
      },
    }),
  );
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '20kb' }));

  const limiter = (limit) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: 'Demasiadas solicitudes, inténtalo de nuevo en unos minutos.' },
    });
  const checkoutLimiter = limiter(rateLimits.checkout ?? 30);
  const ordersLimiter = limiter(rateLimits.orders ?? 60);
  const adminLimiter = limiter(rateLimits.admin ?? 120);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/products', (_req, res) => res.json(PRODUCTS));

  // --- Checkout (pago simulado) ---
  app.post('/api/checkout', checkoutLimiter, (req, res) => {
    const data = parse(checkoutSchema, req.body);
    const merged = new Map();
    for (const it of data.items) merged.set(it.id, (merged.get(it.id) ?? 0) + it.quantity);
    const items = [...merged].map(([id, quantity]) => {
      const p = getProductById(id);
      return {
        productId: p.id,
        name: p.name,
        sku: p.sku,
        quantity: Math.min(quantity, 20),
        unitCents: p.priceCents,
        requiresShipping: p.requiresShipping,
      };
    });
    const totals = computeTotals(items.map((i) => ({ ...i, priceCents: i.unitCents })));
    const now = new Date().toISOString();
    const order = store.create({
      status: 'processing',
      createdAt: now,
      paidAt: now,
      customer: data.customer,
      address: totals.hasPhysical ? data.address : null,
      items,
      totals,
      sync: { state: 'pending', attempts: 0, error: null, lastAttemptAt: null, nextAttemptAt: null },
      nexora: { known: false, reported: null },
    });
    console.log(`[pedido] creado #${order.id} (${items.length} líneas, ${totals.totalCents / 100} EUR)`);
    syncer.enqueue(order.id); // en segundo plano: el pedido nunca se pierde
    res.status(201).json(publicOrder(order));
  });

  // --- Mis pedidos (sin cuentas: correo + número) ---
  const findOwned = (body) => {
    const { email, orderNumber } = parse(lookupSchema, body);
    const order = store.get(orderNumber);
    if (!order || order.customer.email !== email) {
      throw new HttpError(404, 'No encontramos un pedido con esos datos');
    }
    return order;
  };

  app.post('/api/orders/lookup', ordersLimiter, (req, res) => res.json(publicOrder(findOwned(req.body))));

  app.post('/api/orders/cancel', ordersLimiter, (req, res) => {
    const order = findOwned(req.body);
    if (order.status === 'cancelled') return res.json(publicOrder(order));
    if (!publicOrder(order).canCancel) throw new HttpError(409, 'Este pedido ya no se puede cancelar');
    order.status = 'cancelled';
    console.log(`[pedido] cancelado #${order.id}`);
    syncer.enqueue(order.id, { reset: true });
    res.json(publicOrder(order));
  });

  // --- Admin demo ---
  const requireAdmin = (req, _res, next) => {
    if (!config.adminPassword) return next(new HttpError(503, 'Admin demo desactivado (falta DEMO_ADMIN_PASSWORD)'));
    const given = req.get('x-admin-password') || '';
    if (!safeEqual(given, config.adminPassword)) return next(new HttpError(401, 'Contraseña incorrecta'));
    next();
  };

  app.get('/api/admin/orders', adminLimiter, requireAdmin, (_req, res) =>
    res.json({ nexoraConfigured: Boolean(config.slug && config.secret), orders: store.list().map(adminOrder) }),
  );

  const adminOrderById = (req) => {
    const o = store.get(req.params.id);
    if (!o) throw new HttpError(404, 'Pedido no encontrado');
    return o;
  };

  app.post('/api/admin/orders/:id/retry', adminLimiter, requireAdmin, (req, res) => {
    const o = adminOrderById(req);
    syncer.enqueue(o.id, { reset: true });
    res.json(adminOrder(o));
  });

  app.post('/api/admin/orders/:id/status', adminLimiter, requireAdmin, (req, res) => {
    const o = adminOrderById(req);
    const { status } = parse(adminStatusSchema, req.body);
    if (o.status === 'cancelled') throw new HttpError(409, 'Un pedido cancelado no se puede modificar');
    o.status = status;
    syncer.enqueue(o.id, { reset: true });
    res.json(adminOrder(o));
  });

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Ruta no encontrada')));

  // --- Front en producción ---
  if (fs.existsSync(path.join(config.webDist, 'index.html'))) {
    app.use(express.static(config.webDist));
    app.get('*', (_req, res) => res.sendFile(path.join(config.webDist, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message, fields: err.fields });
    if (err instanceof ZodError) return res.status(400).json({ message: 'Datos no válidos' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON no válido' });
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Solicitud demasiado grande' });
    console.error('[error]', err.message);
    res.status(500).json({ message: 'Error interno' });
  });

  return app;
}
