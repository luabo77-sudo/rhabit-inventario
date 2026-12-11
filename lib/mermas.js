import { rpc } from './datos.js';

// Fechas del día en hora de México (UTC-6 fijo, sin horario de verano).
const inicioDia = (ymd) => new Date(`${ymd}T00:00:00-06:00`);
const finDia = (ymd) => new Date(`${ymd}T23:59:59.999-06:00`);

export async function mermas(desdeYmd, hastaYmd) {
  const desde = inicioDia(desdeYmd), hasta = finDia(hastaYmd);
  const db = await rpc('app_mermas', { p_desde: desde.toISOString(), p_hasta: hasta.toISOString() });
  const movs = db.movimientos.map((m) => ({ ...m, t: new Date(m.fecha).getTime(), cantidad: Number(m.cantidad) }));
  const porId = Object.fromEntries(db.insumos.map((i) => [i.id, i]));

  const detalle = [];
  for (const m of movs) {
    if (m.tipo !== 'conteo' || m.esperado == null || m.t < desde.getTime() || m.t > hasta.getTime()) continue;
    const ins = porId[m.insumo_id] || {};
    const previos = movs.filter((x) => x.insumo_id === m.insumo_id && x.tipo === 'conteo' && x.t < m.t);
    const prev = previos[previos.length - 1];
    const entradas = prev ? movs.filter((x) => x.insumo_id === m.insumo_id && x.tipo !== 'conteo' && x.t > prev.t && x.t < m.t)
      .reduce((s, x) => s + x.cantidad, 0) : 0;
    const esperado = Number(m.esperado);
    const consumo = prev ? Math.max(0, prev.cantidad + entradas - esperado) : null; // lo que se usó según ventas
    const merma = esperado - m.cantidad; // positivo = faltó
    const costo = ins.costo == null ? null : Number(ins.costo);
    detalle.push({
      insumo: m.insumo_id, nombre: ins.nombre || m.insumo_id, unidad: ins.unidad || '', fecha: m.fecha,
      contado: m.cantidad, esperado, merma, consumo, costo, pesos: costo == null ? null : merma * costo, nota: m.nota || null,
    });
  }

  const resumenMap = {};
  for (const d of detalle) {
    const r = resumenMap[d.insumo] ||= { insumo: d.insumo, nombre: d.nombre, unidad: d.unidad, costo: d.costo, conteos: 0, merma: 0, consumo: 0, pesos: d.costo == null ? null : 0 };
    r.conteos += 1; r.merma += d.merma; r.consumo += d.consumo || 0;
    if (r.pesos != null) r.pesos += d.pesos;
  }
  const resumen = Object.values(resumenMap)
    .map((r) => ({ ...r, pct: r.consumo > 0 ? r.merma / r.consumo : null }))
    .sort((a, b) => (b.pesos ?? -1e9) - (a.pesos ?? -1e9));

  const conPesos = detalle.filter((d) => d.pesos != null);
  return {
    desde: desdeYmd, hasta: hastaYmd,
    totales: {
      conteos: detalle.length,
      neta: conPesos.reduce((s, d) => s + d.pesos, 0),
      faltantes: conPesos.filter((d) => d.pesos > 0).reduce((s, d) => s + d.pesos, 0),
      sobrantes: -conPesos.filter((d) => d.pesos < 0).reduce((s, d) => s + d.pesos, 0),
    },
    resumen,
    detalle: detalle.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
    sinCosto: db.insumos.filter((i) => i.activo && i.costo == null).map((i) => ({ id: i.id, nombre: i.nombre, unidad: i.unidad })),
    costos: db.insumos.filter((i) => i.activo).map((i) => ({ id: i.id, nombre: i.nombre, unidad: i.unidad, costo: i.costo == null ? null : Number(i.costo) })),
  };
}
