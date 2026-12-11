import { norm } from './recetas.js';

const SHOT = 17; // g de café por shot extra

// Busca la receta de un artículo de Loyverse (nombre + variante).
export function recetaDe(index, itemName, variantName) {
  const a = norm(itemName), v = norm(variantName);
  const tries = [v ? `${a} ${v}` : null, a, v ? `${v} ${a}` : null].filter(Boolean);
  for (const t of tries) if (index.has(t)) return index.get(t);
  const alt = `${a} ${v}`.replace(/\biced\b/g, 'frio').replace(/\bcaliente\b/g, 'hot').trim();
  if (index.has(alt)) return index.get(alt);
  return null;
}

export const claveArticulo = (itemName, variantName) =>
  norm([itemName, variantName].filter(Boolean).join(' '));

// Tipo de vaso: el que se guardó en la receta, o según la categoría.
export function vasoDe(nombre, categoria, vaso) {
  if (vaso) return vaso;
  const n = norm(`${categoria} ${nombre}`);
  if (/frappe/.test(n)) return 'frappe';
  if (/frio|iced|cold/.test(n)) return 'frio';
  if (/caliente/.test(n)) return 'caliente';
  return 'ninguno';
}

// Consumo (en ml, g o piezas) de una línea de recibo, con las recetas de la base.
// recetas: { nombre: { ingredientes, vaso } } con vaso ya resuelto.
export function consumoLinea(li, recetas, index) {
  const receta = recetaDe(index, li.item_name, li.variant_name);
  if (!receta) return { receta: null, consumo: {} };
  const meta = recetas[receta] || {};
  const base = meta.ingredientes || {};
  const mods = (li.line_modifiers || []).map((m) => norm(`${m.name || ''} ${m.option || ''}`));
  const texto = mods.join(' | ') + ' | ' + norm(li.variant_name);
  const factor = /grande|16 ?oz/.test(texto) ? 4 / 3 : 1;
  let leche = 'LECHE_ENTERA';
  if (/vegetal|avena|almendra/.test(texto)) leche = 'LECHE_VEGETAL';
  else if (/deslact|light/.test(texto)) leche = 'LECHE_DESLAC_LIGHT';
  const sugarFree = /sugar ?free|sin azucar/.test(texto);
  const out = {};
  const add = (id, q) => { out[id] = (out[id] || 0) + q; };
  for (const [id, q] of Object.entries(base)) {
    let dest = id === 'LECHE' ? leche : id;
    if (dest === 'BASE_CHAI' && sugarFree) dest = 'BASE_CHAI_SUGAR_FREE';
    add(dest, Number(q) * factor);
  }
  for (const m of mods) if (/shot|extra de espresso|carga extra/.test(m)) add('CAFE', SHOT);
  // Desechables, por pieza
  const v = meta.vaso;
  if (v === 'caliente') { add(factor > 1 ? 'VASO_PAPEL_16' : 'VASO_PAPEL_12', 1); add('TAPA_CALIENTE', 1); add('FAJILLA', 1); }
  else if (v === 'frio') { add('VASO_FRIO_16', 1); add('TAPA_FRIA', 1); }
  else if (v === 'frappe') { add('VASO_FRIO_16', 1); add('TAPA_DOMO', 1); add('POPOTE_FRAPPE', 1); }
  else if (v === 'chico') { add('VASO_PAPEL_4', 1); add('TAPA_4', 1); }
  if (v && v !== 'ninguno') { add('SERVILLETA', 1); add('PORTAVASOS', 0.1); }
  return { receta, consumo: out };
}
