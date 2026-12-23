import { z } from 'zod';
import { getProductById } from '../../shared/catalog.js';

const phone = z
  .string({ required_error: 'Indica un teléfono' })
  .trim()
  .min(6, 'Teléfono demasiado corto')
  .max(25, 'Teléfono demasiado largo')
  .regex(/^[0-9+()\s.-]+$/, 'Solo números, espacios y + ( ) - .');

const email = z
  .string({ required_error: 'Indica un correo' })
  .trim()
  .toLowerCase()
  .email('Correo no válido')
  .max(120);

export const checkoutSchema = z
  .object({
    customer: z.object({
      name: z.string({ required_error: 'Indica tu nombre' }).trim().min(2, 'Indica tu nombre').max(80),
      email,
      phone,
    }),
    address: z
      .object({
        street: z.string().trim().min(3, 'Indica la calle').max(120),
        city: z.string().trim().min(2, 'Indica la ciudad').max(80),
        postcode: z.string().trim().min(3, 'Código postal no válido').max(10),
        country: z.string().trim().length(2, 'Usa el código de país (p. ej. ES)').toUpperCase().default('ES'),
      })
      .optional(),
    items: z
      .array(
        z.object({
          id: z.number().int(),
          quantity: z.number().int().min(1, 'Cantidad mínima 1').max(20, 'Cantidad máxima 20'),
        }),
      )
      .min(1, 'El carrito está vacío')
      .max(20),
  })
  .superRefine((data, ctx) => {
    let needsAddress = false;
    data.items.forEach((item, i) => {
      const p = getProductById(item.id);
      if (!p) ctx.addIssue({ code: 'custom', path: ['items', i, 'id'], message: 'Producto no disponible' });
      else if (p.requiresShipping) needsAddress = true;
    });
    if (needsAddress && !data.address) {
      ctx.addIssue({ code: 'custom', path: ['address'], message: 'La dirección es obligatoria para envíos' });
    }
  });

export const lookupSchema = z.object({
  email,
  orderNumber: z.string().trim().regex(/^\d{5,10}$/, 'Número de pedido no válido'),
});

export const adminStatusSchema = z.object({ status: z.enum(['processing', 'completed']) });
