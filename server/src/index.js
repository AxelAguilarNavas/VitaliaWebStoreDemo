import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { loadConfig } from './config.js';
import { createOrderStore } from './orderStore.js';
import { createNexoraClient } from './nexoraClient.js';
import { createSyncer } from './syncer.js';
import { createApp } from './app.js';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

const config = loadConfig();
const store = createOrderStore({ file: config.ordersFile });
const client = createNexoraClient({ baseUrl: config.baseUrl, secret: config.secret });
const syncer = createSyncer({ store, client, slug: config.slug });
const app = createApp({ config, store, syncer });

app.listen(config.port, () => {
  console.log(`[vitalia] servidor en http://localhost:${config.port}`);
  console.log(
    `[nexora] ${config.slug && config.secret ? `conectado a ${config.baseUrl} (tienda ${config.slug})` : 'SIN CONFIGURAR: rellena NEXORA_STORE_SLUG y NEXORA_STORE_SECRET en server/.env'}`,
  );
  if (!config.adminPassword) console.log('[admin] /admin-demo desactivado: define DEMO_ADMIN_PASSWORD');
  syncer.resumePending();
});
