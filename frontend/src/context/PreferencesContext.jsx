import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

/**
 * Preferencias de accesibilidad aplicadas globalmente:
 * - «Apoyo visual»: alto contraste y foco reforzado.
 * - «Ayuda en formularios»: borradores, ayuda, atajos y aviso de sesión.
 * - «Tamaño del texto»: control propio (100 %, 112.5 % o 125 %) que escala toda la interfaz,
 *   porque todo se mide en rem. También funciona el zoom del navegador (WCAG 1.4.4 y 1.4.10).
 * Cada cambio se aplica y se guarda al instante: no hay un botón «Guardar».
 */
export const PREFERENCIAS_POR_DEFECTO = {
  alto_contraste: false,
  foco_reforzado: false,
  guardar_borradores: true,
  ayuda_formularios: true,
  aviso_sesion: true,
  atajos_teclado: true,
};

const CLAVE_LOCAL = 'pv_preferencias';
const CLAVE_TEXTO = 'pv_tamano_texto';
/** Tamaños de texto disponibles (porcentaje del tamaño base del navegador). */
export const TAMANOS_TEXTO = [
  { valor: 100, etiqueta: 'A', nombre: 'Normal' },
  { valor: 112.5, etiqueta: 'A+', nombre: 'Grande' },
  { valor: 125, etiqueta: 'A++', nombre: 'Muy grande' },
];
const NOMBRES = {
  alto_contraste: 'Alto contraste',
  foco_reforzado: 'Foco reforzado',
  guardar_borradores: 'Guardar borradores',
  ayuda_formularios: 'Ayuda en los formularios',
  aviso_sesion: 'Aviso antes de cerrar la sesión',
  atajos_teclado: 'Atajos de teclado',
};

function leerTamano() {
  try {
    const n = Number(localStorage.getItem(CLAVE_TEXTO));
    return TAMANOS_TEXTO.some((t) => t.valor === n) ? n : 100;
  } catch {
    return 100;
  }
}
const PreferencesContext = createContext(null);

function leerLocal() {
  try {
    const t = localStorage.getItem(CLAVE_LOCAL);
    return t ? limpiar(JSON.parse(t)) : PREFERENCIAS_POR_DEFECTO;
  } catch {
    return PREFERENCIAS_POR_DEFECTO;
  }
}

/** Solo se conservan las claves conocidas (descarta valores antiguos como escala_texto). */
function limpiar(p) {
  const r = {};
  Object.keys(PREFERENCIAS_POR_DEFECTO).forEach((k) => { r[k] = p?.[k] ?? PREFERENCIAS_POR_DEFECTO[k]; });
  return r;
}

/** Aplica las clases de contraste y foco al elemento <html>. */
function aplicarEnDocumento(p) {
  const html = document.documentElement;
  html.classList.toggle('alto-contraste', Boolean(p.alto_contraste));
  html.classList.toggle('foco-reforzado', Boolean(p.foco_reforzado));
}

export function PreferencesProvider({ children }) {
  const { usuario } = useAuth();
  const [preferencias, setPreferencias] = useState(leerLocal);
  const [tamanoTexto, setTamanoTextoEstado] = useState(leerTamano);
  const actuales = useRef(preferencias);
  actuales.current = preferencias;

  // Tamaño del texto: se aplica al elemento <html> y se recuerda en este equipo
  useEffect(() => {
    document.documentElement.style.fontSize = tamanoTexto === 100 ? '' : `${tamanoTexto}%`;
    try { localStorage.setItem(CLAVE_TEXTO, String(tamanoTexto)); } catch { /* sin almacenamiento */ }
  }, [tamanoTexto]);
  // Últimas preferencias confirmadas por el servidor (para detectar cambios sin guardar)
  const [guardadas, setGuardadas] = useState(leerLocal);

  // Cargar preferencias del usuario autenticado
  useEffect(() => {
    if (!usuario) return;
    api.get('/preferencias')
      .then((p) => {
        const n = limpiar(p);
        setPreferencias(n);
        setGuardadas(n);
      })
      .catch(() => {});
  }, [usuario]);

  // Aplicar inmediatamente cada cambio
  useEffect(() => {
    aplicarEnDocumento(preferencias);
    try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(preferencias)); } catch { /* sin almacenamiento */ }
  }, [preferencias]);

  const guardar = useCallback(async (nuevas) => {
    const r = await api.put('/preferencias', nuevas);
    const n = limpiar(r.preferencias);
    setPreferencias(n);
    setGuardadas(n);
    return r;
  }, []);

  /**
   * Cambia una preferencia, la aplica al instante y la guarda en el perfil.
   * Si el servidor falla, se revierte. Devuelve el mensaje para el aviso.
   */
  const cambiarPreferencia = useCallback(async (clave, valor) => {
    const anteriores = actuales.current;
    const nuevas = { ...anteriores, [clave]: valor };
    actuales.current = nuevas;
    setPreferencias(nuevas);
    try {
      if (usuario) await guardar(nuevas);
      return `${NOMBRES[clave] || 'Preferencia'}: ${valor ? 'activado' : 'desactivado'}. Se guardó en su perfil.`;
    } catch (e) {
      setPreferencias(anteriores);
      throw e;
    }
  }, [guardar, usuario]);

  const setTamanoTexto = useCallback((v) => setTamanoTextoEstado(v), []);

  const valor = useMemo(
    () => ({ preferencias, setPreferencias, guardar, guardadas, cambiarPreferencia, tamanoTexto, setTamanoTexto }),
    [preferencias, guardar, guardadas, cambiarPreferencia, tamanoTexto, setTamanoTexto]
  );
  return <PreferencesContext.Provider value={valor}>{children}</PreferencesContext.Provider>;
}

export const usePreferencias = () => useContext(PreferencesContext);
