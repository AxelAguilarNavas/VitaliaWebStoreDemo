import { useState } from 'react';
// Ilustraciones SVG generadas (placeholders) para cada producto.
const THEMES = {
  kit: ['#dbeafe', '#bfdbfe'],
  libro: ['#e0f2fe', '#bae6fd'],
  asesoria: ['#ede9fe', '#ddd6fe'],
  cuaderno: ['#dcfce7', '#bbf7d0'],
  estuche: ['#fef3c7', '#fde68a'],
};

const GLYPHS = {
  kit: (
    <g>
      <rect x="70" y="80" width="140" height="90" rx="14" fill="#fff" stroke="#007aff" strokeWidth="5" />
      <rect x="70" y="80" width="140" height="28" rx="12" fill="#007aff" />
      <path d="M140 80v90" stroke="#007aff" strokeWidth="5" />
      <path d="M140 80c-18-30-48-18-34-2m34 2c18-30 48-18 34-2" fill="none" stroke="#007aff" strokeWidth="5" strokeLinecap="round" />
    </g>
  ),
  libro: (
    <g>
      <path d="M60 70h70c8 0 10 4 10 10v95c0-6-4-9-10-9H60z" fill="#fff" stroke="#007aff" strokeWidth="5" strokeLinejoin="round" />
      <path d="M220 70h-70c-8 0-10 4-10 10v95c0-6 4-9 10-9h70z" fill="#fff" stroke="#007aff" strokeWidth="5" strokeLinejoin="round" />
      <path d="M78 95h42M78 115h42M160 95h42M160 115h42" stroke="#93c5fd" strokeWidth="5" strokeLinecap="round" />
    </g>
  ),
  asesoria: (
    <g>
      <rect x="60" y="70" width="110" height="70" rx="16" fill="#fff" stroke="#7c3aed" strokeWidth="5" />
      <path d="M85 140l-5 22 28-22" fill="#fff" stroke="#7c3aed" strokeWidth="5" strokeLinejoin="round" />
      <rect x="140" y="105" width="90" height="60" rx="16" fill="#007aff" />
      <circle cx="165" cy="135" r="5" fill="#fff" /><circle cx="185" cy="135" r="5" fill="#fff" /><circle cx="205" cy="135" r="5" fill="#fff" />
    </g>
  ),
  cuaderno: (
    <g>
      <rect x="85" y="55" width="110" height="130" rx="14" fill="#fff" stroke="#16a34a" strokeWidth="5" />
      <path d="M85 80h110" stroke="#16a34a" strokeWidth="5" />
      <path d="M105 105h70M105 125h70M105 145h45" stroke="#86efac" strokeWidth="5" strokeLinecap="round" />
      <path d="M72 75v14M72 105v14M72 135v14M72 160v10" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" />
    </g>
  ),
  estuche: (
    <g>
      <rect x="55" y="90" width="170" height="80" rx="40" fill="#fff" stroke="#d97706" strokeWidth="5" />
      <path d="M95 90v80M185 90v80" stroke="#fcd34d" strokeWidth="5" />
      <path d="M115 130h50" stroke="#d97706" strokeWidth="6" strokeLinecap="round" />
      <path d="M125 90c0-18 30-18 30 0" fill="none" stroke="#d97706" strokeWidth="5" />
    </g>
  ),
};

export default function ProductArt({ kind, label, className = '' }) {
  const [a, b] = THEMES[kind] ?? THEMES.kit;
  const id = `g-${kind}`;
  return (
    <svg className={`art ${className}`} viewBox="0 0 280 210" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="280" height="210" fill={`url(#${id})`} />
      <circle cx="235" cy="35" r="46" fill="#fff" opacity=".35" />
      <circle cx="30" cy="190" r="60" fill="#fff" opacity=".25" />
      {GLYPHS[kind]}
    </svg>
  );
}

/** Foto del producto (si existe) con carga diferida; si falta o falla, cae a la ilustración SVG. */
export function ProductImage({ product, decorative = false, eager = false }) {
  const [failed, setFailed] = useState(false);
  if (!product.image || failed) {
    return <ProductArt kind={product.art} label={decorative ? '' : product.imageAlt || product.name} />;
  }
  return (
    <img
      className="art photo"
      src={product.image}
      alt={decorative ? '' : product.imageAlt || product.name}
      width="800"
      height="533"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
