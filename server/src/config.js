import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export function loadConfig(env = process.env) {
  return {
    baseUrl: env.NEXORA_BASE_URL || 'https://multichannel.goiangine.com',
    slug: env.NEXORA_STORE_SLUG || '',
    secret: env.NEXORA_STORE_SECRET || '',
    port: Number(env.PORT) || 5000,
    corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
    adminPassword: env.DEMO_ADMIN_PASSWORD || '',
    ordersFile:
      env.ORDERS_FILE === 'none' ? null : env.ORDERS_FILE || path.resolve(here, '../data/orders.json'),
    webDist: path.resolve(here, '../../web/dist'),
    production: env.NODE_ENV === 'production',
    trustProxy: env.TRUST_PROXY === '1',
  };
}
