import fs from 'node:fs';
import path from 'node:path';

export const FIRST_ORDER_ID = 100001;

/** Almacén en memoria con persistencia opcional en JSON (file = null desactiva). */
export function createOrderStore({ file = null } = {}) {
  /** @type {Map<number, any>} */
  const orders = new Map();
  let nextId = FIRST_ORDER_ID;

  if (file && fs.existsSync(file)) {
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const o of data.orders ?? []) orders.set(o.id, o);
      nextId = Math.max(FIRST_ORDER_ID, ...[...orders.keys()].map((k) => k + 1));
    } catch {
      console.warn('[store] No se pudo leer orders.json; se empieza vacío.');
    }
  }

  function persist() {
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ orders: [...orders.values()] }, null, 2));
      fs.renameSync(tmp, file);
    } catch (err) {
      console.warn('[store] No se pudo guardar orders.json:', err.message);
    }
  }

  return {
    create(data) {
      const id = nextId++;
      const order = { id, ...data };
      orders.set(id, order);
      persist();
      return order;
    },
    get: (id) => orders.get(Number(id)),
    list: () => [...orders.values()].sort((a, b) => b.id - a.id),
    save: persist,
  };
}
