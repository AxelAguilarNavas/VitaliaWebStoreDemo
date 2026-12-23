import { Link } from 'react-router-dom';
import { ProductImage } from '../components/ProductArt.jsx';
import Quantity from '../components/Quantity.jsx';
import TotalsBox from '../components/TotalsBox.jsx';
import { money } from '../lib/format.js';
import { useCart } from '../context/CartContext.jsx';

export default function Cart() {
  const { lines, totals, setQuantity, remove } = useCart();

  if (!lines.length) {
    return (
      <section className="container narrow center section">
        <h1>Tu carrito está vacío</h1>
        <p className="muted">Todavía no has añadido nada. Échale un vistazo al catálogo.</p>
        <Link className="btn" to="/catalogo">Ver catálogo</Link>
      </section>
    );
  }

  return (
    <section className="container section cart-layout">
      <div>
        <h1>Carrito</h1>
        <ul className="lines">
          {lines.map((l) => (
            <li key={l.id} className="card line">
              <div className="thumb"><ProductImage product={l} decorative /></div>
              <div className="line-info">
                <Link to={`/producto/${l.slug}`}><strong>{l.name}</strong></Link>
                <span className="muted small">{money(l.priceCents)} · {l.requiresShipping ? 'Envío a domicilio' : 'Digital'}</span>
                <Quantity value={l.quantity} onChange={(n) => setQuantity(l.id, n)} label={l.name} />
              </div>
              <div className="line-end">
                <strong>{money(l.priceCents * l.quantity)}</strong>
                <button className="link danger" onClick={() => remove(l.id)} aria-label={`Quitar ${l.name}`}>Quitar</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="card pad summary" aria-label="Resumen del pedido">
        <h2>Resumen</h2>
        <TotalsBox totals={totals} />
        {totals.missingForFreeShippingCents > 0 && (
          <p className="hint">Te faltan {money(totals.missingForFreeShippingCents)} para el envío gratis.</p>
        )}
        <Link className="btn block" to="/checkout">Ir al pago</Link>
      </aside>
    </section>
  );
}
