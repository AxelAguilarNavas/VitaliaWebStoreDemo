import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { STATUS_LABELS, formatDate, money } from '../lib/format.js';

const SYNC_LABEL = { ok: 'ok', pending: 'pending', error: 'error' };

export default function AdminDemo() {
  const [password, setPassword] = useState(() => sessionStorage.getItem('vitalia_admin') || '');
  const [authed, setAuthed] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const headers = useCallback(() => ({ 'x-admin-password': password }), [password]);

  const load = useCallback(async () => {
    try {
      setData(await api('/api/admin/orders', { headers: headers() }));
      setAuthed(true);
      setError('');
      sessionStorage.setItem('vitalia_admin', password);
    } catch (e) {
      setAuthed(false);
      sessionStorage.removeItem('vitalia_admin');
      setError(e.message);
    }
  }, [headers, password]);

  useEffect(() => {
    if (password && !authed) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!authed) return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [authed, load]);

  async function act(id, path, body) {
    try {
      await api(`/api/admin/orders/${id}/${path}`, { method: 'POST', headers: headers(), body });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!authed) {
    return (
      <section className="container narrow section">
        <h1>Admin demo</h1>
        <form className="card pad form" onSubmit={(e) => { e.preventDefault(); load(); }}>
          <div className="field">
            <label htmlFor="pw">Contraseña</label>
            <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
          </div>
          <button className="btn" disabled={!password}>Entrar</button>
        </form>
        <div role="alert">{error && <p className="alert">{error}</p>}</div>
      </section>
    );
  }

  return (
    <section className="container section">
      <div className="row between">
        <h1>Pedidos de la demo</h1>
        <button className="btn btn-ghost btn-small" onClick={() => { sessionStorage.removeItem('vitalia_admin'); setAuthed(false); setPassword(''); }}>Salir</button>
      </div>
      {!data.nexoraConfigured && <p className="alert">Nexora Hub no está configurado en el servidor (falta slug o secreto).</p>}
      <div role="alert">{error && <p className="alert">{error}</p>}</div>
      {data.orders.length === 0 ? (
        <p className="muted">Todavía no hay pedidos.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Pedidos y estado de sincronización con Nexora Hub</caption>
            <thead>
              <tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Sync</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td>#{o.number}</td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{o.customer.name}<br /><span className="muted small">{o.customer.email}</span></td>
                  <td>{money(o.totals.totalCents)}</td>
                  <td><span className={`status status-${o.status}`}>{STATUS_LABELS[o.status] ?? o.status}</span></td>
                  <td>
                    <span className={`sync sync-${o.sync.state}`}>{SYNC_LABEL[o.sync.state]}</span>
                    {o.sync.error && <div className="small muted" title={o.sync.error}>{o.sync.error}</div>}
                    {o.sync.attempts > 0 && <div className="small muted">intentos: {o.sync.attempts}</div>}
                  </td>
                  <td className="actions">
                    <button className="btn btn-small btn-ghost" onClick={() => act(o.id, 'retry')} disabled={o.sync.state === 'ok'}>Reintentar</button>
                    {o.status === 'processing' && (
                      <button className="btn btn-small" onClick={() => act(o.id, 'status', { status: 'completed' })}>Marcar completado</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
