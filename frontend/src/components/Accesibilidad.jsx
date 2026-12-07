import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { Switch } from './ui';
import { TAMANOS_TEXTO, usePreferencias } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';

/**
 * Selector de tamaño de texto (A, A+, A++).
 * Patrón ARIA «radiogroup»: Tab entra al grupo y las flechas cambian la opción.
 */
export function SelectorTamanoTexto({ etiquetaId }) {
  const { tamanoTexto, setTamanoTexto } = usePreferencias();
  const { mostrar } = useToast();
  const refs = useRef([]);

  function elegir(t, enfocar = false) {
    if (t.valor === tamanoTexto) return;
    setTamanoTexto(t.valor);
    mostrar(`Tamaño del texto: ${t.nombre.toLowerCase()} (${t.valor} %).`, 'info', 3000);
    if (enfocar) refs.current[TAMANOS_TEXTO.indexOf(t)]?.focus();
  }

  function teclado(e, i) {
    const n = TAMANOS_TEXTO.length;
    let j = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
    if (j !== null) { e.preventDefault(); elegir(TAMANOS_TEXTO[j], true); }
  }

  return (
    <div className="tamano-texto" role="radiogroup" aria-labelledby={etiquetaId}>
      {TAMANOS_TEXTO.map((t, i) => {
        const activo = t.valor === tamanoTexto;
        return (
          <button
            key={t.valor}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={activo}
            aria-label={`${t.nombre}, ${t.valor} %`}
            tabIndex={activo ? 0 : -1}
            className={`tamano-opcion${activo ? ' activo' : ''}`}
            style={{ fontSize: `${0.75 + i * 0.2}rem` }}
            onClick={() => elegir(t)}
            onKeyDown={(e) => teclado(e, i)}
          >
            {t.etiqueta}
          </button>
        );
      })}
    </div>
  );
}

/** Botón del encabezado con las opciones rápidas: tamaño del texto y alto contraste. */
export function BotonAccesibilidad() {
  const { preferencias, cambiarPreferencia } = usePreferencias();
  const { mostrar } = useToast();
  const [abierto, setAbierto] = useState(false);
  const panelId = useId();
  const tituloId = useId();
  const textoId = useId();
  const botonRef = useRef(null);
  const panelRef = useRef(null);

  // Al abrir, el foco entra al panel; Esc o un clic fuera lo cierran
  useEffect(() => {
    if (!abierto) return undefined;
    panelRef.current?.querySelector('[role="radio"][tabindex="0"]')?.focus();
    const fuera = (e) => {
      if (!panelRef.current?.contains(e.target) && !botonRef.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    botonRef.current?.focus();
  }

  async function contraste(v) {
    try {
      mostrar(await cambiarPreferencia('alto_contraste', v), 'exito', 3000);
    } catch (e) {
      mostrar(e.message, 'error');
    }
  }

  return (
    <div className="accesibilidad-rapida">
      <button
        ref={botonRef}
        type="button"
        className="btn-accesibilidad"
        aria-expanded={abierto}
        aria-controls={panelId}
        onClick={() => setAbierto((a) => !a)}
      >
        <Icon name="accesibilidad" />
        <span className="btn-accesibilidad-texto">Accesibilidad</span>
      </button>
      {abierto && (
        <div
          ref={panelRef}
          id={panelId}
          className="panel-accesibilidad"
          role="dialog"
          aria-labelledby={tituloId}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }}
        >
          <h2 id={tituloId}>Accesibilidad</h2>
          <p className="etiqueta" id={textoId}>Tamaño del texto</p>
          <SelectorTamanoTexto etiquetaId={textoId} />
          <div className="switch-fila">
            <div className="switch-texto">
              <strong id="rapido-contraste-titulo">Alto contraste</strong>
              <span id="rapido-contraste-desc">Texto negro sobre blanco y bordes gruesos.</span>
            </div>
            <Switch id="rapido-contraste" checked={preferencias.alto_contraste} onChange={contraste}
              labelledBy="rapido-contraste-titulo" describedBy="rapido-contraste-desc" />
          </div>
          <p className="panel-accesibilidad-pie">
            Los cambios se aplican y se guardan al instante.{' '}
            <Link to="/configuracion" onClick={() => setAbierto(false)}>Más opciones</Link>
          </p>
        </div>
      )}
    </div>
  );
}
