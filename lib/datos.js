import { RECETAS, ARTICULOS, norm } from './recetas.js';

// Artículos de Loyverse que nunca descuentan insumos (no se listan como "sin receta").
const SIN_INSUMOS = /moto envio|envio|propina/;
import { consumoLinea, claveArticulo, vasoDe } from './consumo.js';

const TZ = 'America/Mexico_City';
const DIA_MS = 86400000;

export function autorizado(req) {
  const pin = (req.headers['x-pin'] || (req.body && req.body.pin) || '').toString();
  return process.env.APP_PIN && pin === process.env.APP_PIN;
}

export async function rpc(fn, args) {
  const url = `${process.env.SUPABASE_URL}/rest/v1/rpc/${fn}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: process.env.SUPABASE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_secret: process.env.DB_SECRET, ...args }),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`Base de datos: ${txt.slice(0, 200)}`);
  return JSON.parse(txt);
}

export const guardarReceta = (r) =>
  rpc('app_receta', {
    p_nombre: r.nombre, p_categoria: r.categoria || 'Otro', p_ingredientes: r.ingredientes || {},
    p_nota: r.nota || null, p_nombre_anterior: r.nombreAnterior || null,
    p_vaso: ['caliente', 'frio', 'frappe', 'chico', 'ninguno'].includes(r.vaso) ? r.vaso : null,
  });

export const guardarInsumo = (i) => rpc('app_insumo', {
  p_id: i.id || null, p_nombre: i.nombre, p_unidad: i.unidad, p_equivale: i.equivale, p_base: i.base,
  p_costo: Number.isFinite(i.costo) ? i.costo : null, p_activo: i.activo !== false,
});

export const guardarCosto = (id, costo) => rpc('app_costo', { p_insumo: id, p_costo: costo });

export const asignarArticulo = (a) => rpc('app_articulo', { p_articulo: norm(a.articulo), p_receta: a.receta || null });

export const guardarMovimiento = (m) =>
  rpc('app_movimiento', {
    p_insumo: m.insumo, p_tipo: m.tipo, p_cantidad: m.cantidad,
    p_nota: m.nota || null, p_fecha: m.fecha || null,
    p_esperado: Number.isFinite(m.esperado) ? m.esperado : null,
  });

// Recibos de Loyverse desde una fecha (paginado).
async function recibos(desdeISO) {
  const cand = [process.env.loyverse_token, process.env.LOYVERSE_TOKEN].map((t) => (t || '').trim());
  const token = cand.find((t) => t && !t.startsWith('PEGA'));
  if (!token) return { conectado: false, recibos: [] };
  const out = [];
  let cursor = null;
  for (let i = 0; i < 40; i++) {
    const qs = new URLSearchParams({ created_at_min: desdeISO, limit: '250' });
    if (cursor) qs.set('cursor', cursor);
    const r = await fetch(`https://api.loyverse.com/v1.0/receipts?${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) {
      const t = await r.text();
      return { conectado: false, error: `Loyverse respondió ${r.status}: ${t.slice(0, 160)}`, recibos: out };
    }
    const j = await r.json();
    out.push(...(j.receipts || []));
    cursor = j.cursor;
    if (!cursor) break;
  }
  return { conectado: true, recibos: out };
}

