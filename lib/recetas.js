// Recetas de Rhabit (solo los insumos que se cuentan en inventario).
// Cantidades en ml o g, tamaño chico. LECHE = leche de la bebida (entera por defecto;
// el modificador de Loyverse la cambia a deslactosada/light o vegetal).
// Fuente: libro "Inventario Rhabit", pestañas Recetas y Ventas Loyverse (dic 2026).

const C = 17; // una extracción de espresso, g de café

export const RECETAS = {
  // Calientes
  'Caliente · Espresso': { CAFE: C },
  'Caliente · Cortado': { CAFE: C, LECHE: 90 },
  'Caliente · Americano': { CAFE: C },
  'Caliente · Capuchino': { CAFE: C, LECHE: 230 },
  'Caliente · Latte': { CAFE: C, LECHE: 250 },
  'Caliente · Flat White': { CAFE: C, LECHE: 180 },
  'Caliente · Caramel macchiato': { CAFE: C, LECHE: 250, JARABE_VAINILLA: 8, JARABE_CARAMELO: 12, SALSA_CARAMELO: 10 },
  'Caliente · Taro espresso': { CAFE: C, BASE_TARO: 30, LECHE: 250 },
  'Caliente · Matcha latte': { BASE_MATCHA: 30, LECHE: 250 },
  'Caliente · Taro latte': { BASE_TARO: 30, LECHE: 250 },
  'Caliente · Chai latte': { BASE_CHAI: 22.5, LECHE: 250 },
  'Caliente · Dirty chai': { CAFE: C, BASE_CHAI: 22.5, LECHE: 250 },
  'Caliente · Moka': { CAFE: C, BASE_MOKA: 30, LECHE: 250, SALSA_CHOCOLATE: 10 },
  'Caliente · Moka Blanco': { CAFE: C, BASE_CHOCOLATE_BLANCO: 37.5, LECHE: 250, SALSA_CHOCOLATE_BLANCO: 10 },
  'Caliente · Bombon Latte': { CAFE: C, LECHE: 250 },
  'Caliente · Tisana Moras': { TISANAS: 12, JARABE_LAVANDA: 12 },
  'Caliente · Tisana Mango': { TISANAS: 12 },
  // Fríos
  'Frío · Cold brew': { CAFE: 27 },
  'Frío · Latte': { CAFE: C, LECHE: 200 },
  'Frío · Caramel macchiato': { CAFE: C, LECHE: 200, JARABE_VAINILLA: 8, JARABE_CARAMELO: 12, SALSA_CARAMELO: 10 },
  'Frío · Espresso tonic': { CAFE: C, AGUA_TONICA: 296 },
  'Frío · Taro espresso': { CAFE: C, BASE_TARO: 30, LECHE: 200 },
  'Frío · Matcha latte': { BASE_MATCHA: 30, LECHE: 200 },
  'Frío · Taro latte': { BASE_TARO: 30, LECHE: 200 },
  'Frío · Chai latte': { BASE_CHAI: 22.5, LECHE: 200 },
  'Frío · Dirty chai': { CAFE: C, BASE_CHAI: 22.5, LECHE: 200 },
  'Frío · Moka': { CAFE: C, BASE_MOKA: 30, LECHE: 200, SALSA_CHOCOLATE: 10 },
  'Frío · Moka Blanco': { CAFE: C, BASE_CHOCOLATE_BLANCO: 37.5, LECHE: 200, SALSA_CHOCOLATE_BLANCO: 10 },
  'Frío · Tisana Moras': { TISANAS: 12, JARABE_LAVANDA: 12, AGUA_MINERAL: 296 },
  'Frío · Tisana Mango Maracuya': { TISANAS: 12, AGUA_MINERAL: 296 },
  'Frío · Aero Expresso': { CAFE: 34 },
  'Frío · Matcha coco': { BASE_MATCHA: 22.5 },
  'Frío · Lucky latte': { CAFE: C, LECHE: 250 },
  'Frío · Monster Espresso': { CAFE: C },
  'Frío · Bombon Latte': { CAFE: C, LECHE: 200 },
  // Frappés
  'Frappé · Latte': { CAFE: C, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Caramel macchiato': { CAFE: C, JARABE_VAINILLA: 8, JARABE_CARAMELO: 12, SALSA_CARAMELO: 10, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Taro espresso': { CAFE: C, BASE_TARO: 30, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Matcha latte': { BASE_MATCHA: 30, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Taro latte': { BASE_TARO: 30, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Chai latte': { BASE_CHAI: 22.5, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Dirty chai': { CAFE: C, BASE_CHAI: 22.5, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Moka': { CAFE: C, BASE_MOKA: 30, SALSA_CHOCOLATE: 10, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Moka Blanco': { CAFE: C, BASE_CHOCOLATE_BLANCO: 37.5, SALSA_CHOCOLATE_BLANCO: 10, BASE_NEUTRA: 15, LECHE: 128 },
  'Frappé · Malteada': { LECHE: 128 },
  'Frappé · Oreo': { LECHE: 128 },
  'Frappé · Lucky latte': { CAFE: C, LECHE: 128 },
  'Frappé · Bombon Latte': { CAFE: C, LECHE: 128 },
  // Sin receta oficial: se aproximan como latte (temporada)
  'Aprox · Latte caliente': { CAFE: C, LECHE: 250 },
  'Aprox · Latte frío': { CAFE: C, LECHE: 200 },
  'Aprox · Chocolate': { LECHE: 250 },
};

// Artículo de Loyverse (nombre + variante, como sale en el reporte) → receta.
export const ARTICULOS = {
  'Latte Hot': 'Caliente · Latte',
  'Capuchino': 'Caliente · Capuchino',
  'Americano': 'Caliente · Americano',
  'Caramel macchiato Hot': 'Caliente · Caramel macchiato',
  'Sucio chai Hot': 'Caliente · Dirty chai',
  'Moka Hot': 'Caliente · Moka',
  'Moka blanco Hot': 'Caliente · Moka Blanco',
  'Flat white': 'Caliente · Flat White',
  'Chai latte Hot': 'Caliente · Chai latte',
  'Bombon latte Hot': 'Caliente · Bombon Latte',
  'Chocolate fogata': 'Aprox · Chocolate',
  'Matcha latte Hot': 'Caliente · Matcha latte',
  'Taro latte Hot': 'Caliente · Taro latte',
  'Tisana Mango Maracuya': 'Caliente · Tisana Mango',
  'Taro espresso Hot': 'Caliente · Taro espresso',
  'Tisana Moras Hot': 'Caliente · Tisana Moras',
  'Tiramisú latte': 'Aprox · Latte caliente',
  'Buñuelo latte': 'Aprox · Latte caliente',
  'Cortado': 'Caliente · Cortado',
  'Espresso': 'Caliente · Espresso',
  'Latte Frio': 'Frío · Latte',
  'Caramel macchiato Frio': 'Frío · Caramel macchiato',
  'Tisana moras Frio': 'Frío · Tisana Moras',
  'Aero Expresso': 'Frío · Aero Expresso',
  'Moka Frio': 'Frío · Moka',
  'Matcha latte Frio': 'Frío · Matcha latte',
  'Moka blanco Frio': 'Frío · Moka Blanco',
  'Espresso tonic': 'Frío · Espresso tonic',
  'Dirty chai Frio': 'Frío · Dirty chai',
  'Taro espresso Frio': 'Frío · Taro espresso',
  'Matcha coco': 'Frío · Matcha coco',
  'Chai latte Frio': 'Frío · Chai latte',
  'Affogato': 'Caliente · Espresso',
  'Iced Tiramisú latte': 'Aprox · Latte frío',
  'Lucky Latte Frio': 'Frío · Lucky latte',
  'Taro latte Frio': 'Frío · Taro latte',
  'Iced Bombon Latte': 'Frío · Bombon Latte',
  'Monster Espresso': 'Frío · Monster Espresso',
  'Cold brew': 'Frío · Cold brew',
  'Oreo': 'Frappé · Oreo',
  'Caramel Macchiato Frappe': 'Frappé · Caramel macchiato',
  'Moka Frappe': 'Frappé · Moka',
  'Latte Frappe': 'Frappé · Latte',
  'Malteada de fresa': 'Frappé · Malteada',
  'Matcha latte Frappe': 'Frappé · Matcha latte',
  'Malteada de chocolate': 'Frappé · Malteada',
  'Moka blanco Frappe': 'Frappé · Moka Blanco',
  'Bombon Latte Frappe': 'Frappé · Bombon Latte',
  'Chai Latte Frappe': 'Frappé · Chai latte',
  'Taro espresso Frappe': 'Frappé · Taro espresso',
  'Dirty chai Frappe': 'Frappé · Dirty chai',
  'Taro latte Frappe': 'Frappé · Taro latte',
  'Lucky latte Frappe': 'Frappé · Lucky latte',
};

// Categorías de Loyverse que no llevan insumos contados (pan, servicios).
export const SIN_INSUMOS = /galleta|cookie|bites|pay|rol(es)? de canela|pan de muerto|moto ?envio|brownie|alfajor|croissant|baguette|charola/;

export const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const INDEX = new Map(Object.entries(ARTICULOS).map(([k, v]) => [norm(k), v]));

export function recetaDe(itemName, variantName) {
  const a = norm(itemName), v = norm(variantName);
  const tries = [v ? `${a} ${v}` : null, a, v ? `${v} ${a}` : null].filter(Boolean);
  for (const t of tries) if (INDEX.has(t)) return INDEX.get(t);
  // Variantes que Loyverse escribe distinto (Frío / Frio / Iced / Caliente / Hot)
  const alt = `${a} ${v}`.replace(/\bfrio\b|\biced\b/g, 'frio').replace(/\bcaliente\b/g, 'hot').trim();
  if (INDEX.has(alt)) return INDEX.get(alt);
  return null;
}

// Consumo (en ml o g) de una línea de recibo.
export function consumoLinea(li) {
  const receta = recetaDe(li.item_name, li.variant_name);
  if (!receta) return { receta: null, consumo: {} };
  const base = RECETAS[receta] || {};
  const mods = (li.line_modifiers || []).map((m) => norm(`${m.name || ''} ${m.option || ''}`));
  const texto = mods.join(' | ') + ' | ' + norm(li.variant_name);
  let factor = 1;
  if (/grande|16 ?oz/.test(texto)) factor = 4 / 3;
  let leche = 'LECHE_ENTERA';
  if (/vegetal|avena|almendra|coco/.test(texto)) leche = 'LECHE_VEGETAL';
  else if (/deslact|light/.test(texto)) leche = 'LECHE_DESLAC_LIGHT';
  const sugarFree = /sugar ?free|sin azucar/.test(texto);
  const out = {};
  const add = (id, q) => { out[id] = (out[id] || 0) + q; };
  for (const [id, q] of Object.entries(base)) {
    let dest = id === 'LECHE' ? leche : id;
    if (dest === 'BASE_CHAI' && sugarFree) dest = 'BASE_CHAI_SUGAR_FREE';
    add(dest, q * factor);
  }
  for (const m of mods) if (/shot|extra de espresso|carga extra/.test(m)) add('CAFE', C);
  return { receta, consumo: out };
}
