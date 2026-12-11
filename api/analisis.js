import { rpc } from '../lib/datos.js';

// Guarda en la base (tabla analisis) el detalle de tickets de un rango, para análisis de horarios.
// No devuelve datos: solo { ok, tickets }.
const LV = 'https://api.loyverse.com/v1.0';
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const token = () => [process.env.loyverse_token, process.env.LOYVERSE_TOKEN]
  .map((t) => (t || '').trim()).find((t) => t && !t.startsWith('PEGA'));

async function lv(path, qs) {
  const r = await fetch(`${LV}/${path}?${new URLSearchParams(qs)}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (!r.ok) throw new Error(`Loyverse respondió ${r.status}`);
  return r.json();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { desde, hasta } = req.query || {};
  if (!YMD.test(desde || '') || !YMD.test(hasta || '')) return res.status(400).json({ error: 'Rango inválido' });
  try {
    const ini = new Date(`${desde}T00:00:00-06:00`), fin = new Date(new Date(`${hasta}T00:00:00-06:00`).getTime() + 86400000);
    let empleados = {};
    try { empleados = Object.fromEntries(((await lv('employees', { limit: '250' })).employees || []).map((e) => [e.id, e.name])); } catch {}
    const tickets = [];
    let cursor = null;
    for (let i = 0; i < 60; i++) {
      const qs = { created_at_min: ini.toISOString(), created_at_max: fin.toISOString(), limit: '250' };
      if (cursor) qs.cursor = cursor;
      const j = await lv('receipts', qs);
      for (const rc of j.receipts || []) {
        if (rc.cancelled_at) continue;
        tickets.push({
          t: rc.receipt_date || rc.created_at,
          r: rc.receipt_type === 'REFUND' ? 1 : 0,
          m: Number(rc.total_money || 0),
          e: empleados[rc.employee_id] || '',
          d: rc.dining_option || '',
          i: (rc.line_items || []).map((li) => [[li.item_name, li.variant_name].filter(Boolean).join(' · '), Number(li.quantity || 0)]),
        });
      }
      cursor = j.cursor;
      if (!cursor) break;
    }
    let turnos = [];
    try {
      const j = await lv('shifts', { created_at_min: ini.toISOString(), created_at_max: fin.toISOString(), limit: '250' });
      turnos = (j.shifts || []).map((t) => ({ a: t.opened_at || null, c: t.closed_at || null, e: empleados[t.opened_by_employee] || empleados[t.employee_id] || '' }));
    } catch {}
    await rpc('app_analisis_guardar', { p_clave: `ventas_${desde}_${hasta}`, p_datos: { desde, hasta, tickets, turnos, empleados: Object.values(empleados) } });
    res.status(200).json({ ok: true, tickets: tickets.length, turnos: turnos.length });
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
