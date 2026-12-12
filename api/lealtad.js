import { rpc } from '../lib/datos.js';

// Guarda en la base (tabla analisis, clave "lealtad") un resumen del programa de puntos de Loyverse.
// No devuelve datos: solo { ok }.
const LV = 'https://api.loyverse.com/v1.0';
const token = () => [process.env.loyverse_token, process.env.LOYVERSE_TOKEN]
  .map((t) => (t || '').trim()).find((t) => t && !t.startsWith('PEGA'));

async function lv(path, qs) {
  const r = await fetch(`${LV}/${path}?${new URLSearchParams(qs)}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (!r.ok) throw new Error(`Loyverse respondió ${r.status}`);
  return r.json();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const clientes = [];
    let cursor = null;
    for (let i = 0; i < 40; i++) {
      const qs = { limit: '250' };
      if (cursor) qs.cursor = cursor;
      const j = await lv('customers', qs);
      for (const c of j.customers || []) {
        clientes.push({
          nombre: c.name || '', codigo: !!c.customer_code, puntos: Number(c.total_points || 0),
          visitas: Number(c.total_visits || 0), gastado: Number(c.total_spent || 0),
          primera: c.first_visit || null, ultima: c.last_visit || null, alta: c.created_at || null,
        });
      }
      cursor = j.cursor;
      if (!cursor) break;
    }
    // Tickets desde el 1 de noviembre: cuántos llevan cliente y cuántos puntos se dieron o canjearon
    const tickets = [];
    cursor = null;
    for (let i = 0; i < 60; i++) {
      const qs = { created_at_min: new Date('2026-11-01T00:00:00-06:00').toISOString(), limit: '250' };
      if (cursor) qs.cursor = cursor;
      const j = await lv('receipts', qs);
      for (const rc of j.receipts || []) {
        if (rc.cancelled_at) continue;
        tickets.push({
          t: rc.receipt_date || rc.created_at, r: rc.receipt_type === 'REFUND' ? 1 : 0, m: Number(rc.total_money || 0),
          c: rc.customer_id ? 1 : 0, pe: Number(rc.points_earned || 0), pd: Number(rc.points_deducted || 0),
        });
      }
      cursor = j.cursor;
      if (!cursor) break;
    }
    await rpc('app_analisis_guardar', { p_clave: 'lealtad', p_datos: { actualizado: new Date().toISOString(), clientes, tickets } });
    res.status(200).json({ ok: true, clientes: clientes.length, tickets: tickets.length });
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
