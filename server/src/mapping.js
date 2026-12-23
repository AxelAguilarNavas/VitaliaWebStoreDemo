const euros = (cents) => cents / 100;
const isoNoMs = (iso) => iso.replace(/\.\d{3}Z$/, 'Z');

/**
 * Mapea un pedido local al payload estricto de POST /api/ingest/orders.
 * No añade campos extra. `status` es el wc_status a reportar.
 */
export function orderToPayload(order, storeSlug, status = order.status) {
  const physical = order.items.some((i) => i.requiresShipping);
  const digitalOnly = !physical;
  const { customer, address } = order;

  const payloadCustomer = { name: customer.name, email: customer.email, phone: customer.phone };
  if (physical && address) {
    Object.assign(payloadCustomer, {
      address: address.street,
      city: address.city,
      postcode: address.postcode,
      country: address.country,
    });
  }

  const payload = {
    store_slug: storeSlug,
    source_order_id: order.id,
    source_order_number: String(order.id),
    wc_status: status,
    currency: 'EUR',
    total: euros(order.totals.totalCents),
    total_tax: euros(order.totals.taxCents),
    discount_total: 0,
    shipping_total: euros(order.totals.shippingCents),
    payment_method: 'Tarjeta (simulada)',
    transaction_id: `SIM-${order.id}`,
    customer: payloadCustomer,
    customer_note: '',
    dates: { date_created: isoNoMs(order.createdAt), date_paid: isoNoMs(order.paidAt) },
    student_email: digitalOnly ? customer.email : null,
    items: order.items.map((i) => ({
      source_product_id: i.productId,
      name: i.name,
      sku: i.sku,
      quantity: i.quantity,
      unit_price: euros(i.unitCents),
      subtotal: euros(i.unitCents * i.quantity),
      total: euros(i.unitCents * i.quantity),
    })),
    raw_payload: {
      origen: 'vitalia-web-demo',
      pedido: {
        id: order.id,
        estado: order.status,
        creado: order.createdAt,
        lineas: order.items.map((i) => ({ producto: i.productId, cantidad: i.quantity })),
      },
    },
  };

  if (physical && address) {
    payload.shipping = {
      name: customer.name,
      address: address.street,
      city: address.city,
      postcode: address.postcode,
      country: address.country,
      phone: customer.phone,
    };
  }
  return payload;
}

export function statusPayload(order, storeSlug) {
  return { store_slug: storeSlug, source_order_id: order.id, wc_status: order.status };
}
