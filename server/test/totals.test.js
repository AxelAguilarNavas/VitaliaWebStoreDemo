import { describe, it, expect } from 'vitest';
import { computeTotals } from '../../shared/totals.js';

const kit = { priceCents: 3990, requiresShipping: true };
const asesoria = { priceCents: 5000, requiresShipping: false };
const cuaderno = { priceCents: 990, requiresShipping: true };

describe('totales, IVA y envío', () => {
  it('Kit ×2 = 79,80 €, envío gratis, IVA 13,85 €', () => {
    const t = computeTotals([{ ...kit, quantity: 2 }]);
    expect(t).toMatchObject({ subtotalCents: 7980, shippingCents: 0, totalCents: 7980, taxCents: 1385 });
  });

  it('bajo 50 € con producto físico suma 4,90 € de envío (IVA incluido en el total)', () => {
    const t = computeTotals([{ ...cuaderno, quantity: 1 }]);
    expect(t.shippingCents).toBe(490);
    expect(t.totalCents).toBe(1480);
    expect(t.taxCents).toBe(Math.round((1480 * 21) / 121));
    expect(t.missingForFreeShippingCents).toBe(4010);
  });

  it('exactamente 50 € ya es envío gratis', () => {
    expect(computeTotals([{ ...kit, quantity: 1 }, { ...cuaderno, quantity: 1 }, { ...cuaderno, quantity: 1 }]).shippingCents).toBe(0);
    expect(computeTotals([{ ...asesoria, quantity: 1 }, { ...cuaderno, quantity: 0 }]).shippingCents).toBe(0);
  });

  it('solo digital nunca paga envío', () => {
    const t = computeTotals([{ priceCents: 1000, requiresShipping: false, quantity: 1 }]);
    expect(t.shippingCents).toBe(0);
    expect(t.hasPhysical).toBe(false);
    expect(t.hasDigital).toBe(true);
  });
});
