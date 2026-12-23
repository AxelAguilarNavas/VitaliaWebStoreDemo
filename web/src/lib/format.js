const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
export const money = (cents) => eur.format(cents / 100);

const dateFmt = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : '—');

export const STATUS_LABELS = {
  pending: 'Pendiente',
  processing: 'En proceso',
  'on-hold': 'En espera',
  completed: 'Completado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
};
