import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { ErrorCampo, Requerido, propsCampo, useTitulo } from '../components/ui';
import { api } from '../api/client';

/** Validación local; el servidor vuelve a validar con las mismas reglas. */
function validar(password, confirmacion) {
  const e = {};
  if (!password) e.password = 'Ingrese una nueva contraseña. Ejemplo: Ventas2026';
  else if (password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres. Ejemplo: Ventas2026';
  else if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password) || !/\d/.test(password)) e.password = 'La contraseña debe combinar letras y números. Ejemplo: Ventas2026';
  if (!confirmacion) e.confirmacion = 'Vuelva a escribir la nueva contraseña.';
  else if (!e.password && confirmacion !== password) e.confirmacion = 'Las contraseñas no coinciden. Escríbala igual en ambos campos.';
  return e;
}

/** Página a la que llega el enlace del correo: /restablecer?token=... */
export default function Restablecer() {
  useTitulo('Crear nueva contraseña');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [verConfirmacion, setVerConfirmacion] = useState(false);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(token ? '' : 'El enlace no es válido. Solicite uno nuevo desde «¿Olvidaste tu contraseña?».');
  const [listo, setListo] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const err = validar(password, confirmacion);
    setErrores(err);
    setErrorGeneral('');
    if (Object.keys(err).length) {
      document.getElementById(`campo-${Object.keys(err)[0]}`)?.focus();
      return;
    }
    setEnviando(true);
    try {
      const r = await api.post('/auth/restablecer', { token, password, confirmacion });
      setListo(r.mensaje);
    } catch (ex) {
      if (ex.errores) setErrores(ex.errores);
      else setErrorGeneral(ex.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-pagina">
      <header className="login-cabecera">
        <Link to="/login" className="login-logo" aria-label="Plaza Vea – volver al inicio de sesión">
          <img src="/logo-plazavea-rojo.png" alt="Plaza Vea" width="458" height="162" />
        </Link>
      </header>
      <main className="login-contenedor">
        <div className="login-tarjeta">
          <div className="login-cuerpo">
            <h1>Nueva Contraseña</h1>
            <p className="sub">Cree una contraseña de al menos 8 caracteres con letras y números</p>

            <div role="status" aria-live="polite">
              {listo && (
                <div className="login-aviso login-exito">
                  <Icon name="check" />
                  <p>{listo}</p>
                </div>
              )}
            </div>
            {errorGeneral && (
              <div className="alerta-error" role="alert">
                <Icon name="error" />
                <span>{errorGeneral}</span>
              </div>
            )}

            {listo ? (
              <Link to="/login" className="btn btn-primario btn-principal-login">Ir a iniciar sesión</Link>
            ) : token && (
              <form onSubmit={enviar} noValidate>
                <div className="campo">
                  <label htmlFor="campo-password">Nueva contraseña <Requerido /></label>
                  <div className="campo-clave">
                    <input
                      {...propsCampo('password', errores, { requerido: true })}
                      className="control"
                      type={verClave ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Ejemplo: Ventas2026"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-ver-clave"
                      aria-label="Mostrar contraseña"
                      aria-pressed={verClave}
                      aria-controls="campo-password"
                      title={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setVerClave((v) => !v)}
                    >
                      <Icon name={verClave ? 'ojoNo' : 'ojo'} />
                    </button>
                  </div>
                  <ErrorCampo campo="password" error={errores.password} />
                </div>
                <div className="campo">
                  <label htmlFor="campo-confirmacion">Confirmar contraseña <Requerido /></label>
                  <div className="campo-clave">
                    <input
                      {...propsCampo('confirmacion', errores, { requerido: true })}
                      className="control"
                      type={verConfirmacion ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Vuelva a escribirla"
                      value={confirmacion}
                      onChange={(e) => setConfirmacion(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-ver-clave"
                      aria-label="Mostrar confirmación de contraseña"
                      aria-pressed={verConfirmacion}
                      aria-controls="campo-confirmacion"
                      title={verConfirmacion ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setVerConfirmacion((v) => !v)}
                    >
                      <Icon name={verConfirmacion ? 'ojoNo' : 'ojo'} />
                    </button>
                  </div>
                  <ErrorCampo campo="confirmacion" error={errores.confirmacion} />
                </div>
                <button type="submit" className="btn btn-primario btn-principal-login" disabled={enviando}>
                  {enviando ? 'Guardando…' : 'Guardar nueva contraseña'}
                </button>
              </form>
            )}
            <p className="login-volver">
              <Link to={errorGeneral ? '/recuperar' : '/login'} className="enlace-rojo">
                <span aria-hidden="true">‹ </span>{errorGeneral ? 'Solicitar un nuevo enlace' : 'Volver al inicio de sesión'}
              </Link>
            </p>
            <hr className="login-separador" />
          </div>
        </div>
        <p className="login-pie">© 2026 Supermercados Peruanos S.A. - Todos los derechos reservados</p>
      </main>
    </div>
  );
}
