// Validaciones compartidas de cuentas de usuario (registro, edición y restablecimiento)

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Contraseña: mínimo 8 caracteres, con al menos una letra y un número. */
function errorClave(clave) {
  const t = String(clave ?? '');
  if (!t) return 'Ingrese una contraseña. Ejemplo: Ventas2026';
  if (t.length < 8) return 'La contraseña debe tener al menos 8 caracteres. Ejemplo: Ventas2026';
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(t) || !/\d/.test(t)) return 'La contraseña debe combinar letras y números. Ejemplo: Ventas2026';
  if (t.length > 72) return 'La contraseña no debe superar los 72 caracteres.';
  return null;
}

function errorCorreo(correo) {
  const t = String(correo ?? '').trim();
  if (!t) return 'Ingrese el correo. Ejemplo: usuario@spsa.com.pe';
  if (!REGEX_CORREO.test(t) || t.length > 120) return 'El correo no tiene un formato válido. Ejemplo: usuario@spsa.com.pe';
  return null;
}

module.exports = { errorClave, errorCorreo };
