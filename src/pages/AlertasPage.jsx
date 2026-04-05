import { useState, useEffect, useMemo } from "react";
import { apiCall } from "../api/client";

export default function AlertasPage() {
  const [alertas, setAlertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorBackend, setErrorBackend] = useState(null);
  const [tabAbierto, setTabAbierto] = useState("Activa"); 

  // Modal de acción
  const [alertaSeleccionada, setAlertaSeleccionada] = useState(null);
  const [comentarioAccion, setComentarioAccion] = useState("");
  const [resolviendo, setResolviendo] = useState(false);

  useEffect(() => {
    async function cargarAlertas() {
      try {
        setCargando(true);
        setErrorBackend(null);
        // Pedimos TODO a Google Sheets (no filtramos en backend por ahora, lo hacemos local para ser más rápidos)
        const dataNube = await apiCall("obtenerAlertas");
        
        // Formatear si Google sheets está vacío, mandará error o array vacío
        setAlertas(dataNube || []);
      } catch (err) {
         setErrorBackend(err.message);
      } finally {
        setCargando(false);
      }
    }
    cargarAlertas();
  }, []);

  // Filtrado de pestañas
  const alertasFiltradas = useMemo(() => {
     return alertas.filter(alerta => {
         // Asegurar que exista la key "estado", si no, la consideramos activa por defecto
         const estadoStr = alerta.estado ? alerta.estado.toString().trim() : "Activa";
         return estadoStr.toLowerCase() === tabAbierto.toLowerCase();
     });
  }, [alertas, tabAbierto]);


  // DICCIONARIO VISUAL DE LA ALERTA
  // Si tipo es "Académico", "Disciplina", etc. Le damos un icono visual.
  const estiloAlerta = (tipoStr) => {
     const t = tipoStr ? tipoStr.toString().toLowerCase() : "";
     if (t.includes('disciplina') || t.includes('falta')) return { icon: "🚨", color: "bg-rose-50 border-rose-200 text-rose-800", header: "bg-rose-500", text: "Falta Disciplinaria" };
     if (t.includes('ausen')) return { icon: "🏃", color: "bg-amber-50 border-amber-200 text-amber-800", header: "bg-amber-500", text: "Ausentismo Severo" };
     if (t.includes('acad') || t.includes('nota')) return { icon: "📉", color: "bg-blue-50 border-blue-200 text-blue-800", header: "bg-blue-500", text: "Rendimiento Académico" };
     // Genérico
     return { icon: "⚠️", color: "bg-gray-50 border-gray-200 text-gray-800", header: "bg-gray-500", text: tipoStr || "Aviso General" };
  };

  // Función para cerrar el caso (backend + frontend update)
  const procesarResolucion = async () => {
     if (!alertaSeleccionada) return;
     try {
       setResolviendo(true);
       
       // Llamada a Apps Script con la orden
       await apiCall("resolverAlerta", { 
           id_alerta: alertaSeleccionada.id_alerta,
           mensajeAdicional: comentarioAccion.trim()
       });

       // Mover alerta localmente a Resuelta para refrescar UI
       setAlertas(alertas.map(a => 
          a.id_alerta === alertaSeleccionada.id_alerta ? { ...a, estado: "Resuelta" } : a
       ));
       
       setAlertaSeleccionada(null);
       setComentarioAccion("");

     } catch (err) {
       alert("Error cerrando el caso: " + err.message);
     } finally {
       setResolviendo(false);
     }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 relative min-h-screen">
       
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative z-10 gap-6">
          <div>
            <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
               Centro de Alertas 
               <span className="flex h-3 w-3 relative">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
               </span>
            </h1>
            <p className="text-gray-500 font-medium mt-1">Radar disciplinario y académico reportado por docentes.</p>
          </div>

          <div className="bg-gray-100 p-1.5 rounded-2xl flex font-bold text-sm shadow-inner w-full md:w-auto">
            <button 
              onClick={() => setTabAbierto("Activa")}
              className={`flex-1 md:w-40 py-3 rounded-xl transition-all duration-300 ${tabAbierto === "Activa" ? "bg-white text-rose-600 shadow-sm border border-gray-200" : "text-gray-400 hover:text-gray-600"}`}
            >
               🔴 Pendientes
            </button>
            <button 
              onClick={() => setTabAbierto("Resuelta")}
              className={`flex-1 md:w-40 py-3 rounded-xl transition-all duration-300 ${tabAbierto === "Resuelta" ? "bg-white text-emerald-600 shadow-sm border border-gray-200" : "text-gray-400 hover:text-gray-600"}`}
            >
               ✅ Resueltas
            </button>
          </div>
       </div>

       {cargando && (
         <div className="flex flex-col items-center justify-center p-20 opacity-50">
           <div className="w-10 h-10 border-4 border-gray-300 border-t-rose-500 rounded-full animate-spin mb-4"></div>
           <p className="font-bold tracking-widest text-gray-500 text-sm">LEYENDO RADARES...</p>
         </div>
       )}

       {errorBackend && (
         <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700 shadow-sm">
           <p className="font-bold text-lg mb-2">Error de Sincronización</p>
           <p className="text-sm opacity-80">{errorBackend}</p>
         </div>
       )}

       {/* KANBAN / LISTA DE CARTAS DE EMERGENCIA */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 relative z-10">

         {(!cargando && alertasFiltradas.length === 0) && (
            <div className="col-span-full border-2 border-dashed border-gray-200 rounded-3xl p-16 text-center bg-gray-50/50">
               <span className="text-6xl grayscale opacity-30 block mb-4">📭</span>
               <h3 className="text-xl font-bold text-gray-500">Sin Alertas en el radar</h3>
               <p className="text-gray-400 mt-2">No hay novedades para esta categoría o no has insertado casos en la columna de Google Sheets.</p>
            </div>
         )}

         {alertasFiltradas.map((alerta, index) => {
            const look = estiloAlerta(alerta.tipo);
            return (
              <div key={alerta.id_alerta || index} className={`rounded-3xl border flex flex-col sm:flex-row overflow-hidden shadow-sm hover:shadow-md transition-shadow relative bg-white ${look.color}`}>
                 
                 {/* Borde Lateral Grueso para Impacto Visual */}
                 <div className={`w-3 sm:w-4 ${look.header} flex-shrink-0`}></div>
                 
                 <div className="p-6 flex-1 bg-white">
                    <div className="flex justify-between items-start mb-3">
                       <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase border border-current opacity-80 ${look.color.split(' ')[2]}`}>
                         {look.icon} {look.text}
                       </span>
                       <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md">ID: {alerta.id_alerta || "SYS"}</span>
                    </div>
                    
                    <h2 className="text-lg font-black text-gray-900 leading-tight mb-2 uppercase">
                      {alerta.estudiante_nombre || "Estudiante no identificado"}
                    </h2>
                    
                    <p className="text-sm text-gray-600 font-medium mb-5 bg-gray-50 p-4 rounded-xl italic border border-gray-100 shadow-inner">
                      "{alerta.descripcion || "Sin descripción redactada en la hoja de cálculo."}"
                    </p>
                    
                    <div className="flex items-center justify-between mt-auto">
                       <span className="text-xs font-bold text-gray-400 flex items-center gap-1">
                         📅 Reporte: {alerta.fecha ? new Date(alerta.fecha).toLocaleDateString() : "Sin fecha"}
                       </span>
                       
                       {tabAbierto === "Activa" && (
                          <button 
                             onClick={() => { setAlertaSeleccionada(alerta); setComentarioAccion(""); }}
                             className="text-sm font-bold bg-gray-900 text-white px-5 py-2.5 rounded-xl hover:bg-rose-500 hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-rose-200"
                          >
                             Tomar Acción
                          </button>
                       )}
                    </div>
                 </div>
              </div>
            );
         })}
       </div>

       {/* MODAL DE RESOLUCIÓN DE ALERTA  */}
       {alertaSeleccionada && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           {/* Fondo Oscuro / Blur */}
           <div 
              className={`absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity ${resolviendo && "pointer-events-none"}`}
              onClick={() => !resolviendo && setAlertaSeleccionada(null)}
           ></div>
           
           <div className="relative bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 sm:p-8 transform transition-all animate-in zoom-in-95 duration-200">
             
             {/* Icono Cabecera */}
             <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center text-3xl mb-5 shadow-sm">
                📢
             </div>

             <h2 className="text-2xl font-black text-gray-900 leading-tight mb-1">Cerrar Caso Disciplinario/Académico</h2>
             <p className="text-sm text-gray-500 font-medium mb-6">
                Estudiante: <strong className="text-gray-800">{alertaSeleccionada.estudiante_nombre}</strong>
             </p>

             {/* Campo de Comentarios Opcional */}
             <div className="mb-6">
                <label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                  Comentario Adicional Académico <span className="text-gray-400 font-normal lowercase">(Opcional)</span>
                </label>
                <textarea 
                  rows="3"
                  className="w-full bg-gray-50 border border-gray-200 text-gray-800 rounded-2xl p-4 font-medium focus:outline-none focus:ring-2 focus:ring-rose-500 transition-shadow resize-none"
                  placeholder="Ej: Favor acercarse a coordinación para firmar un acta de compromiso..."
                  value={comentarioAccion}
                  onChange={(e) => setComentarioAccion(e.target.value)}
                  disabled={resolviendo}
                ></textarea>
                <p className="text-xs text-gray-400 mt-2 font-medium">
                  Se enviará automáticamente un mensaje genérico al acudiente citándolo al colegio o notificándole la irregularidad.
                </p>
             </div>

             <div className="flex gap-3 mt-8">
               <button 
                 disabled={resolviendo}
                 onClick={() => setAlertaSeleccionada(null)}
                 className="flex-1 px-4 py-3 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
               >
                 Cancelar
               </button>
               <button 
                 disabled={resolviendo}
                 onClick={procesarResolucion}
                 className="flex-1 px-4 py-3 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 hover:shadow-lg transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
               >
                 {resolviendo ? (
                   <>
                     <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                     Enviando...
                   </>
                 ) : "Notificar y Cerrar"}
               </button>
             </div>
             
           </div>
         </div>
       )}

    </div>
  );
}
