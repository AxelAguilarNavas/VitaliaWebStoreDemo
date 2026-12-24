# Vitalia Web Store — tienda demo conectada a Nexora Hub

Tienda online de bienestar **de demostración** (portafolio): los pagos son simulados y los datos, ficticios.
Lo importante: **cada pedido hecho en la web se reporta a [Nexora Hub](https://multichannel.goiangine.com)**
mediante su API de ingesta firmada con HMAC-SHA256, y cancelar un pedido también se reporta.

> ⚠️ Sitio de demostración. No se realiza ningún cargo real ni envío.

## Características

- **Tienda completa en español:** inicio, catálogo con filtro Físico/Digital, detalle de producto, carrito, checkout,
  confirmación y «Mis pedidos» (consulta por correo + número, con cancelación).
- **Carrito en `localStorage`**, envío gratis desde 50 € (si no, 4,90 € solo con productos físicos) e IVA 21 % incluido y desglosado.
- **Checkout inteligente:** pide dirección solo si hay productos físicos; en pedidos solo digitales usa el correo como acceso.
- **Integración con Nexora Hub:** firma HMAC, idempotencia por pedido, reintentos con backoff y estado de sincronización.
- **Admin demo** (`/admin-demo`) para ver el estado de sync, reintentar y marcar pedidos como completados.
- **Seguridad:** el navegador nunca ve el secreto; Zod, `helmet`, CORS restringido y rate limit.
- **Accesible y responsive:** móvil primero, foco visible, contraste y `alt` en imágenes.

## Stack y estructura

| Carpeta | Contenido |
|---|---|
| `web/` | React 18 + Vite + React Router. Imágenes en `web/public/products/`. |
| `server/` | Node 20+ + Express. Cliente de Nexora Hub, cola de reintentos, rutas y admin. Sin base de datos. |
| `shared/` | Catálogo y cálculo de totales (en céntimos) usados por web y servidor. |
| `.claude/agents/` | Equipo de 7 agentes de Claude Code (ver [más abajo](#equipo-de-agentes)). |

## Puesta en marcha

### 1. Crear la tienda en Nexora Hub

1. Entra como **Root** → Configuración → Aplicación → **API de pedidos**.
2. Conecta la tienda: empresa **Vitalia**, tipo **«Otro sistema (API)»**.
3. Copia el **slug** (p. ej. `vitalia-web`) y el **secreto** `whsec_…` (se muestra **una sola vez**).

### 2. Configurar `server/.env`

```bash
cp server/.env.example server/.env
```

| Variable | Descripción |
|---|---|
| `NEXORA_BASE_URL` | `https://multichannel.goiangine.com` |
| `NEXORA_STORE_SLUG` | Slug de la tienda en Nexora Hub |
| `NEXORA_STORE_SECRET` | `whsec_…` de **esa** tienda |
| `DEMO_ADMIN_PASSWORD` | Contraseña de `/admin-demo` |
| `PORT` | Puerto del servidor (5000) |
| `CORS_ORIGIN` | Origen permitido del front (`http://localhost:5173`) |
| `ORDERS_FILE` | Ruta de `orders.json`; `none` desactiva la persistencia |
| `TRUST_PROXY` | `1` si despliegas detrás de un proxy |

`.env` está en `.gitignore`. **Nunca escribas un secreto real en el repositorio.**

### 3. Ejecutar en local

```bash
npm install
npm run dev
```

- Web: <http://localhost:5173> (proxy de `/api` al servidor en `:5000`)
- Admin: <http://localhost:5173/admin-demo>

> En macOS el puerto 5000 suele estar ocupado por AirPlay Receiver. Desactívalo en Ajustes del Sistema o cambia
> `PORT` en `server/.env` y el `proxy` de `web/vite.config.js`.

Sin slug/secreto el servidor arranca igualmente: los pedidos se guardan y quedan con `sync: error`
(«Nexora Hub no configurado») hasta que los rellenes y pulses **Reintentar** en el admin.

### Probar sin Nexora Hub real

```bash
MOCK_SECRET=whsec_prueba MOCK_SLUG=vitalia-web node server/scripts/mock-nexora.js
```

Arranca un Nexora simulado en `:6001` que valida la firma. Usa `NEXORA_BASE_URL=http://localhost:6001`,
`NEXORA_STORE_SLUG=vitalia-web` y `NEXORA_STORE_SECRET=whsec_prueba`. `GET /__orders` muestra lo recibido y
`POST /__mode {"down":true}` simula una caída.

## Integración con Nexora Hub

| Acción | Endpoint |
|---|---|
| Pedido nuevo (idempotente por `store_slug` + `source_order_id`) | `POST /api/ingest/orders` |
| Cambio de estado o cancelación | `POST /api/ingest/orders/status` |

- **Firma:** cabeceras `x-samvete-timestamp`, `x-samvete-ingest-version: 1` y `x-samvete-signature: sha256=<hex>`, con
  `hex = HMAC_SHA256(secreto, "<timestamp>." + cuerpo)`. Se firman los mismos bytes que se envían.
- **Estados:** `processing` tras el pago simulado, `completed` al marcar entregado, `cancelled` al cancelar.
- **Cancelar un pedido aún no sincronizado:** se reenvía primero el pedido y luego el estado (también si Nexora responde 404).
- **Fallos:** red/5xx → `sync: pending` con esperas de 1 s, 5 s, 30 s y 5 min (máx. 5 intentos);
  400/401/422 → `sync: error` sin reintento. El pedido nunca se pierde.
- **Digital + físico:** `student_email` solo se envía si el pedido es 100 % digital; `shipping` solo con productos físicos.
- Los logs **no incluyen** el secreto ni datos personales. El endpoint opcional de clientes no se usa.

## Pruebas

```bash
npm test
```

Vitest: vector fijo de la firma HMAC, totales/IVA/envío, mapeo carrito → payload y reintentos con `fetch` simulado (18 tests).

## Despliegue (una sola app)

```bash
docker build -t vitalia-web .
docker run -p 5000:5000 \
  -e NEXORA_STORE_SLUG=... -e NEXORA_STORE_SECRET=... -e DEMO_ADMIN_PASSWORD=... \
  -e CORS_ORIGIN=https://tu-dominio -e TRUST_PROXY=1 -v vitalia-data:/data vitalia-web
```

Express sirve `web/dist` y la API en el mismo puerto. Publícalo detrás de HTTPS.

## Seguridad

Zod en todas las entradas del servidor, `helmet`, CORS restringido, `express-rate-limit` en `/api/checkout`,
`/api/orders/*` y `/api/admin/*`, sin `dangerouslySetInnerHTML` y comparación de contraseña en tiempo constante.
El precio siempre se calcula en el servidor desde el catálogo.

La CSP (`helmet`) conserva los valores por defecto y solo amplía `script-src`, `connect-src`, `img-src` y `media-src` con el
origen de `NEXORA_BASE_URL`, necesario para el widget del chat (carga de `widget.js`, `fetch`/SSE, logo y reproducción
de audios; `media-src` añade además `blob:` para la vista previa del audio grabado). No se usa
`'unsafe-inline'` ni `'unsafe-eval'` en `script-src`.

## Equipo de agentes

`.claude/agents/` define siete subagentes de Claude Code: **PO, Arquitecto, Planificador, UX/UI, Codificador, QA y
Documentador**. Cada uno tiene herramientas mínimas y un protocolo de traspaso; solo QA marca tareas como `verified`.
Detalles en [`.claude/agents/README.md`](.claude/agents/README.md).

## Créditos de imágenes

Fotos CC0 y con atribución (Wikimedia Commons, CC BY / CC BY-SA). Detalle en
[`web/public/products/CREDITS.md`](web/public/products/CREDITS.md).
