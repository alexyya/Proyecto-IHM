import Icon from '../components/Icon';
import { Migas, Switch, useTitulo } from '../components/ui';
import { SelectorTamanoTexto } from '../components/Accesibilidad';
import { PREFERENCIAS_POR_DEFECTO, usePreferencias } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';

function FilaSwitch({ id, titulo, descripcion, checked, onChange, disabled }) {
  return (
    <div className="switch-fila">
      <div className="switch-texto">
        <strong id={`${id}-titulo`}>{titulo}</strong>
        <span id={`${id}-desc`}>{descripcion}</span>
      </div>
      <Switch id={id} checked={checked} onChange={onChange} disabled={disabled} labelledBy={`${id}-titulo`} describedBy={`${id}-desc`} />
    </div>
  );
}

/**
 * Configuración › Preferencias de accesibilidad: módulos «Apoyo visual» y «Ayuda en formularios».
 * Cada interruptor se aplica y se guarda al instante (no hay botón «Guardar»).
 */
export default function Preferencias() {
  useTitulo('Preferencias de accesibilidad');
  const { preferencias, cambiarPreferencia, setTamanoTexto } = usePreferencias();
  const { mostrar } = useToast();

  async function cambiar(clave, valor) {
    try {
      mostrar(await cambiarPreferencia(clave, valor), 'exito', 3000);
    } catch (ex) {
      mostrar(`No se pudo guardar: ${ex.message}`, 'error');
    }
  }

  async function restablecer() {
    try {
      for (const [clave, valor] of Object.entries(PREFERENCIAS_POR_DEFECTO)) {
        if (preferencias[clave] !== valor) await cambiarPreferencia(clave, valor);
      }
      setTamanoTexto(100);
      mostrar('Se restablecieron y guardaron los valores recomendados.', 'exito');
    } catch (ex) {
      mostrar(`No se pudo restablecer: ${ex.message}`, 'error');
    }
  }

  return (
    <>
      <Migas items={[{ texto: 'Configuración' }, { texto: 'Preferencias de accesibilidad' }]} />
      <div className="cabecera-pagina">
        <div>
          <h1>Preferencias de accesibilidad</h1>
          <p>Ajuste la interfaz a sus necesidades. Cada cambio se aplica y se guarda al instante en su perfil.</p>
        </div>
      </div>

      <div>
        <p className="linea-ayuda" id="nota-zoom">
          <Icon name="info" />
          <span>
            También puede usar el botón de <strong>Accesibilidad</strong> (abajo a la derecha) desde cualquier pantalla,
            o el zoom del navegador (<kbd>Ctrl</kbd> + <kbd>+</kbd>). La interfaz se reorganiza sin perder contenido.
          </span>
        </p>

        <section className="tarjeta" aria-labelledby="titulo-apoyo-visual" aria-describedby="desc-apoyo-visual">
          <h2 id="titulo-apoyo-visual">Apoyo visual</h2>
          <p className="ayuda-seccion" id="desc-apoyo-visual">
            Ayuda a personas con baja visión o daltonismo y a quienes trabajan con poca luz.
          </p>
          <div className="switch-fila">
            <div className="switch-texto">
              <strong id="pref-texto-titulo">Tamaño del texto</strong>
              <span id="pref-texto-desc">Agranda todo el texto del sistema. Use las flechas del teclado para cambiar de opción.</span>
            </div>
            <SelectorTamanoTexto etiquetaId="pref-texto-titulo" />
          </div>
          <FilaSwitch
            id="pref-contraste"
            titulo="Alto contraste"
            descripcion="Máximo contraste: texto y bordes negros sobre blanco y sin fondos de color. Ayuda a leer con baja visión, cataratas o con el sol sobre la pantalla."
            checked={preferencias.alto_contraste}
            onChange={(v) => cambiar('alto_contraste', v)}
          />
          <FilaSwitch
            id="pref-foco"
            titulo="Foco reforzado"
            descripcion="Muestra un contorno de foco más grueso al navegar con el teclado."
            checked={preferencias.foco_reforzado}
            onChange={(v) => cambiar('foco_reforzado', v)}
          />
          <FilaSwitch
            id="pref-iconos"
            titulo="Indicadores con ícono y texto"
            descripcion="Siempre activo: los estados (stock bajo, activo, error) nunca dependen solo del color."
            checked
            disabled
            onChange={() => {}}
          />
        </section>

        <section className="tarjeta" aria-labelledby="titulo-ayuda-formularios" aria-describedby="desc-ayuda-formularios">
          <h2 id="titulo-ayuda-formularios">Ayuda en formularios</h2>
          <p className="ayuda-seccion" id="desc-ayuda-formularios">
            Ayuda a quienes trabajan con interrupciones, con prisa o con dificultades de memoria o de precisión.
          </p>
          <FilaSwitch
            id="pref-borradores"
            titulo="Guardar borradores automáticamente"
            descripcion="Guarda lo que escribe en los formularios para recuperarlo si sale o se cierra la sesión."
            checked={preferencias.guardar_borradores}
            onChange={(v) => cambiar('guardar_borradores', v)}
          />
          <FilaSwitch
            id="pref-ayuda"
            titulo="Ayuda en los formularios"
            descripcion="Muestra indicaciones sobre campos obligatorios y atajos en cada formulario."
            checked={preferencias.ayuda_formularios}
            onChange={(v) => cambiar('ayuda_formularios', v)}
          />
          <FilaSwitch
            id="pref-atajos"
            titulo="Atajos de teclado"
            descripcion="Permite usar combinaciones de teclas para las acciones frecuentes."
            checked={preferencias.atajos_teclado}
            onChange={(v) => cambiar('atajos_teclado', v)}
          />
          {preferencias.atajos_teclado && (
            <dl className="atajos-lista" aria-label="Atajos disponibles">
              <dt><kbd>Alt</kbd> + <kbd>N</kbd></dt><dd>Nuevo registro de producto</dd>
              <dt><kbd>Alt</kbd> + <kbd>B</kbd></dt><dd>Ir al buscador de la página</dd>
              <dt><kbd>Alt</kbd> + <kbd>G</kbd></dt><dd>Guardar el formulario actual</dd>
              <dt><kbd>Esc</kbd></dt><dd>Cerrar la ventana emergente o cancelar</dd>
            </dl>
          )}
          <FilaSwitch
            id="pref-sesion"
            titulo="Avisar antes de cerrar la sesión"
            descripcion="Muestra un aviso 2 minutos antes de cerrar la sesión por inactividad."
            checked={preferencias.aviso_sesion}
            onChange={(v) => cambiar('aviso_sesion', v)}
          />
        </section>

        <div className="form-acciones">
          <button type="button" className="btn btn-secundario" onClick={restablecer}>Restablecer valores recomendados</button>
        </div>
      </div>
    </>
  );
}
