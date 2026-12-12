// App del cliente (Rhabit Puntos): consulta de puntos por teléfono y registro.
// GET  ?tel=4641234567        -> { ok, encontrado, nombre, puntos, visitas, codigo }
// POST { nombre, tel, correo } -> registra al cliente en Loyverse (si no existe) y devuelve lo mismo.
const LV = 'https://api.loyverse.com/v1.0';
const token = () => [process.env.loyverse_token, process.env.LOYVERSE_TOKEN]
  .map((t) => (t || '').trim()).find((t) => t && !t.startsWith('PEGA'));

async function lv(path, { qs, method = 'GET', body } = {}) {
  const r = await fetch(`${LV}/${path}${qs ? '?' + new URLSearchParams(qs) : ''}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`Loyverse respondió ${r.status}`);
  return r.json();
}

const digitos = (s) => String(s || '').replace(/\D/g, '');
const tel10 = (s) => digitos(s).slice(-10);

async function todos() {
  const out = [];
  let cursor = null;
  for (let i = 0; i < 40; i++) {
    const qs = { limit: '250' };
    if (cursor) qs.cursor = cursor;
    const j = await lv('customers', { qs });
    out.push(...(j.customers || []));
    cursor = j.cursor;
    if (!cursor) break;
  }
  return out;
}

const vista = (c) => ({
  ok: true, encontrado: true,
  nombre: String(c.name || '').trim().split(/\s+/)[0] || 'Cliente',
  puntos: Math.round(Number(c.total_points || 0) * 100) / 100,
  visitas: Number(c.total_visits || 0),
  codigo: c.customer_code || null,
});

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!token()) throw new Error('Falta conectar Loyverse');
    if (req.method === 'GET') {
      const t = tel10(req.query && req.query.tel);
      if (t.length !== 10) return res.status(400).json({ error: 'Escribe tu teléfono a 10 dígitos' });
      const c = (await todos()).find((x) => tel10(x.phone_number) === t);
      return res.status(200).json(c ? vista(c) : { ok: true, encontrado: false });
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (b.web) return res.status(200).json({ ok: true, encontrado: false }); // trampa para bots
      const nombre = String(b.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      const t = tel10(b.tel);
      const correo = String(b.correo || '').trim().slice(0, 80);
      if (nombre.length < 2) return res.status(400).json({ error: 'Escribe tu nombre' });
      if (t.length !== 10) return res.status(400).json({ error: 'Escribe tu teléfono a 10 dígitos' });
      if (correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return res.status(400).json({ error: 'Revisa tu correo' });
      if (!b.acepto) return res.status(400).json({ error: 'Acepta el uso de tus datos para el programa' });
      const lista = await todos();
      const ya = lista.find((x) => tel10(x.phone_number) === t);
      if (ya) return res.status(200).json({ ...vista(ya), yaRegistrado: true });
      const usados = new Set(lista.map((x) => x.customer_code).filter(Boolean));
      let codigo;
      do { codigo = '29' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'); } while (usados.has(codigo));
      const nuevo = await lv('customers', {
        method: 'POST',
        body: { name: nombre, phone_number: t, customer_code: codigo, ...(correo ? { email: correo } : {}), note: 'Registro desde Rhabit Puntos' },
      });
      return res.status(200).json({ ...vista(nuevo), nuevo: true });
    }
    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(500).json({ error: 'No pudimos consultar tus puntos. Intenta de nuevo o pregunta en caja.' });
  }
}
