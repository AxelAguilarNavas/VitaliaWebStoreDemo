import { NavLink, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';

export default function Layout({ children }) {
  const { count } = useCart();
  return (
    <>
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <header className="site-header">
        <div className="container bar">
          <Link to="/" className="brand" aria-label="Vitalia, inicio">
            <span className="brand-mark" aria-hidden="true">V</span> Vitalia
          </Link>
          <nav aria-label="Principal" className="nav">
            <NavLink to="/" end>Inicio</NavLink>
            <NavLink to="/catalogo">Catálogo</NavLink>
            <NavLink to="/mis-pedidos">Mis pedidos</NavLink>
            <NavLink to="/carrito" className="cart-link">
              Carrito
              <span className="badge" aria-label={`${count} artículos en el carrito`}>{count}</span>
            </NavLink>
          </nav>
        </div>
      </header>
      <main id="contenido">{children}</main>
      <footer className="site-footer">
        <div className="container">
          <p><strong>Sitio de demostración.</strong> Los pagos son simulados y los datos, ficticios. No se realiza ningún cargo real ni envío.</p>
          <p className="muted small">Fotos: Shixart1985 (CC BY 2.0) y BogTar201213 (CC BY-SA 4.0) vía Wikimedia Commons; resto CC0.</p>
          <p className="muted">© 2026 Vitalia · Demo conectada a Nexora Hub</p>
        </div>
      </footer>
    </>
  );
}
