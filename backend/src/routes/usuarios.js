// Gestión de usuarios (solo Administrador): registro, edición, cambio de rol y activación.
// Los usuarios no se eliminan: se desactivan para conservar su historial de movimientos.
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { asyncHandler, HttpError, esVacio, aBool, textoCampos } = require('../utils');
const { errorClave, errorCorreo } = require('../validaciones');

const SQL_LISTA = `
  SELECT u.id, u.nombre, u.correo, u.activo, u.rol_id, r.nombre AS rol
  FROM usuarios u JOIN roles r ON r.id = u.rol_id`;

/** Valida los datos del formulario; la contraseña es obligatoria solo al registrar. */
async function validar(body, { id = null } = {}) {
  const errores = {};
  const nombre = String(body.nombre ?? '').trim();
  const correo = String(body.correo ?? '').trim().toLowerCase();
  if (!nombre) errores.nombre = 'Ingrese el nombre completo. Ejemplo: Ana Torres';
  else if (nombre.length < 3 || nombre.length > 100) errores.nombre = 'El nombre debe tener entre 3 y 100 caracteres. Ejemplo: Ana Torres';
  const eCorreo = errorCorreo(correo);
  if (eCorreo) errores.correo = eCorreo;
  else {
    const dup = await query('SELECT id FROM usuarios WHERE correo = ? AND id <> ?', [correo, id || 0]);
    if (dup.length) errores.correo = 'Ya existe un usuario con ese correo. Use otro correo.';
  }
  if (esVacio(body.rol_id)) errores.rol_id = 'Seleccione el rol del usuario.';
  else if (!(await query('SELECT id FROM roles WHERE id = ?', [body.rol_id])).length) errores.rol_id = 'El rol seleccionado no existe.';
  const quiereClave = !id || !esVacio(body.password);
  if (quiereClave) {
    const eClave = errorClave(body.password);
    if (eClave) errores.password = eClave;
  }
  if (Object.keys(errores).length) {
    throw new HttpError(400, `No se pudo guardar: revise ${textoCampos(Object.keys(errores).length)}.`, errores);
  }
  return { nombre, correo, rol_id: Number(body.rol_id), password: quiereClave ? String(body.password) : null };
}

// GET /api/usuarios
router.get('/', asyncHandler(async (req, res) => {
  const usuarios = await query(`${SQL_LISTA} ORDER BY u.activo DESC, u.nombre`);
  const roles = await query('SELECT id, nombre FROM roles ORDER BY id');
  res.json({ usuarios: usuarios.map((u) => ({ ...u, activo: aBool(u.activo) })), roles });
}));

// POST /api/usuarios
router.post('/', asyncHandler(async (req, res) => {
  const d = await validar(req.body || {});
  const hash = await bcrypt.hash(d.password, 10);
  const r = await query('INSERT INTO usuarios (nombre, correo, password_hash, rol_id, activo) VALUES (?, ?, ?, ?, TRUE)',
    [d.nombre, d.correo, hash, d.rol_id]);
  await query('INSERT INTO preferencias_accesibilidad (usuario_id) VALUES (?)', [r.insertId]);
  res.status(201).json({ mensaje: `Usuario ${d.nombre} registrado. Ya puede iniciar sesión con ${d.correo}.` });
}));

// PUT /api/usuarios/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [actual] = await query('SELECT id FROM usuarios WHERE id = ?', [id]);
  if (!actual) throw new HttpError(404, 'El usuario no existe.');
  const d = await validar(req.body || {}, { id });
  const activo = req.body.activo === undefined ? true : aBool(req.body.activo);
  if (id === req.usuario.id) {
    const [yo] = await query('SELECT rol_id FROM usuarios WHERE id = ?', [id]);
    if (!activo) throw new HttpError(400, 'No puede desactivar su propia cuenta.');
    if (yo.rol_id !== d.rol_id) throw new HttpError(400, 'No puede cambiar su propio rol. Pida el cambio a otro administrador.');
  }
  await query('UPDATE usuarios SET nombre = ?, correo = ?, rol_id = ?, activo = ? WHERE id = ?',
    [d.nombre, d.correo, d.rol_id, activo, id]);
  if (d.password) {
    await query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [await bcrypt.hash(d.password, 10), id]);
  }
  res.json({ mensaje: `Usuario ${d.nombre} actualizado${activo ? '' : ' y desactivado'}.` });
}));

module.exports = router;
