import { autorizado, estado } from '../lib/datos.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  try {
    res.status(200).json(await estado());
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
