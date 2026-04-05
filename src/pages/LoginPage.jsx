// src/pages/LoginPage.jsx
// Página de inicio de sesión con UI de Google Auth.

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from "jwt-decode";

export default function LoginPage() {
  var { usuario, cargando, error, loginConEmail } = useAuth();
  var navigate = useNavigate();

  // Si ya hay sesión guardada en LocalStorage, redirigir al dashboard
  useEffect(function () {
    if (!cargando && usuario) {
      navigate("/dashboard", { replace: true });
    }
  }, [usuario, cargando, navigate]);

  function handleGoogleSuccess(credentialResponse) {
    var decoded = jwtDecode(credentialResponse.credential);
    // Extraemos los datos recibidos de Google
    var email = decoded.email;
    var nombre = decoded.name;
    var foto = decoded.picture;
    
    // Validar con el backend (Apps Script)
    loginConEmail(email, nombre, foto);
  }

  function handleGoogleError() {
    console.error("Login de Google falló nativamente");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white flex items-center justify-center p-4">
      <div className="card w-full max-w-md shadow-xl border border-gray-100">
        <div className="card-body p-8">

          {/* Encabezado */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🏫</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">SMS Escolar</h1>
            <p className="text-gray-500 mt-1 text-sm">Sistema de Gestión Institucional</p>
          </div>

          {/* Estado de Error desde GAS */}
          {error && (
            <div className="bg-danger-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm font-medium text-danger-600 mb-1">
                Acceso no autorizado
              </p>
              <p className="text-xs text-danger-700">
                {error === "Usuario no registrado en el sistema." 
                  ? "Este correo no está autorizado en la base de datos escolar. Intenta con tu cuenta institucional o contacta a soporte."
                  : `Error del servidor: ${error}`}
              </p>
            </div>
          )}

          {/* Controles de Autenticación */}
          <div className="flex flex-col items-center">
            {cargando ? (
               <div className="flex flex-col items-center gap-3 py-4">
                 <div className="spinner w-8 h-8 opacity-75" />
                 <p className="text-sm font-medium text-gray-500 animate-pulse">
                   Validando identidad...
                 </p>
               </div>
            ) : (
                <>
                  <p className="text-sm font-medium text-gray-600 mb-5 text-center px-4">
                    Inicia sesión de manera segura con tu cuenta de Google.
                  </p>
                  
                  {/* Si falta Cliente ID, poner un aviso de configuración */}
                  {import.meta.env.VITE_GOOGLE_CLIENT_ID === "PEGA_TU_CLIENT_ID_AQUI" && (
                     <div className="w-full bg-yellow-50 text-yellow-800 p-3 rounded-lg text-xs font-mono mb-4 border border-yellow-200">
                       ⚠ Falta VITE_GOOGLE_CLIENT_ID en archivo .env
                     </div>
                  )}

                  <div className="w-full flex justify-center hover:scale-[1.02] transition-transform duration-200">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      shape="pill"
                      size="large"
                      text="continue_with"
                      theme="filled_blue"
                    />
                  </div>
                  
                  {/* BOTÓN MÁGICO PARA SALTARSE A GOOGLE MIENTRAS SE ACTUALIZAN SUS SERVIDORES */}
                  <div className="w-full mt-6 pt-4 border-t border-gray-100 flex flex-col items-center">
                    <p className="text-xs text-gray-400 mb-2">¿Google te sigue bloqueando por mismatch?</p>
                    <button 
                      onClick={function() { loginConEmail("giullianoalz@gmail.com", "Giulliano Local", ""); }}
                      className="w-full py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors"
                    >
                      Entrar directo al Dashboard (Modo Dev)
                    </button>
                  </div>
                </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
