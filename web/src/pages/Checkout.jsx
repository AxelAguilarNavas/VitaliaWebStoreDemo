import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import TotalsBox from '../components/TotalsBox.jsx';
import { api, ApiError } from '../lib/api.js';
import { money } from '../lib/format.js';
import { useCart } from '../context/CartContext.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+()\s.-]{6,25}$/;

function validate(f, needsAddress) {
  const e = {};
  if (f.name.trim().length < 2) e['customer.name'] = 'Indica tu nombre';
  if (!EMAIL_RE.test(f.email.trim())) e['customer.email'] = 'Correo no válido';
  if (!PHONE_RE.test(f.phone.trim())) e['customer.phone'] = 'Teléfono no válido';
  if (needsAddress) {
    if (f.street.trim().length < 3) e['address.street'] = 'Indica la calle';
    if (f.city.trim().length < 2) e['address.city'] = 'Indica la ciudad';
    if (f.postcode.trim().length < 3) e['address.postcode'] = 'Código postal no válido';
    if (f.country.trim().length !== 2) e['address.country'] = 'Usa el código de país (p. ej. ES)';
  }
  return e;
}

export default function Checkout() {
  const { lines, totals, clear } = useCart();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', street: '', city: '', postcode: '', country: 'ES' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!lines.length) {
    return (
      <section className="container narrow center section">
        <h1>No hay nada que pagar</h1>
        <p className="muted">Tu carrito está vacío.</p>
        <Link className="btn" to="/catalogo">Ver catálogo</Link>
      </section>
    );
  }

  const set = (k) => (ev) => setF((cur) => ({ ...cur, [k]: ev.target.value }));

  async function submit(ev) {
    ev.preventDefault();
    setServerError('');
    const errs = validate(f, totals.hasPhysical);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById('form-errors')?.focus();
      return;
    }
    setBusy(true);
    try {
      const order = await api('/api/checkout', {
        method: 'POST',
        body: {
          customer: { name: f.name, email: f.email, phone: f.phone },
          ...(totals.hasPhysical ? { address: { street: f.street, city: f.city, postcode: f.postcode, country: f.country } } : {}),
          items: lines.map((l) => ({ id: l.id, quantity: l.quantity })),
        },
      });
      sessionStorage.setItem('vitalia_last_order', JSON.stringify(order));
      clear();
      navigate('/confirmacion', { state: { order } });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields);
      setServerError(err.message);
      document.getElementById('form-errors')?.focus();
    } finally {
      setBusy(false);
    }
  }

  const err = (k) => errors[k];
  return (
    <section className="container section cart-layout">
      <form onSubmit={submit} noValidate className="form">
        <h1>Finalizar compra</h1>
        <div id="form-errors" tabIndex={-1} role="alert" className={serverError || Object.keys(errors).length ? 'alert' : 'sr-only'}>
          {serverError || (Object.keys(errors).length ? 'Revisa los campos marcados.' : '')}
        </div>

        <fieldset className="card pad">
          <legend>Tus datos</legend>
          <Field id="name" label="Nombre completo" autoComplete="name" value={f.name} onChange={set('name')} error={err('customer.name')} />
          <Field id="email" type="email" label="Correo electrónico" autoComplete="email" value={f.email} onChange={set('email')} error={err('customer.email')}
            hint={totals.hasDigital ? 'Lo usaremos como correo de acceso a tus productos digitales.' : undefined} />
          <Field id="phone" type="tel" label="Teléfono" autoComplete="tel" value={f.phone} onChange={set('phone')} error={err('customer.phone')} />
        </fieldset>

        {totals.hasPhysical && (
          <fieldset className="card pad">
            <legend>Dirección de envío</legend>
            <Field id="street" label="Calle y número" autoComplete="street-address" value={f.street} onChange={set('street')} error={err('address.street')} />
            <div className="two">
              <Field id="city" label="Ciudad" autoComplete="address-level2" value={f.city} onChange={set('city')} error={err('address.city')} />
              <Field id="postcode" label="Código postal" autoComplete="postal-code" value={f.postcode} onChange={set('postcode')} error={err('address.postcode')} />
            </div>
            <Field id="country" label="País (código de 2 letras)" autoComplete="country" maxLength={2} value={f.country} onChange={set('country')} error={err('address.country')} />
          </fieldset>
        )}

        <fieldset className="card pad">
          <legend>Pago</legend>
          <div className="fake-card">
            <strong>Tarjeta de prueba (simulada)</strong>
            <span>•••• •••• •••• 4242</span>
            <small>No introduzcas datos reales de tarjeta: el pago de esta demo es ficticio.</small>
          </div>
        </fieldset>

        <button className="btn block" disabled={busy}>{busy ? 'Procesando…' : `Pagar ${money(totals.totalCents)} (simulado)`}</button>
      </form>

      <aside className="card pad summary" aria-label="Resumen del pedido">
        <h2>Tu pedido</h2>
        <ul className="mini">
          {lines.map((l) => (
            <li key={l.id}><span>{l.quantity} × {l.name}</span><span>{money(l.priceCents * l.quantity)}</span></li>
          ))}
        </ul>
        <TotalsBox totals={totals} />
      </aside>
    </section>
  );
}
