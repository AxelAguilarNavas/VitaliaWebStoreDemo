import { Link } from 'react-router-dom';
import { ProductImage } from './ProductArt.jsx';
import { money } from '../lib/format.js';
import { useCart } from '../context/CartContext.jsx';

export const typeLabel = (p) => (p.requiresShipping ? 'Envío a domicilio' : 'Digital');

export default function ProductCard({ product }) {
  const { add } = useCart();
  return (
    <article className="card product-card">
      <Link to={`/producto/${product.slug}`} className="card-media" tabIndex={-1} aria-hidden="true">
        <ProductImage product={product} decorative />
      </Link>
      <div className="card-body">
        <span className={`tag ${product.requiresShipping ? '' : 'tag-digital'}`}>{typeLabel(product)}</span>
        <h3><Link to={`/producto/${product.slug}`}>{product.name}</Link></h3>
        <p className="muted">{product.summary}</p>
        <div className="card-foot">
          <strong className="price">{money(product.priceCents)}</strong>
          <button className="btn btn-small" onClick={() => add(product.id, 1)} aria-label={`Añadir ${product.name} al carrito`}>
            Añadir
          </button>
        </div>
      </div>
    </article>
  );
}
