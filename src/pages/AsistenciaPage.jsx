import { useState, useEffect, useMemo } from "react";
import { apiCall } from "../api/client";

export default function AsistenciaPage() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorBackend, setErrorBackend] = useState(null);
  const [cursoActual, setCursoActual] = useState("10A"); // Default initial state
  const [guardado, setGuardado] = useState(false);
  const [guardandoNube, setGuardandoNube] = useState(false);

  // 1. CARGAR DATOS DESDE GOOGLE SHEETS
  useEffect(() => {
    async function cargarEstudiantes() {
      try {
        setCargando(true);
        setErrorBackend(null);
        // Pedimos TODOS los estudiantes a Google Sheets
        const dataNube = await apiCall("obtenerEstudiantes");
        
        // Retoque: A cada uno le inyectamos su propiedad de estado inicial null
        const preparados = dataNube.map(e => ({
          ...e,
          avatar: typeof e.nombre === 'string' ? e.nombre.charAt(0).toUpperCase() : "?",
          estado: null
        }));
        
        setEstudiantes(preparados);
      } catch (err) {
        setErrorBackend(err.message);
      } finally {
        setCargando(false);
      }
    }
    cargarEstudiantes();
  }, []);

  // 2. FILTRAR ESTUDIANTES POR EL CURSO SELECCIONADO
  const estudiantesDelCurso = useMemo(() => {
    // Si en Excel vienen en minúsculas, arreglar el filtro
    return estudiantes.filter(e => {
       const cur = e.curso ? e.curso.toString().trim().toUpperCase() : "";
       return cur === cursoActual.toUpperCase();
    });
  }, [estudiantes, cursoActual]);

  // 3. CALCULAR ESTADISTICAS
  const stats = useMemo(() => {
    let pre = 0; let aus = 0; let tar = 0;
    estudiantesDelCurso.forEach(e => {
      if (e.estado === "presente") pre++;
      if (e.estado === "ausente") aus++;
      if (e.estado === "tarde") tar++;
    });
    return {
      total: estudiantesDelCurso.length,
      presentes: pre,
      ausentes: aus,
      tarde: tar,
      faltantes: estudiantesDelCurso.length - (pre + aus + tar)
    };
  }, [estudiantesDelCurso]);

  // 4. LOGICA PARA MARCAR ASISTENCIA LOCALMENTE
  const marcarAsistencia = (id, nuevoEstado) => {
    setEstudiantes(estudiantes.map(e => 
      e.id === id ? { ...e, estado: nuevoEstado } : e
    ));
    setGuardado(false); 
  };

  // 5. ENVIAR A GOOGLE SHEETS PARA GUARDAR DEFINITIVAMENTE
  const guardarPlanillaFinal = async () => {
    // Evitar multiples clics
    if (guardandoNube) return;

    if (stats.faltantes > 0) {
      alert("Aún faltan estudiantes por marcar.");
      return;
    }

    try {
      setGuardandoNube(true);
      
      // Empaquetamos la lista lista de estudiantes que tienen estado en este curso
      const payload = estudiantesDelCurso.map(e => ({
         fecha: new Date().toLocaleDateString('es-ES'),
         curso: cursoActual,
         estudiante_id: e.id,
         nombre: e.nombre,
         estado: e.estado
      }));

      // Mandar a Google Apps Script
      await apiCall("guardarAsistencia", {
        registros: payload
      });

      // Efecto visual de exito
      setGuardado(true);
      setTimeout(() => setGuardado(false), 5000);
      
    } catch (err) {
      alert("Fallo al guardar en la nube: " + err.message);
    } finally {
      setGuardandoNube(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 relative">
      
      {/* MODO CARGA (SKELETON) */}
      {cargando && (
         <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center rounded-3xl min-h-[500px]">
             <div className="spinner w-12 h-12 border-primary-500 border-4 border-t-transparent rounded-full animate-spin"></div>
             <p className="mt-4 text-primary-700 font-bold tracking-widest text-sm animate-pulse">
               SINCRONIZANDO CON GOOGLE SHEETS...
             </p>
         </div>
      )}

      {/* HEADER PREMIUM */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        {/* Adorno brillante sutil de UI */}
        <div className="absolute top-[-50%] left-[-10%] w-64 h-64 bg-primary-100 blur-[80px] rounded-full opacity-50 pointer-events-none" />
        
        <div className="z-10 relative">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Registro de Asistencia</h1>
          <p className="text-gray-500 mt-2 font-medium flex items-center gap-2">
            <span>📅 {new Date().toLocaleDateString('es-ES', { weekday:"long", month:"long", day:"numeric"})}</span>
          </p>
        </div>

        <div className="flex gap-4 w-full md:w-auto z-10 relative">
          <select 
            value={cursoActual}
            onChange={(e) => setCursoActual(e.target.value)}
            disabled={cargando || guardandoNube}
            className="flex-1 md:w-48 bg-gray-50 border border-gray-200 text-gray-800 rounded-xl px-4 py-3 font-semibold focus:outline-none focus:ring-2 focus:ring-primary-500 transition-shadow appearance-none disabled:opacity-50"
          >
            <option value="10A">Décimo A (10A)</option>
            <option value="11A">Undécimo A (11A)</option>
            <option value="11B">Undécimo B (11B)</option>
          </select>
        </div>
      </div>

      {/* ERROR DE BACKEND */}
      {errorBackend && (
        <div className="bg-rose-50 text-rose-700 p-4 rounded-xl border border-rose-200 font-medium">
          🚨 ¡Ups! Error en la conexión: {errorBackend}
          <p className="text-xs mt-1 text-rose-500">¿Tienes creadas todas las columnas requeridas en la pestaña "Estudiantes" del Google Sheets?</p>
        </div>
      )}

      {/* DASHBOARD DE STATS RAPIDAS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard titulo="Total Clase" valor={stats.total} color="bg-gray-100 text-gray-700" />
        <StatCard titulo="Presentes" valor={stats.presentes} color="bg-emerald-100 text-emerald-800" subtitulo="✅" />
        <StatCard titulo="Ausentes" valor={stats.ausentes} color="bg-rose-100 text-rose-800" subtitulo="❌" />
        <StatCard titulo="Tarde" valor={stats.tarde} color="bg-amber-100 text-amber-800" subtitulo="⏱" />
      </div>

      {/* LISTA INTERACTIVA DE ESTUDIANTES */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
           <h3 className="font-bold text-gray-700 tracking-tight">Nómina {cursoActual}</h3>
           <span className="text-sm font-medium px-3 py-1 bg-white rounded-full text-gray-500 border border-gray-200 shadow-sm">
             Faltan {stats.faltantes}
           </span>
        </div>

        <div className="divide-y divide-gray-50">
          {estudiantesDelCurso.length === 0 && !cargando && !errorBackend && (
             <div className="p-8 text-center text-gray-400 font-medium">
               No hay estudiantes listados para este curso en tu Excel.
             </div>
          )}

          {estudiantesDelCurso.map(estudiante => (
            <div key={estudiante.id} className="p-4 md:px-6 md:py-5 flex flex-col md:flex-row items-center justify-between gap-4 hover:bg-gray-50 transition-colors group">
              
              <div className="flex items-center gap-4 w-full md:w-auto">
                <div className={`w-12 h-12 flex items-center justify-center rounded-2xl font-bold text-lg shadow-sm transition-all
                  ${estudiante.estado === 'presente' ? 'bg-emerald-500 text-white' : 
                    estudiante.estado === 'ausente' ? 'bg-rose-500 text-white' :
                    estudiante.estado === 'tarde' ? 'bg-amber-500 text-white' : 'bg-primary-100 text-primary-700'}
                `}>
                  {estudiante.avatar}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">{estudiante.nombre}</p>
                  <p className="text-xs text-gray-400 font-medium tracking-wide bg-white border border-gray-200 rounded-md px-2 py-0.5 inline-block mt-1 shadow-sm">
                    ID: {estudiante.id} | Rol: Alumno
                  </p>
                </div>
              </div>

              {/* BOTONES DE ASISTENCIA */}
              <div className="flex bg-gray-100 p-1 rounded-2xl shadow-inner w-full md:w-auto mt-2 md:mt-0">
                 <button 
                   onClick={() => marcarAsistencia(estudiante.id, "presente")}
                   className={`flex-1 md:w-28 py-2 md:py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ease-out flex items-center justify-center gap-2
                     ${estudiante.estado === "presente" ? "bg-emerald-500 text-white shadow-md transform scale-100" : "text-gray-500 hover:bg-gray-200 hover:text-gray-700 scale-95 hover:scale-100"}
                   `}
                 >
                   {estudiante.estado === "presente" ? "✅" : ""} Presente
                 </button>
                 <button 
                   onClick={() => marcarAsistencia(estudiante.id, "tarde")}
                   className={`flex-1 md:w-28 py-2 md:py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ease-out flex items-center justify-center gap-2
                     ${estudiante.estado === "tarde" ? "bg-amber-500 text-white shadow-md transform scale-100" : "text-gray-500 hover:bg-gray-200 hover:text-gray-700 scale-95 hover:scale-100"}
                   `}
                 >
                   {estudiante.estado === "tarde" ? "⏱" : ""} Tarde
                 </button>
                 <button 
                   onClick={() => marcarAsistencia(estudiante.id, "ausente")}
                   className={`flex-1 md:w-28 py-2 md:py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ease-out flex items-center justify-center gap-2
                     ${estudiante.estado === "ausente" ? "bg-rose-500 text-white shadow-md transform scale-100" : "text-gray-500 hover:bg-gray-200 hover:text-gray-700 scale-95 hover:scale-100"}
                   `}
                 >
                   {estudiante.estado === "ausente" ? "❌" : ""} Ausente
                 </button>
              </div>

            </div>
          ))}
        </div>
      </div>

      {/* BARRA DE ACCION FLOTANTE INFERIOR */}
      <div className="fixed bottom-6 right-6 md:right-10 flex flex-col items-end z-50">
        
        {/* Mensaje de exito verde brillante */}
        {guardado && (
          <div className="bg-emerald-500 text-white px-6 py-3 rounded-2xl mb-3 shadow-lg shadow-emerald-200 flex items-center gap-3 font-semibold animate-bounce border border-emerald-400">
            ✅ ¡Plantilla Registrada en Google Sheets!
          </div>
        )}

        <button 
          onClick={guardarPlanillaFinal}
          disabled={stats.faltantes > 0 || guardandoNube || guardado}
          className={`px-8 py-4 rounded-3xl font-bold text-lg shadow-2xl transition-all flex items-center gap-3
            ${(stats.faltantes > 0 || guardado || guardandoNube) 
              ? "bg-gray-200 text-gray-400 cursor-not-allowed border-2 border-transparent" 
              : "bg-gradient-to-r from-primary-600 to-indigo-600 text-white hover:shadow-primary-400 hover:scale-[1.02] active:scale-95 border border-primary-500/30"}
          `}
        >
           {guardandoNube 
             ? "⏳ Conectando con Nube..." 
             : stats.faltantes > 0 
                ? `Te faltan marcar (${stats.faltantes})` 
                : '☁️ Enviar a Google Sheets'}
        </button>
      </div>

    </div>
  );
}

// Mini-componente de Estadística (reutilizado)
function StatCard({ titulo, valor, color, subtitulo = "" }) {
  return (
    <div className={`p-5 rounded-3xl flex flex-col justify-center border border-transparent shadow-sm transition-transform hover:scale-105 duration-300 cursor-default ${color}`}>
        <span className="opacity-90 text-xs font-bold uppercase tracking-widest mb-2 flex items-center justify-between mix-blend-multiply">
          <span>{titulo}</span> 
          <span className="text-lg opacity-80">{subtitulo}</span>
        </span>
        <span className="text-5xl font-black tracking-tighter drop-shadow-sm">{valor}</span>
    </div>
  );
}
