import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { BotonAccesibilidad } from './components/Accesibilidad';
import Login from './pages/Login';
import Recuperar from './pages/Recuperar';
import Restablecer from './pages/Restablecer';
import Usuarios from './pages/Usuarios';
import Dashboard from './pages/Dashboard';
import Productos from './pages/Productos';
import ProductoForm from './pages/ProductoForm';
import Inventario from './pages/Inventario';
import Promociones from './pages/Promociones';
import PromocionWizard from './pages/PromocionWizard';
import Reportes from './pages/Reportes';
import Preferencias from './pages/Preferencias';
import NoEncontrado from './pages/NoEncontrado';

function Protegida({ children }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <p className="cargando" role="status">Cargando…</p>;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  return children;
}

/** Muestra la página solo al rol indicado; a los demás les muestra un aviso claro. */
function SoloRol({ rol, children }) {
  const { usuario } = useAuth();
  if (usuario?.rol === rol) return children;
  return (
    <section className="tarjeta" aria-labelledby="titulo-sin-permiso">
      <h1 id="titulo-sin-permiso">Sin permiso</h1>
      <p>Esta sección es solo para el perfil {rol}. Si necesita acceso, comuníquese con el administrador del sistema.</p>
    </section>
  );
}

export default function App() {
  return (
    <>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/recuperar" element={<Recuperar />} />
      <Route path="/restablecer" element={<Restablecer />} />
      <Route element={<Protegida><Layout /></Protegida>}>
        <Route index element={<Dashboard />} />
        <Route path="productos" element={<Productos />} />
        <Route path="productos/nuevo" element={<ProductoForm />} />
        <Route path="productos/:id/editar" element={<ProductoForm />} />
        <Route path="inventario" element={<Inventario />} />
        <Route path="promociones" element={<Promociones />} />
        <Route path="promociones/nueva" element={<PromocionWizard />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="usuarios" element={<SoloRol rol="Administrador"><Usuarios /></SoloRol>} />
        <Route path="configuracion" element={<Preferencias />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
    <BotonAccesibilidad />
    </>
  );
}
