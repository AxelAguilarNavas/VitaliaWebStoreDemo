import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProductBySlug } from '@shared/catalog.js';
import { ProductImage } from '../components/ProductArt.jsx';
import Quantity from '../components/Quantity.jsx';
import { typeLabel } from '../components/ProductCard.jsx';
import { money } from '../lib/format.js';
import { useCart } from '../context/CartContext.jsx';

export default function Product() {
  const { slug } = useParams();
  const product = getProductBySlug(slug);
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) {
    return (
      <section className="container narrow center">
        <h1>Producto no encontrado</h1>
        <Link className="btn" to="/catalogo">Volver al catálogo</Link>
      </section>
    );
  }

  return (
    <section className="container section detail">
      <div className="card card-media-lg"><ProductImage product={product} eager /></div>
      <div>
        <p><Link to="/catalogo" className="link">← Catálogo</Link></p>
        <span className={`tag ${product.requiresShipping ? '' : 'tag-digital'}`}>{typeLabel(product)}</span>
        <h1>{product.name}</h1>
        <p className="price big">{money(product.priceCents)} <span className="muted small">IVA incluido</span></p>
        <p>{product.description}</p>
        <p className="muted">
          {product.requiresShipping
            ? 'Envío gratis desde 50 € de compra (si no, 4,90 €).'
            : 'Producto digital: recibirás el acceso en tu correo. Sin gastos de envío.'}
        </p>
        <div className="row">
          <Quantity value={qty} onChange={(n) => setQty(Math.max(1, Math.min(20, n)))} label={product.name} />
          <button
            className="btn"
            onClick={() => {
              add(product.id, qty);
              setAdded(true);
            }}
          >
            Añadir al carrito
          </button>
        </div>
        <p role="status" className="ok-msg">
          {added && (<>Añadido al carrito. <Link className="link" to="/carrito">Ver carrito</Link></>)}
        </p>
      </div>
    </section>
  );
}
