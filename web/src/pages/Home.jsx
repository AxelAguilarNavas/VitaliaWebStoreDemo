import { Link } from 'react-router-dom';
import { PRODUCTS } from '@shared/catalog.js';
import ProductCard from '../components/ProductCard.jsx';

const BENEFITS = [
  { t: 'Envío rápido', d: 'Entrega en 24-72 h y envío gratis desde 50 €.' },
  { t: 'Soporte cercano', d: 'Resolvemos tus dudas por correo en menos de un día laborable.' },
  { t: 'Devoluciones fáciles', d: '30 días para devolver tu compra física sin complicaciones.' },
];

const TESTIMONIALS = [
  { q: 'El kit me ayudó a crear una rutina de verdad. Lo recomiendo sin dudar.', n: 'Lucía M.' },
  { q: 'La sesión de asesoría fue clara, amable y muy práctica.', n: 'Javier R.' },
  { q: 'El cuaderno es precioso y por fin mantengo mis hábitos.', n: 'Carmen S.' },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="tag">Bienestar cotidiano</span>
            <h1>Pequeños hábitos para sentirte mejor cada día</h1>
            <p className="lead">
              Productos y asesoría para cuidar tu descanso, tu energía y tu calma, con un enfoque sencillo y sin presiones.
            </p>
            <div className="row">
              <Link className="btn" to="/catalogo">Ver catálogo</Link>
              <Link className="btn btn-ghost" to="/producto/asesoria-online">Reservar asesoría</Link>
            </div>
          </div>
          <div className="hero-card card" aria-hidden="true">
            <div className="hero-orb" />
            <p><strong>+1.200</strong> personas ya empezaron su rutina</p>
            <p className="muted">Datos ilustrativos de la demo</p>
          </div>
        </div>
      </section>

      <section className="container section">
        <h2>Productos destacados</h2>
        <div className="grid">{PRODUCTS.slice(0, 3).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <p className="center"><Link to="/catalogo" className="link">Ver todos los productos →</Link></p>
      </section>

      <section className="container section">
        <h2>Por qué Vitalia</h2>
        <div className="grid">
          {BENEFITS.map((b) => (
            <div className="card pad" key={b.t}><h3>{b.t}</h3><p className="muted">{b.d}</p></div>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2>Lo que dicen nuestros clientes</h2>
        <div className="grid">
          {TESTIMONIALS.map((t) => (
            <figure className="card pad" key={t.n}>
              <blockquote>“{t.q}”</blockquote>
              <figcaption className="muted">— {t.n} (testimonio ficticio)</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
