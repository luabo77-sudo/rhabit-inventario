import { rpc } from './datos.js';

const LV = 'https://api.loyverse.com/v1.0';
const token = () => [process.env.loyverse_token, process.env.LOYVERSE_TOKEN]
  .map((t) => (t || '').trim()).find((t) => t && !t.startsWith('PEGA'));

async function lv(path, qs) {
  const r = await fetch(`${LV}/${path}${qs ? '?' + new URLSearchParams(qs) : ''}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (!r.ok) throw new Error(`Loyverse respondió ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r.json();
}

// Corte del día (fecha YYYY-MM-DD, hora de Salamanca = UTC-6).
export async function corte(fecha) {
  if (!token()) throw new Error('Falta conectar Loyverse');
  const ini = new Date(`${fecha}T00:00:00-06:00`).getTime(), fin = ini + 86400000;
  const recibos = [];
  let cursor = null;
  for (let i = 0; i < 40; i++) {
    const qs = { created_at_min: new Date(ini - 3600000).toISOString(), created_at_max: new Date(fin + 3600000).toISOString(), limit: '250' };
    if (cursor) qs.cursor = cursor;
    const j = await lv('receipts', qs);
    recibos.push(...(j.receipts || []));
    cursor = j.cursor;
    if (!cursor) break;
  }
  // Turnos de caja (fondo inicial, entradas/salidas de efectivo, efectivo esperado)
  let turnos = [], turnosError = null;
  try {
    const j = await lv('shifts', { created_at_min: new Date(ini - 12 * 3600000).toISOString(), created_at_max: new Date(fin).toISOString(), limit: '250' });
    turnos = (j.shifts || []).filter((t) => { const o = new Date(t.opened_at || t.created_at).getTime(); return o < fin && (!t.closed_at || new Date(t.closed_at).getTime() >= ini); });
  } catch (e) { turnosError = e.message; }
  let empleados = {};
  try { empleados = Object.fromEntries(((await lv('employees', { limit: '250' })).employees || []).map((e) => [e.id, e.name])); } catch {}

  const c = { fecha, ventas: 0, brutas: 0, descuentos: 0, propinas: 0, reembolsos: 0, tickets: 0, tickets_reembolso: 0, cancelados: 0,
    pagos: {}, empleados: {}, horas: {}, articulos: {}, primero: null, ultimo: null };
  for (const rc of recibos) {
    const t = new Date(rc.receipt_date || rc.created_at).getTime();
    if (t < ini || t >= fin) continue;
    if (rc.cancelled_at) { c.cancelados++; continue; }
    const s = rc.receipt_type === 'REFUND' ? -1 : 1;
    const total = Number(rc.total_money || 0);
    if (s < 0) { c.reembolsos += total; c.tickets_reembolso++; } else c.tickets++;
    c.ventas += s * total;
    c.descuentos += s * Number(rc.total_discount || 0);
    c.propinas += s * Number(rc.tip || 0);
    for (const p of rc.payments || []) { const k = p.name || p.type || 'Otro'; c.pagos[k] = (c.pagos[k] || 0) + s * Number(p.money_amount || 0); }
    const emp = empleados[rc.employee_id] || 'Sin nombre';
    c.empleados[emp] = (c.empleados[emp] || 0) + s * total;
    const h = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', hourCycle: 'h23' }).format(new Date(t));
    c.horas[h] = (c.horas[h] || 0) + s * total;
    for (const li of rc.line_items || []) {
      const n = [li.item_name, li.variant_name].filter(Boolean).join(' · ');
      const a = c.articulos[n] || (c.articulos[n] = { cantidad: 0, total: 0 });
      a.cantidad += s * Number(li.quantity || 0); a.total += s * Number(li.total_money || 0);
      c.brutas += s * Number(li.gross_total_money ?? li.total_money ?? 0);
    }
    const iso = new Date(t).toISOString();
    if (!c.primero || iso < c.primero) c.primero = iso;
    if (!c.ultimo || iso > c.ultimo) c.ultimo = iso;
  }
  c.turnos = turnos.map((t) => ({
    abierto: t.opened_at || null, cerrado: t.closed_at || null,
    fondo: Number(t.starting_cash || 0), efectivo_ventas: Number(t.cash_payments || 0), efectivo_reembolsos: Number(t.cash_refunds || 0),
    entradas: Number(t.paid_in || 0), salidas: Number(t.paid_out || 0),
    esperado: t.expected_cash == null ? null : Number(t.expected_cash), real: t.actual_cash == null ? null : Number(t.actual_cash),
    movimientos: (t.cash_movements || []).map((m) => ({ tipo: m.type, monto: Number(m.money_amount || 0), nota: m.comment || '', hora: m.created_at || null })),
  }));
  c.turnos_error = turnosError;
  c.ticket_promedio = c.tickets ? c.ventas / c.tickets : 0;
  c.articulos = Object.entries(c.articulos).map(([nombre, a]) => ({ nombre, ...a })).sort((a, b) => b.total - a.total);
  c.actualizado = new Date().toISOString();
  try { await rpc('app_corte_guardar', { p_fecha: fecha, p_datos: c }); c.guardado = true; }
  catch (e) { c.guardado = false; c.guardado_error = String(e.message || e).slice(0, 120); }
  return c;
}
