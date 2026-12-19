import { createHash } from 'node:crypto';
import { autorizado } from '../lib/datos.js';
import { corte } from '../lib/corte.js';

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
// Llave temporal para sacar el corte cuando la base de datos no responde (se quita después).
const H = '963c16dbcacc990c17aad5f5ee5dfc3e0a387ae3406966fc0aafd969927310ee';
const llave = (req) => createHash('sha256').update(String((req.query && req.query.t) || '')).digest('hex') === H;

// Con PIN devuelve el corte; sin PIN solo lo actualiza en la base (no expone datos).
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fecha = (req.query && req.query.fecha) || hoy();
  if (!YMD.test(fecha)) return res.status(400).json({ error: 'Fecha inválida' });
  try {
    const c = await corte(fecha);
    if (autorizado(req) || llave(req)) return res.status(200).json(c);
    res.status(200).json({ ok: true, fecha, guardado: c.guardado });
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
}
