import { estado } from '../lib/datos.js';

// Revisión rápida sin datos sensibles: ¿responde la base y Loyverse?
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const e = await estado();
    res.status(200).json({ ok: true, insumos: e.insumos.length, recetas: e.recetas.length, loyverse: e.loyverse.conectado, recibos: e.loyverse.recibos, bebidasHoy: e.ventasHoy.bebidas, sinReceta: e.sinReceta.length, loyverseError: e.loyverse.error ? e.loyverse.error.slice(0, 120) : null });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err.message || err).slice(0, 120) });
  }
}
