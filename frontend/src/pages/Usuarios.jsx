import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import {
  ErrorCampo, EstadoBadge, Migas, Requerido, ResumenErrores, Switch, TablaContenedor, propsCampo, useTitulo,
} from '../components/ui';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ETIQUETAS = { nombre: 'Nombre completo', correo: 'Correo', rol_id: 'Rol', password: 'Contraseña' };

/** Validación local; el servidor vuelve a validar con las mismas reglas. */
function validar(form, esNuevo) {
  const e = {};
  if (!form.nombre.trim()) e.nombre = 'Ingrese el nombre completo. Ejemplo: Ana Torres';
  else if (form.nombre.trim().length < 3) e.nombre = 'El nombre debe tener al menos 3 caracteres. Ejemplo: Ana Torres';
  if (!form.correo.trim()) e.correo = 'Ingrese el correo. Ejemplo: usuario@spsa.com.pe';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) e.correo = 'El correo no tiene un formato válido. Ejemplo: usuario@spsa.com.pe';
  if (!form.rol_id) e.rol_id = 'Seleccione el rol del usuario.';
  if (esNuevo || form.password) {
    if (!form.password) e.password = 'Ingrese una contraseña. Ejemplo: Ventas2026';
    else if (form.password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres. Ejemplo: Ventas2026';
    else if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(form.password) || !/\d/.test(form.password)) e.password = 'La contraseña debe combinar letras y números. Ejemplo: Ventas2026';
  }
  return e;
}

