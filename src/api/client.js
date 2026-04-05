// src/api/client.js
// Cliente HTTP centralizado para comunicarse con el backend de Google Apps Script.
// Todas las peticiones son POST con body JSON { action, ...params }.
// La URL del Web App se configura en la variable de entorno VITE_GAS_URL.

var GAS_URL = import.meta.env.VITE_GAS_URL;

/**
 * Realiza una petición al backend de Apps Script.
 * @param {string} action  - Nombre de la acción a ejecutar (ej: "obtenerCursos").
 * @param {Object} params  - Parámetros adicionales para la acción.
 * @returns {Promise<any>} - Resuelve con data si success=true, rechaza con Error si no.
 */
export async function apiCall(action, params) {
  if (!GAS_URL) {
    throw new Error(
      "VITE_GAS_URL no está definida. Agrega la URL de tu Web App en el archivo .env"
    );
  }

  var body = Object.assign({ action: action }, params || {});

  var response = await fetch(GAS_URL, {
    method:  "POST",
    // Apps Script requiere text/plain para evitar el preflight CORS de OPTIONS
    headers: { "Content-Type": "text/plain" },
    body:    JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error("Error de red: " + response.status + " " + response.statusText);
  }

  var json = await response.json();

  if (!json.success) {
    throw new Error(json.error || "Error desconocido del servidor.");
  }

  return json.data;
}
