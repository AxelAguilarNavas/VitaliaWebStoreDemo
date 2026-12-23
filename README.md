# Vitalia — página de ventas demo (conectada a Nexora Hub)

Tienda online de bienestar **de demostración**: pagos simulados y datos ficticios. Cada pedido hecho en la web
se reporta a **Nexora Hub** mediante su API de ingesta firmada con HMAC-SHA256, y cancelar un pedido también se reporta.

- `web/` — React + Vite (interfaz en español, EUR con `Intl.NumberFormat('es-ES')`).
- `server/` — Node 20 + Express. **Toda llamada a Nexora Hub la hace el servidor**: el navegador nunca ve el secreto.
- `shared/` — catálogo y cálculo de totales usados por ambos.
- `.claude/agents/` — equipo de 7 agentes (PO, Arquitecto, Planificador, UX/UI, Codificador, QA, Documentador).

## 1. Crear la tienda en Nexora Hub

1. Entra en Nexora Hub como **Root** → Configuración → Aplicación → **API de pedidos**.
2. Conecta la tienda: empresa **Vitalia**, tipo **«Otro sistema (API)»**.
3. Copia el **slug** (p. ej. `vitalia-web`) y el **secreto** `whsec_…` (se muestra **una sola vez**).

## 2. Configuración (`server/.env`)

```bash
cp server/.env.example server/.env
```

| Variable | Descripción |
|---|---|
| `NEXORA_BASE_URL` | `https://multichannel.goiangine.com` |
| `NEXORA_STORE_SLUG` | slug de la tienda en Nexora Hub |
| `NEXORA_STORE_SECRET` | `whsec_…` de ESA tienda |
| `DEMO_ADMIN_PASSWORD` | contraseña de `/admin-demo` |
| `PORT` | puerto del servidor (5000) |
| `CORS_ORIGIN` | origen permitido del front (`http://localhost:5173`) |
| `ORDERS_FILE` | ruta de `orders.json`; `none` desactiva la persistencia |

`.env` está en `.gitignore`. **Nunca escribas un secreto real en el repositorio.**

## 3. Ejecutar en local

```bash
npm install
npm run dev
```

Web en <http://localhost:5173> (proxy de `/api` al servidor en `:5000`). Admin: <http://localhost:5173/admin-demo>.

> En macOS el puerto 5000 suele estar ocupado por AirPlay Receiver. Si pasa, desactívalo en Ajustes del Sistema o cambia
> `PORT` en `server/.env` y el `proxy` de `web/vite.config.js`.

Sin slug/secreto el servidor arranca igualmente: los pedidos se guardan y quedan con `sync: error`
(«Nexora Hub no configurado») hasta que los rellenes y pulses **Reintentar** en el admin.

### Probar sin Nexora Hub real

```bash
MOCK_SECRET=whsec_prueba MOCK_SLUG=vitalia-web node server/scripts/mock-nexora.js
```

Arranca un Nexora simulado en `:6001` que valida la firma. Pon `NEXORA_BASE_URL=http://localhost:6001`,
`NEXORA_STORE_SLUG=vitalia-web` y `NEXORA_STORE_SECRET=whsec_prueba`. `GET /__orders` muestra lo recibido y
`POST /__mode {"down":true}` simula una caída.

## 4. Pruebas

```bash
npm test
```

Vitest: vector fijo de la firma HMAC, totales/IVA/envío, mapeo carrito → payload y reintentos con `fetch` simulado.

## 5. Cómo funciona la integración

- **Pedido nuevo:** `POST /api/ingest/orders` (idempotente por `store_slug` + `source_order_id`), estado `processing`.
- **Cambio de estado / cancelación:** `POST /api/ingest/orders/status`. Si el pedido aún no se había sincronizado,
  se reenvía primero el pedido y luego el estado (también si Nexora responde 404).
- **Firma:** cabeceras `x-samvete-timestamp`, `x-samvete-ingest-version: 1`, `x-samvete-signature: sha256=<hex>` con
  `hex = HMAC_SHA256(secreto, "<ts>." + cuerpo)`; se firman los mismos bytes enviados.
- **Fallos:** red/5xx → `sync: pending` y reintentos con espera de 1 s, 5 s, 30 s y 5 min (máx. 5 intentos);
  400/401/422 → `sync: error` sin reintento. El pedido nunca se pierde.
- **Admin demo** (`/admin-demo`, protegido por `DEMO_ADMIN_PASSWORD`): lista pedidos con su sync (`ok`/`pending`/`error`),
  permite reintentar y pasar de «En proceso» a «Completado» (cada cambio llama al endpoint de estado).
- Los logs no incluyen el secreto ni datos personales.
- Producto digital + físico: `student_email` solo se envía si el pedido es **solo digital**; `shipping` solo con productos físicos.
- No se usa el endpoint opcional de clientes (`/api/ingest/customers`).

## 6. Desplegar (una sola app)

```bash
docker build -t vitalia-web .
docker run -p 5000:5000 \
  -e NEXORA_STORE_SLUG=... -e NEXORA_STORE_SECRET=... -e DEMO_ADMIN_PASSWORD=... \
  -e CORS_ORIGIN=https://tu-dominio -e TRUST_PROXY=1 -v vitalia-data:/data vitalia-web
```

Express sirve `web/dist` y la API en el mismo puerto. Sirve la app tras HTTPS.

## Seguridad

Zod en todas las entradas del servidor, `helmet`, CORS restringido, `express-rate-limit` en `/api/checkout`,
`/api/orders/*` y `/api/admin/*`, sin `dangerouslySetInnerHTML`, comparación de contraseña en tiempo constante.
El precio siempre se calcula en el servidor desde el catálogo.
