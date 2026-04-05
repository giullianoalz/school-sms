// src/pages/DashboardPage.jsx
// Panel principal con resumen según el rol del usuario.

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiCall } from "../api/client";

export default function DashboardPage() {
  var { usuario, esCoordinador } = useAuth();
  var [stats, setStats]         = useState(null);
  var [cargando, setCargando]   = useState(true);

  useEffect(function () {
    cargarStats();
  }, []);

  async function cargarStats() {
    try {
      setCargando(true);
      var cursos      = await apiCall("obtenerCursos");
      var estudiantes = await apiCall("obtenerEstudiantes");
      var alertas     = await apiCall("obtenerAlertas", { estado: "Pendiente" });

      setStats({
        cursos:             cursos.length,
        estudiantes:        estudiantes.length,
        alertasPendientes:  alertas.length,
      });
    } catch (e) {
      console.error("Error cargando stats:", e);
    } finally {
      setCargando(false);
    }
  }

  var tarjetas = [
    {
      label: "Cursos activos",
      valor: stats ? stats.cursos : "-",
      icon:  "⊟",
      color: "bg-primary-50 text-primary-700",
    },
    {
      label: "Estudiantes",
      valor: stats ? stats.estudiantes : "-",
      icon:  "♟",
      color: "bg-success-50 text-success-600",
    },
    {
      label: "Alertas pendientes",
      valor: stats ? stats.alertasPendientes : "-",
      icon:  "⚠",
      color: "bg-warning-50 text-warning-600",
    },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto">

      {/* Bienvenida */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          Bienvenido, {usuario ? usuario.nombre : ""}
        </h2>
        <p className="text-gray-500 mt-1 text-sm capitalize">
          {usuario ? usuario.rol : ""} · {new Date().toLocaleDateString("es-CO", {
            weekday: "long", year: "numeric", month: "long", day: "numeric"
          })}
        </p>
      </div>

      {/* Tarjetas de resumen */}
      {cargando ? (
        <div className="flex items-center gap-3 text-gray-400">
          <div className="spinner w-5 h-5" />
          <span className="text-sm">Cargando información...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {tarjetas.map(function (t) {
            return (
              <div key={t.label} className="card p-5">
                <div className={"w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-3 " + t.color}>
                  {t.icon}
                </div>
                <p className="text-2xl font-bold text-gray-900">{t.valor}</p>
                <p className="text-sm text-gray-500 mt-0.5">{t.label}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Accesos rápidos según rol */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-gray-800">Accesos rápidos</h3>
        </div>
        <div className="card-body">
          {esCoordinador ? (
            <div className="grid grid-cols-2 gap-3">
              <a href="/alertas"     className="btn-secondary justify-start gap-3 py-3">⚠ Ver alertas pendientes</a>
              <a href="/estudiantes" className="btn-secondary justify-start gap-3 py-3">♟ Ver estudiantes</a>
              <a href="/cursos"      className="btn-secondary justify-start gap-3 py-3">⊟ Ver cursos</a>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <a href="/asistencia"  className="btn-secondary justify-start gap-3 py-3">✓ Registrar asistencia</a>
              <a href="/notas"       className="btn-secondary justify-start gap-3 py-3">★ Registrar notas</a>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
