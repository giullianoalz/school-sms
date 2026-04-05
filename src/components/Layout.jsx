// src/components/Layout.jsx
// Layout principal de la aplicación con sidebar de navegación y header.

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

var NAV_PROFESOR = [
  { to: "/dashboard",   label: "Inicio",      icon: "⊞" },
  { to: "/asistencia",  label: "Asistencia",  icon: "✓" },
  { to: "/notas",       label: "Notas",       icon: "★" },
];

var NAV_COORDINADOR = [
  { to: "/dashboard",   label: "Inicio",      icon: "⊞" },
  { to: "/asistencia",  label: "Asistencia",  icon: "✓" },
  { to: "/notas",       label: "Notas",       icon: "★" },
  { to: "/alertas",     label: "Alertas",     icon: "⚠" },
  { to: "/estudiantes", label: "Estudiantes", icon: "♟" },
  { to: "/cursos",      label: "Cursos",      icon: "⊟" },
];

export default function Layout({ children }) {
  var { usuario, cerrarSesion, esProfesor } = useAuth();
  var navigate = useNavigate();
  var navItems = esProfesor ? NAV_PROFESOR : NAV_COORDINADOR;

  function handleCerrarSesion() {
    cerrarSesion();
    navigate("/login");
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">

      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">

        {/* Logo */}
        <div className="px-6 py-5 border-b border-gray-100">
          <h1 className="text-lg font-bold text-primary-700">SMS Escolar</h1>
          <p className="text-xs text-gray-400 mt-0.5">Sistema de Gestión</p>
        </div>

        {/* Navegación */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(function (item) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={function ({ isActive }) {
                  return [
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary-50 text-primary-700"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  ].join(" ");
                }}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Usuario en el footer del sidebar */}
        <div className="px-4 py-4 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm flex-shrink-0">
              {usuario && usuario.nombre ? usuario.nombre.charAt(0).toUpperCase() : "?"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">
                {usuario ? usuario.nombre : ""}
              </p>
              <p className="text-xs text-gray-400 truncate">
                {usuario ? usuario.rol : ""}
              </p>
            </div>
          </div>
          <button
            onClick={handleCerrarSesion}
            className="w-full btn-secondary btn-sm"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido principal */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>

    </div>
  );
}
