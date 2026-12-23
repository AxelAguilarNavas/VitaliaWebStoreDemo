import { useState } from 'react';
import { PRODUCTS } from '@shared/catalog.js';
import ProductCard from '../components/ProductCard.jsx';

const FILTERS = [
  { id: 'todos', label: 'Todos', test: () => true },
  { id: 'fisico', label: 'Físicos', test: (p) => p.requiresShipping },
  { id: 'digital', label: 'Digitales', test: (p) => !p.requiresShipping },
];

export default function Catalog() {
  const [filter, setFilter] = useState('todos');
  const list = PRODUCTS.filter(FILTERS.find((f) => f.id === filter).test);
  return (
    <section className="container section">
      <h1>Catálogo</h1>
      <div className="row filters" role="group" aria-label="Filtrar por tipo">
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip ${filter === f.id ? 'on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid" aria-live="polite">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  );
}
