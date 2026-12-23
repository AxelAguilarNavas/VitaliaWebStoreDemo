import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getProductById } from '@shared/catalog.js';
import { computeTotals } from '@shared/totals.js';

const KEY = 'vitalia_cart_v1';
const CartCtx = createContext(null);

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return raw
      .filter((i) => getProductById(i.id) && Number.isInteger(i.quantity) && i.quantity > 0)
      .map((i) => ({ id: i.id, quantity: Math.min(i.quantity, 20) }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo(() => {
    const lines = items.map((i) => ({ ...i, product: getProductById(i.id), ...getProductById(i.id) }));
    const totals = computeTotals(lines.map((l) => ({ priceCents: l.priceCents, quantity: l.quantity, requiresShipping: l.requiresShipping })));
    return {
      items,
      lines,
      totals,
      count: items.reduce((s, i) => s + i.quantity, 0),
      add: (id, quantity = 1) =>
        setItems((cur) => {
          const found = cur.find((i) => i.id === id);
          if (found) return cur.map((i) => (i.id === id ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i));
          return [...cur, { id, quantity: Math.min(20, quantity) }];
        }),
      setQuantity: (id, quantity) =>
        setItems((cur) => cur.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(20, quantity)) } : i))),
      remove: (id) => setItems((cur) => cur.filter((i) => i.id !== id)),
      clear: () => setItems([]),
    };
  }, [items]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);
