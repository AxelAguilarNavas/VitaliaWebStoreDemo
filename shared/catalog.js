// Catálogo de Vitalia (fuente única para servidor y web).
// `id` = source_product_id en Nexora Hub (MED-41001 → 41001).
// «Pack regalo edición limitada» NO se publica: está en borrador.
export const PRODUCTS = [
  {
    id: 41001,
    slug: 'kit-bienestar-inicial',
    sku: 'kit-bienestar-inicial',
    name: 'Kit de bienestar inicial',
    priceCents: 3990,
    requiresShipping: true,
    art: 'kit',
    image: '/products/kit-bienestar-inicial.jpg',
    imageAlt: 'Infusión de flores en una jarra de cristal rodeada de bolitas de té',
    summary: 'Todo lo esencial para empezar tu rutina de bienestar.',
    description:
      'Una selección pensada para dar tus primeros pasos: infusiones naturales, una guía de rutina diaria y accesorios para tu momento de calma. Ideal como regalo o para empezar hoy mismo.',
  },
  {
    id: 41002,
    slug: 'libro-habitos',
    sku: 'libro-habitos',
    name: 'Guía práctica de hábitos saludables (libro)',
    priceCents: 1290,
    requiresShipping: true,
    art: 'libro',
    image: '/products/libro-habitos.jpg',
    imageAlt: 'Libro abierto sobre una mesa de madera',
    summary: 'Un libro claro y amable para construir hábitos que duran.',
    description:
      'Capítulos cortos, ejercicios sencillos y planes semanales para mejorar tu descanso, tu alimentación y tu energía sin complicarte la vida.',
  },
  {
    id: 41003,
    slug: 'asesoria-online',
    sku: 'asesoria-online',
    name: 'Sesión de asesoría personalizada (online)',
    priceCents: 5000,
    requiresShipping: false,
    art: 'asesoria',
    image: '/products/asesoria-online.jpg',
    imageAlt: 'Mujer sonriendo durante una videollamada en su portátil',
    summary: 'Una sesión 1 a 1 por videollamada con plan a tu medida.',
    description:
      'Hablamos de tus objetivos y diseñamos juntos un plan realista. Recibirás el enlace de acceso en tu correo tras la compra; no se envía nada a domicilio.',
  },
  {
    id: 41004,
    slug: 'cuaderno-seguimiento',
    sku: 'cuaderno-seguimiento',
    name: 'Cuaderno de seguimiento',
    priceCents: 990,
    requiresShipping: true,
    art: 'cuaderno',
    image: '/products/cuaderno-seguimiento.jpg',
    imageAlt: 'Persona escribiendo en un cuaderno abierto junto a un café',
    summary: 'Registra tus avances día a día con un diseño sereno.',
    description:
      'Páginas guiadas para anotar hábitos, ánimo y descanso. Papel de buen gramaje y tapa resistente para llevarlo a todas partes.',
  },
  {
    id: 41005,
    slug: 'estuche-viaje',
    sku: 'estuche-viaje',
    name: 'Estuche de viaje',
    priceCents: 1860,
    requiresShipping: true,
    art: 'estuche',
    image: '/products/estuche-viaje.jpg',
    imageAlt: 'Estuche de tela roja con cremallera',
    summary: 'Compacto y ligero para llevar tu bienestar contigo.',
    description:
      'Un estuche con cierre y bolsillos interiores para tus esenciales de viaje. Tejido repelente al agua y fácil de limpiar.',
  },
];

export const getProductById = (id) => PRODUCTS.find((p) => p.id === Number(id));
export const getProductBySlug = (slug) => PRODUCTS.find((p) => p.slug === slug);
