import { money } from '../lib/format.js';

export default function TotalsBox({ totals }) {
  return (
    <dl className="totals">
      <div><dt>Subtotal</dt><dd>{money(totals.subtotalCents)}</dd></div>
      <div>
        <dt>Envío</dt>
        <dd>{totals.hasPhysical ? (totals.shippingCents ? money(totals.shippingCents) : 'Gratis') : 'No aplica (digital)'}</dd>
      </div>
      <div className="total-line"><dt>Total</dt><dd>{money(totals.totalCents)}</dd></div>
      <div className="muted small"><dt>Base imponible</dt><dd>{money(totals.netCents)}</dd></div>
      <div className="muted small"><dt>IVA incluido (21 %)</dt><dd>{money(totals.taxCents)}</dd></div>
    </dl>
  );
}
