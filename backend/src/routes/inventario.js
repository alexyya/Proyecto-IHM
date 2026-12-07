const router = require('express').Router();
const { pool, query } = require('../db');
const { asyncHandler, HttpError, esVacio, textoCampos } = require('../utils');

// GET /api/inventario/movimientos
router.get('/movimientos', asyncHandler(async (req, res) => {
  const filas = await query(`
    SELECT m.id, m.tipo, m.cantidad, m.motivo, m.fecha,
           p.id AS producto_id, p.codigo, p.nombre AS producto, u.nombre AS usuario
    FROM movimientos m
    JOIN productos p ON p.id = m.producto_id
    JOIN usuarios u ON u.id = m.usuario_id
    ORDER BY m.fecha DESC, m.id DESC
    LIMIT 200`);
  res.json(filas);
}));

/** Textos de cada tipo de movimiento (ingreso suma stock, salida lo resta). */
const TIPOS = {
  Entrada: {
    producto: 'Seleccione el producto que ingresa al almacén. Ejemplo: SKU-10045 Leche Evaporada Entera',
    cantidad: 'Ingrese la cantidad recibida en unidades. Ejemplo: 50',
    motivo: 'Indique el motivo del ingreso. Ejemplo: Reposición de proveedor',
    exito: 'Ingreso registrado',
  },
  Salida: {
    producto: 'Seleccione el producto que sale del almacén. Ejemplo: SKU-10045 Leche Evaporada Entera',
    cantidad: 'Ingrese la cantidad que sale en unidades. Ejemplo: 10',
    motivo: 'Indique el motivo de la salida. Ejemplo: Traslado a piso de venta',
    exito: 'Salida registrada',
  },
};

/** Registra un movimiento y actualiza el stock en una sola transacción. */
const registrarMovimiento = (tipo) => asyncHandler(async (req, res) => {
  const t = TIPOS[tipo];
  const { producto_id, cantidad, motivo } = req.body || {};
  const errores = {};
  if (esVacio(producto_id)) errores.producto_id = t.producto;
  const cantTxt = String(cantidad ?? '').trim();
  if (cantTxt === '') errores.cantidad = t.cantidad;
  else if (!/^\d{1,6}$/.test(cantTxt) || Number(cantTxt) <= 0) errores.cantidad = 'La cantidad debe ser un número entero mayor que 0. Ejemplo: 10';
  if (esVacio(motivo)) errores.motivo = t.motivo;
  else if (String(motivo).length > 150) errores.motivo = 'El motivo no debe superar los 150 caracteres.';

  let stockActual = null;
  if (!errores.producto_id) {
    const p = await query('SELECT id, stock FROM productos WHERE id = ?', [producto_id]);
    if (!p.length) errores.producto_id = 'El producto seleccionado no existe.';
    else stockActual = Number(p[0].stock);
  }
  if (tipo === 'Salida' && !errores.cantidad && stockActual !== null && Number(cantTxt) > stockActual) {
    errores.cantidad = `No hay stock suficiente: hay ${stockActual} und disponibles. Ingrese ${stockActual} o menos.`;
  }
  if (Object.keys(errores).length) {
    throw new HttpError(400, `No se pudo registrar: revisa ${textoCampos(Object.keys(errores).length)}.`, errores);
  }

  const n = Number(cantTxt);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // La condición stock >= ? evita dejar el stock en negativo si dos personas registran a la vez
    const [r] = tipo === 'Entrada'
      ? await conn.query('UPDATE productos SET stock = stock + ? WHERE id = ?', [n, producto_id])
      : await conn.query('UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ?', [n, producto_id, n]);
    if (!r.affectedRows) {
      throw new HttpError(409, 'El stock cambió mientras registraba la salida. Actualice la página e inténtelo de nuevo.');
    }
    await conn.query(
      'INSERT INTO movimientos (producto_id, usuario_id, tipo, cantidad, motivo, fecha) VALUES (?, ?, ?, ?, ?, NOW())',
      [producto_id, req.usuario.id, tipo, n, String(motivo).trim()]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  const [producto] = await query('SELECT id, codigo, nombre, stock FROM productos WHERE id = ?', [producto_id]);
  res.status(201).json({ mensaje: `${t.exito}. Nuevo stock de ${producto.nombre}: ${producto.stock} und`, producto });
});

// POST /api/inventario/ingresos  { producto_id, cantidad, motivo }
router.post('/ingresos', registrarMovimiento('Entrada'));

// POST /api/inventario/salidas  { producto_id, cantidad, motivo }
router.post('/salidas', registrarMovimiento('Salida'));

module.exports = router;
