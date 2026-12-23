// Cálculo de totales en céntimos enteros (sin errores de coma flotante).
export const FREE_SHIPPING_FROM_CENTS = 5000; // envío gratis desde 50 €
export const SHIPPING_CENTS = 490; // 4,90 € si hay productos físicos
export const VAT_PERCENT = 21; // IVA incluido en el precio

/**
 * @param {{priceCents:number, quantity:number, requiresShipping:boolean}[]} lines
 */
export function computeTotals(lines) {
  const subtotalCents = lines.reduce((s, l) => s + l.priceCents * l.quantity, 0);
  const hasPhysical = lines.some((l) => l.requiresShipping);
  const hasDigital = lines.some((l) => !l.requiresShipping);
  const shippingCents =
    hasPhysical && subtotalCents < FREE_SHIPPING_FROM_CENTS && subtotalCents > 0 ? SHIPPING_CENTS : 0;
  const totalCents = subtotalCents + shippingCents;
  // IVA incluido: parte de impuesto dentro del total (envío incluido).
  const taxCents = Math.round((totalCents * VAT_PERCENT) / (100 + VAT_PERCENT));
  return {
    subtotalCents,
    shippingCents,
    totalCents,
    taxCents,
    netCents: totalCents - taxCents,
    hasPhysical,
    hasDigital,
    missingForFreeShippingCents:
      hasPhysical && subtotalCents < FREE_SHIPPING_FROM_CENTS ? FREE_SHIPPING_FROM_CENTS - subtotalCents : 0,
  };
}
