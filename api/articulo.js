import { autorizado, asignarArticulo } from '../lib/datos.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  const { articulo, receta } = req.body || {};
  if (!articulo) return res.status(400).json({ error: 'Falta el artículo' });
  try {
    res.status(200).json(await asignarArticulo({ articulo, receta: receta || null }));
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
