import { autorizado } from '../lib/datos.js';
import { mermas } from '../lib/mermas.js';

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!autorizado(req)) return res.status(401).json({ error: 'PIN incorrecto' });
  const { desde, hasta } = req.query || {};
  if (!YMD.test(desde || '') || !YMD.test(hasta || '') || desde > hasta) return res.status(400).json({ error: 'Fechas inválidas' });
  try {
    res.status(200).json(await mermas(desde, hasta));
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
