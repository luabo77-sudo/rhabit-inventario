import { autorizado, guardarMovimiento, estado } from '../lib/datos.js';

const TIPOS = new Set(['conteo', 'entrada', 'ajuste']);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  const { insumo, tipo, cantidad, nota } = req.body || {};
  const n = Number(cantidad);
  if (!insumo || !TIPOS.has(tipo) || !Number.isFinite(n) || (tipo !== 'ajuste' && n < 0)) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  // En un conteo, guardamos también lo que la app esperaba que hubiera
  let esperado = null;
  if (tipo === 'conteo') {
    try {
      const fila = (await estado()).insumos.find((i) => i.id === insumo);
      if (fila && fila.queda != null) esperado = Math.round(fila.queda * 1000) / 1000;
    } catch { /* si falla, se guarda el conteo sin comparación */ }
  }
  try {
    const r = await guardarMovimiento({ insumo, tipo, cantidad: n, nota, esperado });
    res.status(200).json({ ...r, esperado, diferencia: esperado == null ? null : Math.round((n - esperado) * 1000) / 1000 });
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
