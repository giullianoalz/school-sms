// src/components/ProtectedRoute.jsx
// Protege rutas verificando autenticación y rol del usuario.

import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * @param {string[]} roles - Roles permitidos. Si está vacío, cualquier usuario autenticado pasa.
 */
export default function ProtectedRoute({ children, roles }) {
  var { usuario, cargando } = useAuth();

  // Mientras verifica la sesión, muestra pantalla de carga
  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="spinner w-10 h-10" />
          <p className="text-sm text-gray-500">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  // Sin usuario → redirige al login
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  // Con restricción de roles → verifica que el rol coincida
  if (roles && roles.length > 0 && !roles.includes(usuario.rol)) {
    return <Navigate to="/no-autorizado" replace />;
  }

  return children;
}