const fechaLocal = (d) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export async function estado() {
  const ahora = new Date();
  let db = await rpc('app_datos', {});
  if (!db.recetas || db.recetas.length === 0) {
    const art = Object.fromEntries(Object.entries(ARTICULOS).map(([k, v]) => [norm(k), v]));
    await rpc('app_sembrar', { p_recetas: RECETAS, p_articulos: art });
    db = await rpc('app_datos', {});
  }
  const insumos = db.insumos;
  const recetas = Object.fromEntries(db.recetas.map((r) => [r.nombre, { ingredientes: r.ingredientes || {}, vaso: vasoDe(r.nombre, r.categoria, r.vaso) }]));
  const index = new Map(Object.entries(db.articulos || {}).filter(([, v]) => v).map(([k, v]) => [k, v]));
  const movs = db.movimientos.map((m) => ({ ...m, t: new Date(m.fecha).getTime() }));

  // Último conteo de cada insumo
  const ultimo = {};
  for (const m of movs) if (m.tipo === 'conteo' && (!ultimo[m.insumo_id] || m.t >= ultimo[m.insumo_id].t)) ultimo[m.insumo_id] = m;
  // Sin conteo pero con entradas: se parte de cero justo antes de la primera entrada
  for (const m of movs) if (!ultimo[m.insumo_id] && m.tipo === 'entrada') ultimo[m.insumo_id] = { cantidad: 0, t: m.t - 1, fecha: m.fecha };

  // Pedimos a Loyverse desde el conteo más viejo o 7 días atrás, lo que sea antes
  const hace7 = ahora.getTime() - 7 * DIA_MS;
  const minConteo = Math.min(hace7, ...Object.values(ultimo).map((m) => m.t));
  const lv = await recibos(new Date(minConteo - 2 * 3600000).toISOString());

  // Ventas → eventos de consumo con hora
  const eventos = []; // {t, id, q}
  const sinReceta = {};
  const hoy = fechaLocal(ahora);
  const ventasHoy = { recibos: 0, total: 0, bebidas: 0 };
  for (const rc of lv.recibos) {
    if (rc.cancelled_at) continue;
    const t = new Date(rc.receipt_date || rc.created_at).getTime();
    const signo = rc.receipt_type === 'REFUND' ? -1 : 1;
    const esHoy = fechaLocal(new Date(t)) === hoy;
    if (esHoy) { ventasHoy.recibos += signo; ventasHoy.total += signo * (rc.total_money || 0); }
    for (const li of rc.line_items || []) {
      const qty = (li.quantity || 0) * signo;
      const { receta, consumo } = consumoLinea(li, recetas, index);
      if (!receta) {
        const nombre = [li.item_name, li.variant_name].filter(Boolean).join(' ');
        const clave = claveArticulo(li.item_name, li.variant_name);
        if (!SIN_INSUMOS.test(clave) && !(db.articulos && clave in db.articulos) && t >= hace7) {
          sinReceta[clave] = sinReceta[clave] || { nombre, vendidas: 0 };
          sinReceta[clave].vendidas += qty;
        }
        continue;
      }
      if (esHoy && !receta.startsWith('Panader')) ventasHoy.bebidas += qty;
      for (const [id, q] of Object.entries(consumo)) eventos.push({ t, id, q: q * qty });
    }
  }

  const filas = insumos.map((ins) => {
    const u = ultimo[ins.id];
    const consumidoDesde = u ? eventos.filter((e) => e.id === ins.id && e.t > u.t).reduce((s, e) => s + e.q, 0) / ins.equivale : 0;
    const entradas = u ? movs.filter((m) => m.insumo_id === ins.id && m.tipo !== 'conteo' && m.t > u.t).reduce((s, m) => s + Number(m.cantidad), 0) : 0;
    const consumo7 = eventos.filter((e) => e.id === ins.id && e.t >= hace7).reduce((s, e) => s + e.q, 0) / ins.equivale;
    const diasVentas = lv.conectado ? Math.min(7, Math.max(1, (ahora.getTime() - Math.max(hace7, minConteo)) / DIA_MS)) : 0;
    const gasto = lv.conectado && consumo7 > 0 ? consumo7 / diasVentas : Number(ins.gasto_base);
    const queda = u ? Math.max(0, Number(u.cantidad) + entradas - consumidoDesde) : null;
    const dias = queda == null ? null : gasto > 0 ? queda / gasto : null;
    let estatus = 'ok';
    if (queda == null) estatus = 'sin_conteo';
    else if (queda <= 0.0001 || (dias != null && dias < 2)) estatus = 'pedir_hoy';
    else if (dias != null && dias < 7) estatus = 'pedir_semana';
    const historial = movs.filter((m) => m.insumo_id === ins.id).slice(-6).reverse()
      .map((m) => ({ tipo: m.tipo, cantidad: Number(m.cantidad), fecha: m.fecha, nota: m.nota, esperado: m.esperado == null ? null : Number(m.esperado) }));
    const uc = movs.filter((m) => m.insumo_id === ins.id && m.tipo === 'conteo').slice(-1)[0];
    const ultimaDif = uc && uc.esperado != null ? Number(uc.cantidad) - Number(uc.esperado) : null;
    return {
      id: ins.id, nombre: ins.nombre, unidad: ins.unidad, base: ins.base, equivale: Number(ins.equivale), costo: ins.costo == null ? null : Number(ins.costo),
      queda, consumidoDesde, entradas, gasto, dias, estatus,
      ultimoConteo: u ? { cantidad: Number(u.cantidad), fecha: u.fecha } : null,
      ultimaDif,
      historial,
    };
  });

  return {
    actualizado: ahora.toISOString(),
    loyverse: { conectado: lv.conectado, error: lv.error || null, recibos: lv.recibos.length },
    ventasHoy,
    sinReceta: Object.entries(sinReceta).filter(([, x]) => x.vendidas > 0)
      .map(([clave, x]) => ({ clave, nombre: x.nombre, vendidas: x.vendidas }))
      .sort((a, b) => b.vendidas - a.vendidas).slice(0, 20),
    insumos: filas,
    diferencias: movs.filter((m) => m.tipo === 'conteo' && m.esperado != null && m.t >= ahora.getTime() - 30 * DIA_MS)
      .sort((a, b) => b.t - a.t).slice(0, 15)
      .map((m) => {
        const ins = insumos.find((i) => i.id === m.insumo_id) || {};
        return { insumo: m.insumo_id, nombre: ins.nombre || m.insumo_id, unidad: ins.unidad, fecha: m.fecha,
          contado: Number(m.cantidad), esperado: Number(m.esperado), dif: Number(m.cantidad) - Number(m.esperado) };
      }),
    recetas: db.recetas.map((r) => ({ nombre: r.nombre, categoria: r.categoria, ingredientes: r.ingredientes || {}, nota: r.nota, actualizado: r.actualizado,
      vaso: r.vaso || null, vasoAuto: vasoDe(r.nombre, r.categoria, null),
      articulos: Object.entries(db.articulos || {}).filter(([, v]) => v === r.nombre).map(([k]) => k) })),
  };
}
