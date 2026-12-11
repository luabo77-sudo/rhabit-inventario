# Inventario Rhabit

App de inventario en tiempo real de Rhabit Cafetería Gourmet (https://rhabit-inventario.vercel.app).

- **Vercel**: `public/` (página) y `api/` (funciones Node).
- **Supabase**: base de datos; todo se accede con funciones `app_*` que validan un secreto.
- **Loyverse**: ventas en vivo, turnos de caja y empleados.

## Variables de entorno (en Vercel, nunca en el código)
`SUPABASE_URL`, `SUPABASE_KEY`, `DB_SECRET`, `APP_PIN`, `loyverse_token`.

## Secciones
- **Inventario**: existencias = último conteo + pedidos − consumo por recetas.
- **Recetas**: ingredientes por bebida (tamaño chico; grande ×4/3) y desechables.
- **Mermas**: esperado vs contado en cada conteo, en pesos, con exportación a Excel.
- **Corte**: venta del día, formas de pago, por hora, artículos y turno de caja.
