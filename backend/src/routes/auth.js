const router = require('express').Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { asyncHandler, esVacio, HttpError } = require('../utils');
const { firmarToken, requireAuth } = require('../middleware/auth');
const { errorClave, errorCorreo } = require('../validaciones');
const { enviarCorreo, correoRecuperacion } = require('../services/correo');

const MINUTOS_ENLACE = 30;
const MENSAJE_RECUPERAR = 'Si el correo está registrado, recibirá un enlace para restablecer su contraseña en los próximos minutos. Revise también la carpeta de spam.';

const SQL_USUARIO = `
  SELECT u.id, u.nombre, u.correo, u.password_hash, u.activo, r.nombre AS rol
  FROM usuarios u JOIN roles r ON r.id = u.rol_id`;

const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

/** Dirección pública del sistema para armar el enlace del correo. */
function urlBase(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  return req.get('origin') || `${req.protocol}://${req.get('host')}`;
}

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
  const { correo, password } = req.body || {};
  const errores = {};
  if (esVacio(correo)) errores.correo = 'Ingrese su correo corporativo. Ejemplo: usuario@spsa.com.pe';
  if (esVacio(password)) errores.password = 'Ingrese su contraseña.';
  if (Object.keys(errores).length) {
    return res.status(400).json({ mensaje: 'Complete los campos obligatorios.', errores });
  }

  const filas = await query(`${SQL_USUARIO} WHERE u.correo = ?`, [String(correo).trim().toLowerCase()]);
  const usuario = filas[0];
  const ok = usuario && (await bcrypt.compare(String(password), usuario.password_hash));
  if (!ok) {
    return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos. Verifique sus datos e inténtelo nuevamente.' });
  }
  if (!usuario.activo) {
    return res.status(403).json({ mensaje: 'Su cuenta está desactivada. Comuníquese con el administrador del sistema.' });
  }
  delete usuario.password_hash;
  delete usuario.activo;
  return res.json({ token: firmarToken(usuario), usuario });
}));

// GET /api/auth/me
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const filas = await query(`${SQL_USUARIO} WHERE u.id = ?`, [req.usuario.id]);
  if (!filas[0] || !filas[0].activo) return res.status(401).json({ mensaje: 'Su sesión ya no es válida. Vuelva a iniciar sesión.' });
  delete filas[0].password_hash;
  delete filas[0].activo;
  return res.json({ usuario: filas[0] });
}));

// POST /api/auth/recuperar  { correo }
// Responde siempre lo mismo para no revelar qué correos están registrados.
router.post('/recuperar', asyncHandler(async (req, res) => {
  const correo = String(req.body?.correo ?? '').trim().toLowerCase();
  const error = errorCorreo(correo);
  if (error) throw new HttpError(400, 'Revise el correo ingresado.', { correo: error });

  const [usuario] = await query('SELECT id, nombre, correo FROM usuarios WHERE correo = ? AND activo = TRUE', [correo]);
  if (usuario) {
    const token = crypto.randomBytes(32).toString('hex');
    // Solo vale el último enlace solicitado
    await query('UPDATE recuperaciones SET usado = TRUE WHERE usuario_id = ? AND usado = FALSE', [usuario.id]);
    await query(
      'INSERT INTO recuperaciones (usuario_id, token_hash, expira) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))',
      [usuario.id, hashToken(token), MINUTOS_ENLACE]
    );
    const enlace = `${urlBase(req)}/restablecer?token=${token}`;
    try {
      await enviarCorreo({ para: usuario.correo, nombre: usuario.nombre, ...correoRecuperacion({ nombre: usuario.nombre, enlace, minutos: MINUTOS_ENLACE }) });
    } catch (e) {
      console.error('[CORREO] No se pudo enviar la recuperación:', e.message);
    }
  }
  res.json({ mensaje: MENSAJE_RECUPERAR });
}));

// POST /api/auth/restablecer  { token, password, confirmacion }
router.post('/restablecer', asyncHandler(async (req, res) => {
  const { token, password, confirmacion } = req.body || {};
  if (esVacio(token)) throw new HttpError(400, 'El enlace no es válido. Solicite uno nuevo desde «¿Olvidaste tu contraseña?».');
  const errores = {};
  const e1 = errorClave(password);
  if (e1) errores.password = e1;
  if (esVacio(confirmacion)) errores.confirmacion = 'Vuelva a escribir la nueva contraseña.';
  else if (!e1 && String(confirmacion) !== String(password)) errores.confirmacion = 'Las contraseñas no coinciden. Escríbala igual en ambos campos.';
  if (Object.keys(errores).length) throw new HttpError(400, 'Revise la nueva contraseña.', errores);

  const [solicitud] = await query(
    'SELECT id, usuario_id FROM recuperaciones WHERE token_hash = ? AND usado = FALSE AND expira > NOW()',
    [hashToken(String(token))]
  );
  if (!solicitud) {
    throw new HttpError(400, 'El enlace venció o ya fue usado. Solicite uno nuevo desde «¿Olvidaste tu contraseña?».');
  }
  const hash = await bcrypt.hash(String(password), 10);
  await query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [hash, solicitud.usuario_id]);
  await query('UPDATE recuperaciones SET usado = TRUE WHERE usuario_id = ?', [solicitud.usuario_id]);
  res.json({ mensaje: 'Contraseña actualizada. Ya puede iniciar sesión con su nueva contraseña.' });
}));

module.exports = router;