function ModalUsuario({ usuario, roles, esUnoMismo, onClose, onGuardado }) {
  const esNuevo = !usuario;
  const [form, setForm] = useState({
    nombre: usuario?.nombre || '',
    correo: usuario?.correo || '',
    rol_id: usuario ? String(usuario.rol_id) : '',
    password: '',
    activo: usuario ? usuario.activo : true,
  });
  const [errores, setErrores] = useState({});
  const [verClave, setVerClave] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (c, v) => {
    setForm((f) => ({ ...f, [c]: v }));
    if (errores[c]) setErrores((e) => { const n = { ...e }; delete n[c]; return n; });
  };

  async function enviar(e) {
    e.preventDefault();
    const err = validar(form, esNuevo);
    setErrores(err);
    if (Object.keys(err).length) return;
    setEnviando(true);
    try {
      const r = esNuevo ? await api.post('/usuarios', form) : await api.put(`/usuarios/${usuario.id}`, form);
      onGuardado(r.mensaje);
    } catch (ex) {
      setEnviando(false);
      if (ex.errores) setErrores(ex.errores);
      else setErrores({ nombre: ex.message });
    }
  }

  const p = (c, requerido = true, ayuda = false) => propsCampo(c, errores, { requerido, ayuda });
  return (
    <Modal titulo={esNuevo ? 'Registrar usuario' : `Editar usuario: ${usuario.nombre}`} icono="usuarios" onClose={onClose} ancho>
      <ResumenErrores errores={errores} etiquetas={ETIQUETAS} titulo="No se pudo guardar" />
      <form onSubmit={enviar} noValidate data-atajo-guardar>
        <div className="form-grid">
          <div className="campo">
            <label htmlFor="campo-nombre">Nombre completo <Requerido /></label>
            <input {...p('nombre')} className="control" type="text" maxLength={100} autoComplete="off" placeholder="Ej: Ana Torres" value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} data-autofocus />
            <ErrorCampo campo="nombre" error={errores.nombre} />
          </div>
          <div className="campo">
            <label htmlFor="campo-correo">Correo <Requerido /></label>
            <input {...p('correo', true, true)} className="control" type="email" maxLength={120} autoComplete="off" placeholder="Ej: usuario@spsa.com.pe" value={form.correo} onChange={(e) => cambiar('correo', e.target.value)} />
            <p className="ayuda-campo" id="ayuda-correo">A este correo llegará el enlace para recuperar la contraseña.</p>
            <ErrorCampo campo="correo" error={errores.correo} />
          </div>
          <div className="campo">
            <label htmlFor="campo-rol_id">Rol <Requerido /></label>
            <select {...p('rol_id', true, esUnoMismo)} className="control" value={form.rol_id} onChange={(e) => cambiar('rol_id', e.target.value)} disabled={esUnoMismo}>
              <option value="">Seleccione un rol</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </select>
            {esUnoMismo && <p className="ayuda-campo" id="ayuda-rol_id">No puede cambiar su propio rol.</p>}
            <ErrorCampo campo="rol_id" error={errores.rol_id} />
          </div>
          <div className="campo">
            <label htmlFor="campo-password">{esNuevo ? <>Contraseña <Requerido /></> : 'Nueva contraseña (opcional)'}</label>
            <div className="campo-clave">
              <input {...p('password', esNuevo, true)} className="control" type={verClave ? 'text' : 'password'} autoComplete="new-password" placeholder="Ej: Ventas2026" value={form.password} onChange={(e) => cambiar('password', e.target.value)} />
              <button type="button" className="btn-ver-clave" aria-label="Mostrar contraseña" aria-pressed={verClave} aria-controls="campo-password"
                title={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVerClave((v) => !v)}>
                <Icon name={verClave ? 'ojoNo' : 'ojo'} />
              </button>
            </div>
            <p className="ayuda-campo" id="ayuda-password">
              {esNuevo ? 'Mínimo 8 caracteres, con letras y números.' : 'Déjela vacía para mantener la contraseña actual.'}
            </p>
            <ErrorCampo campo="password" error={errores.password} />
          </div>
        </div>
        {!esNuevo && (
          <div className="switch-fila">
            <div className="switch-texto">
              <strong id="usuario-activo-titulo">Cuenta activa</strong>
              <span id="usuario-activo-desc">
                {esUnoMismo ? 'No puede desactivar su propia cuenta.' : 'Si la desactiva, el usuario no podrá iniciar sesión. Su historial se conserva.'}
              </span>
            </div>
            <Switch id="usuario-activo" checked={form.activo} disabled={esUnoMismo} onChange={(v) => cambiar('activo', v)}
              labelledBy="usuario-activo-titulo" describedBy="usuario-activo-desc" textos={['Activa', 'Desactivada']} />
          </div>
        )}
        <div className="modal-acciones">
          <button type="button" className="btn btn-secundario" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            <Icon name="guardar" />{enviando ? 'Guardando…' : (esNuevo ? 'Registrar usuario' : 'Guardar cambios')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Configuración › Usuarios (solo Administrador): registro, edición, roles y activación. */
export default function Usuarios() {
  useTitulo('Gestión de usuarios');
  const { usuario: yo } = useAuth();
  const { mostrar } = useToast();
  const [datos, setDatos] = useState(null);
  const [editando, setEditando] = useState(undefined); // undefined: cerrado · null: nuevo · objeto: edición

  const cargar = useCallback(() => {
    api.get('/usuarios').then(setDatos).catch((e) => mostrar(e.message, 'error'));
  }, [mostrar]);
  useEffect(() => { cargar(); }, [cargar]);

  const lista = datos?.usuarios || [];
  const activos = lista.filter((u) => u.activo).length;

  return (
    <>
      <Migas items={[{ texto: 'Configuración' }, { texto: 'Usuarios' }]} />
      <div className="cabecera-pagina">
        <div>
          <h1>Gestión de usuarios</h1>
          <p>Registre a los colaboradores, asigne su rol y active o desactive su acceso.</p>
        </div>
        <button type="button" className="btn btn-primario" onClick={() => setEditando(null)} disabled={!datos}>
          <Icon name="mas" />Nuevo usuario
        </button>
      </div>

      <section className="tarjeta" aria-labelledby="titulo-usuarios">
        <h2 id="titulo-usuarios" className="sr-only">Lista de usuarios</h2>
        <p className="conteo" aria-live="polite">
          {datos ? `${lista.length} ${lista.length === 1 ? 'usuario' : 'usuarios'} · ${activos} ${activos === 1 ? 'activo' : 'activos'}` : 'Cargando usuarios…'}
        </p>
        <TablaContenedor etiqueta="Tabla de usuarios">
          <table className="tabla-apilable">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Correo</th>
                <th scope="col">Rol</th>
                <th scope="col">Estado</th>
                <th scope="col"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((u) => (
                <tr key={u.id}>
                  <td data-label="Nombre">{u.nombre}{u.id === yo?.id && <span className="producto-detalle">(usted)</span>}</td>
                  <td data-label="Correo">{u.correo}</td>
                  <td data-label="Rol">{u.rol}</td>
                  <td data-label="Estado"><EstadoBadge estado={u.activo ? 'Activo' : 'Inactivo'} /></td>
                  <td data-label="Acciones">
                    <button type="button" className="btn-icono" aria-label={`Editar a ${u.nombre}`} title="Editar" onClick={() => setEditando(u)}>
                      <Icon name="editar" />
                    </button>
                  </td>
                </tr>
              ))}
              {datos && !lista.length && <tr><td colSpan={5} className="vacio">No hay usuarios registrados.</td></tr>}
            </tbody>
          </table>
        </TablaContenedor>
      </section>

      {editando !== undefined && datos && (
        <ModalUsuario
          usuario={editando}
          roles={datos.roles}
          esUnoMismo={Boolean(editando && editando.id === yo?.id)}
          onClose={() => setEditando(undefined)}
          onGuardado={(msg) => {
            setEditando(undefined);
            mostrar(msg, 'exito');
            cargar();
          }}
        />
      )}
    </>
  );
}
