// src/App.jsx
// Router principal de la aplicación.

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import LoginPage        from "./pages/LoginPage";
import DashboardPage    from "./pages/DashboardPage";
import NoAutorizadoPage from "./pages/NoAutorizadoPage";

// Páginas de profesor (se construyen en el siguiente módulo)
import AsistenciaPage   from "./pages/AsistenciaPage";
import NotasPage        from "./pages/NotasPage";

// Páginas de coordinador
import AlertasPage      from "./pages/AlertasPage";
import EstudiantesPage  from "./pages/EstudiantesPage";
import CursosPage       from "./pages/CursosPage";

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <Routes>

          {/* Ruta raíz → redirige al dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Login — pública */}
          <Route path="/login" element={<LoginPage />} />

          {/* Sin permiso */}
          <Route path="/no-autorizado" element={<NoAutorizadoPage />} />

          {/* Rutas protegidas — cualquier usuario autenticado */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Layout><DashboardPage /></Layout>
            </ProtectedRoute>
          } />

          {/* Rutas de profesor */}
          <Route path="/asistencia" element={
            <ProtectedRoute roles={["profesor", "coordinador"]}>
              <Layout><AsistenciaPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/notas" element={
            <ProtectedRoute roles={["profesor", "coordinador"]}>
              <Layout><NotasPage /></Layout>
            </ProtectedRoute>
          } />

          {/* Rutas de coordinador */}
          <Route path="/alertas" element={
            <ProtectedRoute roles={["coordinador"]}>
              <Layout><AlertasPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/estudiantes" element={
            <ProtectedRoute roles={["coordinador"]}>
              <Layout><EstudiantesPage /></Layout>
            </ProtectedRoute>
          } />
          <Route path="/cursos" element={
            <ProtectedRoute roles={["coordinador"]}>
              <Layout><CursosPage /></Layout>
            </ProtectedRoute>
          } />

          {/* Cualquier otra ruta → dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
