import { autorizado, guardarReceta } from '../lib/datos.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  const { nombre, categoria, ingredientes, nota, nombreAnterior, vaso } = req.body || {};
  if (!nombre || typeof ingredientes !== 'object') return res.status(400).json({ error: 'Falta el nombre o los ingredientes' });
  const limpio = {};
  for (const [k, v] of Object.entries(ingredientes)) {
    const n = Number(v);
    if (k && Number.isFinite(n) && n > 0) limpio[k] = n;
  }
  try {
    res.status(200).json(await guardarReceta({ nombre: String(nombre).trim(), categoria, ingredientes: limpio, nota, nombreAnterior, vaso }));
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
