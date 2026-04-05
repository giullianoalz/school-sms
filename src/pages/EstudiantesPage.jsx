import { useState, useEffect, useMemo } from "react";
import { apiCall } from "../api/client";

export default function EstudiantesPage() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorBackend, setErrorBackend] = useState(null);

  // Filtros
  const [busqueda, setBusqueda] = useState("");
  const [cursoFiltro, setCursoFiltro] = useState("Todos");
  
  // Modal de perfil
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(null);

  // Al montar, cargar datos reales de API
  useEffect(() => {
    async function cargarEstudiantes() {
      try {
        setCargando(true);
        setErrorBackend(null);
        const dataNube = await apiCall("obtenerEstudiantes");
        
        // Inyectamos datos estéticos calculados
        const dataConEstilo = dataNube.map(e => ({
          ...e,
          inicial: typeof e.nombre === 'string' && e.nombre.length > 0 ? e.nombre.charAt(0).toUpperCase() : "?",
        }));
        setEstudiantes(dataConEstilo);

      } catch (err) {
        setErrorBackend(err.message);
      } finally {
        setCargando(false);
      }
    }
    cargarEstudiantes();
  }, []);

  // Extraer la lista única de cursos matemáticamente para llenar el select
  const cursosDisponibles = useMemo(() => {
    const cursosSet = new Set();
    estudiantes.forEach(e => {
       if(e.curso) cursosSet.add(e.curso.toString().trim().toUpperCase());
    });
    return ["Todos", ...Array.from(cursosSet).sort()];
  }, [estudiantes]);

  // Aplicar Filtro Múltiple Combinado (Curso + Barra de Búsqueda)
  const estudiantesFiltrados = useMemo(() => {
    return estudiantes.filter(e => {
       const matcheaBusqueda = e.nombre && e.nombre.toLowerCase().includes(busqueda.toLowerCase());
       
       let matcheaCurso = true;
       if (cursoFiltro !== "Todos") {
           const cCurso = e.curso ? e.curso.toString().trim().toUpperCase() : "";
           matcheaCurso = (cCurso === cursoFiltro);
       }
       return matcheaBusqueda && matcheaCurso;
    });
  }, [estudiantes, busqueda, cursoFiltro]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative min-h-screen">
      
      {/* SPINNER DE CARGA GLOBAL */}
      {cargando && (
         <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-50 flex flex-col items-center pt-32 rounded-3xl">
             <div className="spinner w-12 h-12 border-indigo-500 border-4 border-t-transparent rounded-full animate-spin"></div>
             <p className="mt-4 text-indigo-700 font-bold tracking-widest text-sm animate-pulse">Sincronizando Base de Datos...</p>
         </div>
      )}

      {/* CABECERA: TÍTULO Y ESTADÍSTICAS EXPRESS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
        <div>
           <h1 className="text-4xl font-black text-gray-900 tracking-tight">Directorio Escolar</h1>
           <p className="text-gray-500 mt-1 font-medium">Búsqueda rápida de todos los estudiantes matriculados registrados en la base de datos central de Google Sheets.</p>
        </div>
        
        <div className="flex bg-white px-5 py-3 rounded-2xl shadow-sm border border-gray-100 items-center gap-3">
           <div className="text-indigo-600 font-black text-2xl">{estudiantes.length}</div>
           <div className="text-gray-500 text-xs font-bold uppercase tracking-widest leading-tight">Total<br/>Matriculados</div>
        </div>
      </div>

      {/* BARRA DE HERRAMIENTAS Y BUSCADOR (COMPONENTE NEOMORFISMO) */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-4 items-center">
         
         {/* Buscador de Texto */}
         <div className="relative w-full flex-1">
            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
               🔍
            </span>
            <input 
              type="text" 
              placeholder="Escribe el nombre de un estudiante..."
              className="w-full bg-gray-50 border border-gray-200 text-gray-800 rounded-xl pl-12 pr-4 py-3.5 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-gray-400"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
         </div>

         {/* Selector de Filtro Visual */}
         <div className="w-full sm:w-auto relative min-w-[200px]">
            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 font-bold text-sm">
               Filtro:
            </span>
            <select 
              value={cursoFiltro}
              onChange={(e) => setCursoFiltro(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 text-gray-800 rounded-xl pl-16 pr-4 py-3.5 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow appearance-none cursor-pointer"
            >
              {cursosDisponibles.map(c => <option key={c} value={c}>{c === "Todos" ? "Todos los Cursos" : `Curso ${c}`}</option>)}
            </select>
         </div>
      </div>

      {/* MANEJO DE ERROR BACKEND */}
      {errorBackend && (
        <div className="bg-rose-50 text-rose-700 p-4 rounded-xl border border-rose-200 font-semibold shadow-sm animate-pulse">
          🚨 Imposible conectarse al servidor: {errorBackend}
        </div>
      )}

      {/* GRILLA DE TARJETAS (CARDS) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        
        {estudiantesFiltrados.length === 0 && !cargando && !errorBackend && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-gray-400">
            <span className="text-6xl mb-4 opacity-50">🧭</span>
            <p className="font-semibold text-lg">No encontramos coincidencias.</p>
            <p className="text-sm">Prueba borrando el texto de búsqueda o cambiando el curso.</p>
          </div>
        )}

        {estudiantesFiltrados.map((estudiante, idx) => (
          <div 
            key={estudiante.id || idx} 
            className="group bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
          >
             {/* Burbuja decorativa fondo hover */}
             <div className="absolute -right-8 -top-8 w-32 h-32 bg-indigo-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>

             <div className="flex items-start gap-4 relative z-10">
                {/* Avatar Vibrante */}
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md flex items-center justify-center text-xl font-bold flex-shrink-0">
                  {estudiante.inicial}
                </div>
                
                <div className="min-w-0 pr-2 pb-2">
                  <h3 className="font-ex font-bold text-gray-900 group-hover:text-indigo-700 transition-colors truncate">
                    {estudiante.nombre}
                  </h3>
                  
                  <div className="flex flex-col gap-1 mt-2">
                     <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-600 w-max shadow-sm">
                       🏫 {estudiante.curso || "No asignado"}
                     </span>
                     <span className="text-xs font-medium text-gray-400 pl-1">
                       Matricula N°: {estudiante.id || "N/A"}
                     </span>
                  </div>
                </div>
             </div>

             {/* Footer Card Acciones - Visual */}
             <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-between text-sm opacity-60 group-hover:opacity-100 transition-opacity duration-300 relative z-10">
                <button 
                  onClick={() => setEstudianteSeleccionado(estudiante)}
                  className="font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                   👁️ Ver Perfil
                </button>
             </div>
          </div>
        ))}
      </div>

      {/* MODAL DE PERFIL (GLASSMORPHISM) */}
      {estudianteSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
             className="absolute inset-0 bg-gray-900/40 backdrop-blur-md transition-opacity" 
             onClick={() => setEstudianteSeleccionado(null)}
          ></div>
          
          <div className="relative bg-white rounded-[2rem] w-full max-w-md shadow-2xl p-8 transform transition-all animate-in fade-in duration-200">
            {/* Botón cerrar */}
            <button 
              onClick={() => setEstudianteSeleccionado(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>

            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg flex items-center justify-center text-4xl font-bold mb-4">
                {estudianteSeleccionado.inicial}
              </div>
              <h2 className="text-2xl font-black text-gray-900 text-center">{estudianteSeleccionado.nombre}</h2>
              <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-bold shadow-sm">
                🏫 {estudianteSeleccionado.curso || "Sin asignar"}
              </span>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex flex-col gap-1">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Contacto de Emergencia</span>
                <p className="font-semibold text-gray-800 text-sm truncate">
                  Representante Primario
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <a 
                  href={`tel:${estudianteSeleccionado.telefono_padre || ""}`}
                  className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 rounded-2xl p-4 flex flex-col items-center gap-2 transition-colors group"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">📱</span>
                  <span className="text-emerald-700 font-bold text-sm">Llamar</span>
                </a>

                <a 
                  href={`mailto:${estudianteSeleccionado.correo_acudiente || ""}`}
                  className="bg-blue-50 hover:bg-blue-100 border border-blue-100 rounded-2xl p-4 flex flex-col items-center gap-2 transition-colors group"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">✉️</span>
                  <span className="text-blue-700 font-bold text-sm">Correo</span>
                </a>
              </div>
            </div>
            
            <p className="text-center text-xs text-gray-300 mt-6 font-medium">MATRÍCULA: {estudianteSeleccionado.id || "N/A"}</p>
          </div>
        </div>
      )}

    </div>
  );
}
