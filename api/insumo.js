import { autorizado, guardarInsumo, guardarMovimiento } from '../lib/datos.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  const b = req.body || {};
  const equivale = Number(b.equivale);
  const costo = b.costo === null || b.costo === '' || b.costo === undefined ? null : Number(b.costo);
  const conteo = b.conteo === null || b.conteo === '' || b.conteo === undefined ? null : Number(b.conteo);
  if (!String(b.nombre || '').trim() || !String(b.unidad || '').trim() || !(equivale > 0) || !['ml', 'g', 'pz'].includes(b.base)
      || (costo !== null && !(costo >= 0)) || (conteo !== null && !(conteo >= 0))) {
    return res.status(400).json({ error: 'Revisa nombre, unidad, contenido y medida' });
  }
  try {
    const ins = await guardarInsumo({ id: b.id || null, nombre: b.nombre, unidad: b.unidad, equivale, base: b.base, costo, activo: b.activo !== false });
    if (!b.id && conteo !== null) await guardarMovimiento({ insumo: ins.id, tipo: 'conteo', cantidad: conteo, nota: 'Conteo inicial al dar de alta' });
    res.status(200).json(ins);
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
