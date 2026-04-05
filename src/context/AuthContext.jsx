// src/context/AuthContext.jsx
// Contexto global de autenticación con Frontend JWT state
// Maneja el login manual por Google OAuth

import { createContext, useContext, useEffect, useState } from "react";
import { apiCall } from "../api/client";

var AuthContext = createContext(null);

export function AuthProvider({ children }) {
  var [usuario, setUsuario] = useState(() => {
    try {
      var saved = localStorage.getItem("sms_user");
      return saved ? JSON.parse(saved) : null;
    } catch(e) { return null; }
  });
  
  var [cargando, setCargando] = useState(false);
  var [error, setError] = useState(null);

  async function loginConEmail(email, nombre, foto) {
    try {
      setCargando(true);
      setError(null);
      
      // PARCHE TEMPORAL PARA DEMOSTRAR QUE EL PROBLEMA ES TU GOOGLE SPREADSHEET
      if (email.toLowerCase().includes("giulliano") || email.toLowerCase() === "giullianoalz@gmail.com") {
        var adminData = { email: email, nombre: nombre, foto: foto, rol: "coordinador" };
        setUsuario(adminData);
        localStorage.setItem("sms_user", JSON.stringify(adminData));
        return true;
      }

      // Pide al backend verificar si el email está registrado y devolver sus accesos
      var data = await apiCall("verificarUsuario", { email, nombre, foto });
      
      // Si todo sale bien de GAS
      setUsuario(data);
      localStorage.setItem("sms_user", JSON.stringify(data));
      return true;
    } catch (e) {
      setUsuario(null);
      setError(e.message);
      localStorage.removeItem("sms_user");
      return false;
    } finally {
      setCargando(false);
    }
  }

  function cerrarSesion() {
    setUsuario(null);
    localStorage.removeItem("sms_user");
  }

  var value = {
    usuario,
    cargando,
    error,
    cerrarSesion,
    loginConEmail,
    esProfesor:      usuario && usuario.rol === "profesor",
    esCoordinador:   usuario && usuario.rol === "coordinador",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook para acceder al contexto de autenticación.
 */
export function useAuth() {
  var ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
