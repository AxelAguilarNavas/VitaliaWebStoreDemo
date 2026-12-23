import { describe, it, expect } from 'vitest';
import { orderToPayload } from '../src/mapping.js';
import { computeTotals } from '../../shared/totals.js';

function makeOrder(items, withAddress) {
  return {
    id: 100234,
    status: 'processing',
    createdAt: '2026-12-23T10:15:00.123Z',
    paidAt: '2026-12-23T10:15:30.000Z',
    customer: { name: 'Ana Pérez', email: 'ana@correo.test', phone: '+34 600 000 000' },
    address: withAddress ? { street: 'Calle Mayor 1', city: 'Madrid', postcode: '28001', country: 'ES' } : null,
    items,
    totals: computeTotals(items.map((i) => ({ ...i, priceCents: i.unitCents }))),
  };
}
const kit = { productId: 41001, name: 'Kit de bienestar inicial', sku: 'kit-bienestar-inicial', quantity: 2, unitCents: 3990, requiresShipping: true };
const ases = { productId: 41003, name: 'Sesión de asesoría personalizada (online)', sku: 'asesoria-online', quantity: 1, unitCents: 5000, requiresShipping: false };

describe('carrito → payload de Nexora Hub', () => {
  it('pedido físico: incluye shipping y no student_email', () => {
    const p = orderToPayload(makeOrder([kit], true), 'vitalia-web');
    expect(p).toMatchObject({
      store_slug: 'vitalia-web',
      source_order_id: 100234,
      source_order_number: '100234',
      wc_status: 'processing',
      currency: 'EUR',
      total: 79.8,
      total_tax: 13.85,
      discount_total: 0,
      shipping_total: 0,
      transaction_id: 'SIM-100234',
      student_email: null,
    });
    expect(p.shipping).toEqual({
      name: 'Ana Pérez', address: 'Calle Mayor 1', city: 'Madrid', postcode: '28001', country: 'ES', phone: '+34 600 000 000',
    });
    expect(p.items[0]).toEqual({
      source_product_id: 41001, name: 'Kit de bienestar inicial', sku: 'kit-bienestar-inicial',
      quantity: 2, unit_price: 39.9, subtotal: 79.8, total: 79.8,
    });
    expect(p.dates.date_created).toBe('2026-12-23T10:15:00Z');
  });

  it('pedido solo digital: sin shipping ni dirección y con student_email', () => {
    const p = orderToPayload(makeOrder([ases], false), 'vitalia-web');
    expect(p.student_email).toBe('ana@correo.test');
    expect(p).not.toHaveProperty('shipping');
    expect(p.customer).toEqual({ name: 'Ana Pérez', email: 'ana@correo.test', phone: '+34 600 000 000' });
    expect(p.shipping_total).toBe(0);
  });

  it('no añade campos fuera del esquema estricto', () => {
    const allowed = new Set([
      'store_slug','source_order_id','source_order_number','wc_status','currency','total','total_tax','discount_total',
      'shipping_total','payment_method','transaction_id','customer','customer_note','dates','shipping','student_email','items','raw_payload',
    ]);
    for (const k of Object.keys(orderToPayload(makeOrder([kit], true), 's'))) expect(allowed.has(k)).toBe(true);
  });
});
