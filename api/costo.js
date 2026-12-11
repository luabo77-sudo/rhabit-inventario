import { autorizado, guardarCosto } from '../lib/datos.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  const { insumo, costo } = req.body || {};
  const n = costo === null || costo === '' ? null : Number(costo);
  if (!insumo || (n !== null && (!Number.isFinite(n) || n < 0))) return res.status(400).json({ error: 'Costo inválido' });
  try {
    res.status(200).json(await guardarCosto(insumo, n));
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
