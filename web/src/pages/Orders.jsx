import { useState } from 'react';
import Field from '../components/Field.jsx';
import TotalsBox from '../components/TotalsBox.jsx';
import { api } from '../lib/api.js';
import { STATUS_LABELS, formatDate, money } from '../lib/format.js';

export default function Orders() {
  const [email, setEmail] = useState('');
  const [number, setNumber] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const creds = { email, orderNumber: number.replace(/^#/, '') };

  async function lookup(ev) {
    ev.preventDefault();
    setError('');
    setOrder(null);
    setConfirming(false);
    setBusy(true);
    try {
      setOrder(await api('/api/orders/lookup', { method: 'POST', body: creds }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      setOrder(await api('/api/orders/cancel', { method: 'POST', body: creds }));
      setConfirming(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container narrow section">
      <h1>Mis pedidos</h1>
      <p className="muted">Consulta el estado de tu pedido con tu correo y el número que recibiste al comprar.</p>
      <form onSubmit={lookup} className="card pad form" noValidate>
        <Field id="o-email" type="email" label="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <Field id="o-number" label="Número de pedido" value={number} onChange={(e) => setNumber(e.target.value)} inputMode="numeric" hint="Por ejemplo: 100001" />
        <button className="btn" disabled={busy || !email || !number}>{busy && !order ? 'Buscando…' : 'Consultar pedido'}</button>
      </form>

      <div role="alert">{error && <p className="alert">{error}</p>}</div>

      {order && (
        <article className="card pad" aria-label={`Pedido ${order.number}`}>
          <header className="row between">
            <h2>Pedido #{order.number}</h2>
            <span className={`status status-${order.status}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
          </header>
          <p className="muted">Realizado el {formatDate(order.createdAt)}</p>
          <ul className="mini">
            {order.items.map((i) => (
              <li key={i.productId}><span>{i.quantity} × {i.name}</span><span>{money(i.unitCents * i.quantity)}</span></li>
            ))}
          </ul>
          <TotalsBox totals={order.totals} />
          {order.canCancel ? (
            confirming ? (
              <div className="row" role="group" aria-label="Confirmar cancelación">
                <span>¿Seguro que quieres cancelar este pedido?</span>
                <button className="btn btn-danger" onClick={cancel} disabled={busy}>Sí, cancelar</button>
                <button className="btn btn-ghost" onClick={() => setConfirming(false)}>No</button>
              </div>
            ) : (
              <button className="btn btn-danger" onClick={() => setConfirming(true)}>Cancelar pedido</button>
            )
          ) : (
            <p className="muted">{order.status === 'cancelled' ? 'Este pedido está cancelado.' : 'Este pedido ya no se puede cancelar.'}</p>
          )}
        </article>
      )}
    </section>
  );
}
