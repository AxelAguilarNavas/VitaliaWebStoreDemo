import { Link, useLocation } from 'react-router-dom';
import TotalsBox from '../components/TotalsBox.jsx';
import { money } from '../lib/format.js';

function lastOrder(state) {
  if (state?.order) return state.order;
  try {
    return JSON.parse(sessionStorage.getItem('vitalia_last_order'));
  } catch {
    return null;
  }
}

export default function Confirmation() {
  const { state } = useLocation();
  const order = lastOrder(state);
  if (!order) {
    return (
      <section className="container narrow center section">
        <h1>No hay ningún pedido reciente</h1>
        <Link className="btn" to="/catalogo">Ir al catálogo</Link>
      </section>
    );
  }
  const digital = order.items.some((i) => !i.requiresShipping);
  return (
    <section className="container narrow section">
      <div className="card pad center">
        <div className="check" aria-hidden="true">✓</div>
        <h1>¡Gracias por tu compra, {order.customer.name.split(' ')[0]}!</h1>
        <p className="lead">Tu número de pedido es <strong>#{order.number}</strong></p>
        <p className="muted">Guárdalo junto con tu correo ({order.customer.email}) para consultar o cancelar el pedido en «Mis pedidos».</p>
      </div>
      <div className="card pad">
        <h2>Resumen</h2>
        <ul className="mini">
          {order.items.map((i) => (
            <li key={i.productId}><span>{i.quantity} × {i.name}</span><span>{money(i.unitCents * i.quantity)}</span></li>
          ))}
        </ul>
        <TotalsBox totals={order.totals} />
        {digital && <p className="hint">Recibirás el acceso a tus productos digitales en {order.customer.email}.</p>}
        <p className="muted small">Demo: no se ha realizado ningún cargo ni se enviará nada.</p>
      </div>
      <p className="center row">
        <Link className="btn" to="/mis-pedidos">Mis pedidos</Link>
        <Link className="btn btn-ghost" to="/catalogo">Seguir comprando</Link>
      </p>
    </section>
  );
}
