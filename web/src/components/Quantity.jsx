export default function Quantity({ value, onChange, label }) {
  return (
    <div className="qty" role="group" aria-label={`Cantidad de ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Reducir cantidad">−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 20} aria-label="Aumentar cantidad">+</button>
    </div>
  );
}
