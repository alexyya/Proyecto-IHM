// Envío de correos mediante la API HTTPS de Brevo (Railway gratis bloquea SMTP).
// Variables: BREVO_API_KEY y CORREO_REMITENTE (correo verificado como remitente en Brevo).
// Sin BREVO_API_KEY (por ejemplo, en local) el correo no se envía: el contenido se muestra en la consola.

const URL_BREVO = 'https://api.brevo.com/v3/smtp/email';
const NOMBRE_REMITENTE = 'Sistema de Gestión Comercial';

/**
 * Envía un correo transaccional.
 * @returns {Promise<{ enviado: boolean, simulado?: boolean }>}
 */
async function enviarCorreo({ para, nombre, asunto, html, texto }) {
  const clave = process.env.BREVO_API_KEY;
  const remitente = process.env.CORREO_REMITENTE;
  if (!clave || !remitente) {
    console.log(`[CORREO SIMULADO] Para: ${para} · Asunto: ${asunto}\n${texto}`);
    return { enviado: false, simulado: true };
  }
  const resp = await fetch(URL_BREVO, {
    method: 'POST',
    headers: { 'api-key': clave, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: NOMBRE_REMITENTE, email: remitente },
      to: [{ email: para, name: nombre }],
      subject: asunto,
      htmlContent: html,
      textContent: texto,
    }),
  });
  if (!resp.ok) {
    const detalle = await resp.text().catch(() => '');
    throw new Error(`Brevo respondió ${resp.status}: ${detalle.slice(0, 300)}`);
  }
  return { enviado: true };
}

const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Correo con el enlace para restablecer la contraseña. */
function correoRecuperacion({ nombre: nombreOriginal, enlace, minutos }) {
  const nombre = escapar(nombreOriginal);
  const texto = `Hola, ${nombre}:\n\nRecibimos una solicitud para restablecer su contraseña.\n`
    + `Abra este enlace para crear una nueva (vence en ${minutos} minutos):\n${enlace}\n\n`
    + 'Si usted no lo solicitó, ignore este correo: su contraseña actual sigue funcionando.';
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,Helvetica,sans-serif;color:#2b1613;font-size:16px;line-height:1.5">
  <h1 style="font-size:22px">Restablecer contraseña</h1>
  <p>Hola, ${nombre}:</p>
  <p>Recibimos una solicitud para restablecer su contraseña del Sistema de Gestión Comercial.</p>
  <p><a href="${enlace}" style="display:inline-block;background:#c40000;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Crear una nueva contraseña</a></p>
  <p>El enlace vence en ${minutos} minutos y solo se puede usar una vez.</p>
  <p>Si usted no lo solicitó, ignore este correo: su contraseña actual sigue funcionando.</p>
  </body></html>`;
  return { asunto: 'Restablecer su contraseña', texto, html };
}

module.exports = { enviarCorreo, correoRecuperacion };
