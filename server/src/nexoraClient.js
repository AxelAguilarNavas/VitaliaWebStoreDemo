import crypto from 'node:crypto';

/** HMAC-SHA256 hex de `"<timestamp>." + body` (los mismos bytes que se envían). */
export function signBody(secret, timestamp, body) {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.`).update(body).digest('hex');
}

/**
 * Cliente de la API de ingesta de Nexora Hub. Es el ÚNICO sitio donde se usa el secreto.
 * Devuelve { status, body }; status 0 = fallo de red/timeout.
 */
export function createNexoraClient({
  baseUrl,
  secret,
  fetchImpl = globalThis.fetch,
  nowSeconds = () => Math.floor(Date.now() / 1000),
  timeoutMs = 10000,
} = {}) {
  return {
    configured: Boolean(baseUrl && secret),
    async post(path, payload) {
      const body = JSON.stringify(payload); // se serializa una sola vez
      const ts = String(nowSeconds());
      const signature = signBody(secret, ts, body);
      try {
        const res = await fetchImpl(`${baseUrl.replace(/\/$/, '')}${path}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-samvete-timestamp': ts,
            'x-samvete-ingest-version': '1',
            'x-samvete-signature': `sha256=${signature}`,
          },
          body,
          signal: AbortSignal.timeout(timeoutMs),
        });
        return { status: res.status, body: await res.json().catch(() => null) };
      } catch (err) {
        return { status: 0, body: null, networkError: err?.name || 'NetworkError' };
      }
    },
  };
}

/** Atajo equivalente al del prompt, leyendo la configuración del entorno. */
export function postToNexora(path, payload, env = process.env) {
  return createNexoraClient({ baseUrl: env.NEXORA_BASE_URL, secret: env.NEXORA_STORE_SECRET }).post(path, payload);
}
