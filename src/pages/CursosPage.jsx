import { useState, useEffect, useMemo } from "react";
import { apiCall } from "../api/client";

export default function CursosPage() {
  const [cursos, setCursos] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  
  const [cargando, setCargando] = useState(true);
  const [errorBackend, setErrorBackend] = useState(null);
  
  const [busqueda, setBusqueda] = useState("");
  
  // Estado para el botón de pánico
  const [cancelandoCurso, setCancelandoCurso] = useState(null);
  const [mensajeExito, setMensajeExito] = useState(null);

  useEffect(() => {
    async function cargarDirectorioGlobal() {
      try {
        setCargando(true);
        setErrorBackend(null);

        const [respuestaCursos, respuestaEstudiantes] = await Promise.all([
          apiCall("obtenerCursos").catch(() => []), 
          apiCall("obtenerEstudiantes").catch(() => [])
        ]);

        setCursos(respuestaCursos || []);
        setEstudiantes(respuestaEstudiantes || []);

      } catch (err) {
        setErrorBackend("Error crítico de sistema: " + err.message);
      } finally {
        setCargando(false);
      }
    }
    cargarDirectorioGlobal();
  }, []);

  const masterDataCursos = useMemo(() => {
     return cursos.map(cursoObj => {
        const keyLocal = cursoObj.nombre ? cursoObj.nombre.toString().trim().toUpperCase() : "DESCONOCIDO";
        
        const alumnosPertencen = estudiantes.filter(e => {
            const curAlumno = e.curso ? e.curso.toString().trim().toUpperCase() : "";
            return curAlumno === keyLocal;
        });

        return {
           ...cursoObj,
           keyLocal: keyLocal,
           totalAlumnos: alumnosPertencen.length || 0,
        };
     });
  }, [cursos, estudiantes]);

  const cursosFiltrados = useMemo(() => {
     return masterDataCursos.filter(c => {
        const strVal = `${c.nombre || ""} Nivel ${c.nivel || ""} Coord ${c.coordinador_id || ""}`.toLowerCase();
        return strVal.includes(busqueda.toLowerCase().trim());
     });
  }, [masterDataCursos, busqueda]);

  // FUNCION DEL BOTON MASIVO
  const dispararCancelarClase = async (cursoObj) => {
     const claveCurso = cursoObj.keyLocal;
     if(!window.confirm(`⚠️ ESTO ES PERMANENTE ⚠️\n\n¿Estás seguro que deseas enviar inmediatamente un correo electrónico masivo a los ${cursoObj.totalAlumnos} alumnos del curso ${claveCurso} cancelando la clase?`)) {
        return;
     }

     try {
       setCancelandoCurso(claveCurso);
       setMensajeExito(null);
       setErrorBackend(null);

       const datosDevueltos = await apiCall("cancelarClase", { curso: claveCurso });
       
       setMensajeExito(`✅ ¡Alerta roja ejecutada! Se enviaron formalmente ${datosDevueltos.correosGenerados} correos a los padres del curso ${claveCurso}.`);
       setTimeout(() => setMensajeExito(null), 6000);
     } catch(err) {
        setErrorBackend("Fallo al disparar alarmas masivas: " + err.message);
     } finally {
       setCancelandoCurso(null);
     }
  };


  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 relative min-h-screen">
      
      {cargando && (
         <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-50 flex flex-col items-center pt-40 rounded-3xl">
             <div className="relative w-20 h-20">
                <div className="absolute inset-0 border-t-4 border-indigo-500 border-solid rounded-full animate-spin"></div>
                <div className="absolute inset-2 border-b-4 border-rose-500 border-solid rounded-full animate-spin flex items-center justify-center font-black text-xs">API</div>
             </div>
             <p className="mt-6 text-gray-800 font-black tracking-widest text-sm uppercase">Ensamblando Mapa Escolar...</p>
         </div>
      )}

      {mensajeExito && (
        <div className="bg-emerald-50 text-emerald-800 p-6 rounded-2xl border border-emerald-200 font-black shadow-lg shadow-emerald-500/20 text-center animate-bounce">
          {mensajeExito}
        </div>
      )}

      <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-black rounded-3xl p-8 lg:p-12 shadow-2xl relative overflow-hidden mb-10 text-white">
         <div className="absolute top-[-30%] right-[-10%] w-96 h-96 bg-primary-600 blur-[100px] rounded-full opacity-30 pointer-events-none" />
         
         <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="flex-1 text-center md:text-left">
               <h1 className="text-4xl md:text-5xl font-black tracking-tight drop-shadow-sm">Panel de Cursos</h1>
               <p className="text-gray-300 mt-3 font-medium text-lg leading-relaxed max-w-xl">Supervisa y coordina los salones maestros. El motor intercepta los datos y cruza la métrica de ocupación viva.</p>
            </div>

            <div className="flex gap-4">
               <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10 text-center w-36">
                  <div className="text-3xl font-black mb-1">{cursos.length}</div>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Aulas</div>
               </div>
               <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10 text-center w-36">
                  <div className="text-3xl font-black mb-1 text-indigo-400">{estudiantes.length}</div>
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Matrículas</div>
               </div>
            </div>
         </div>
      </div>

      <div className="relative w-full md:w-1/2 mb-6">
         <input 
           type="text" 
           placeholder="🔎 Filtrar aula por código o nivel..."
           className="w-full bg-white border border-gray-200 shadow-sm text-gray-800 rounded-2xl px-6 py-4 font-semibold text-lg focus:outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all placeholder:text-gray-300"
           value={busqueda}
           onChange={(e) => setBusqueda(e.target.value)}
         />
      </div>

      {errorBackend && (
        <div className="bg-rose-50 text-rose-700 p-6 rounded-2xl border border-rose-200 font-bold shadow-sm shadow-rose-200">
          ⚠️ {errorBackend}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 relative z-10">
         
         {(!cargando && cursosFiltrados.length === 0) && (
            <div className="col-span-full border-2 border-dashed border-gray-300 rounded-3xl p-16 text-center">
               <span className="text-6xl grayscale opacity-30 block mb-4">📂</span>
               <h3 className="text-2xl font-black text-gray-400">Directorio de Aulas Vacío</h3>
            </div>
         )}

         {cursosFiltrados.map((curso, index) => {
            const isCancelando = cancelandoCurso === curso.keyLocal;
            return(
            <div 
               key={index}
               className="bg-white rounded-[2rem] border border-gray-100 p-1 flex flex-col shadow-sm hover:shadow-2xl hover:scale-[1.03] transition-all duration-300 group "
            >
               <div className="h-28 rounded-[1.8rem] bg-gradient-to-br from-indigo-50 to-purple-50 p-6 flex justify-between items-start relative overflow-hidden">
                  <div className="absolute right-[-10%] top-[-10%] opacity-20 text-8xl grayscale transform rotate-12 pointer-events-none">🏫</div>
                  
                  <div className="relative z-10">
                     <span className="bg-white text-indigo-700 px-3 py-1.5 rounded-xl font-black tracking-widest text-sm shadow-sm border border-indigo-100 inline-block mb-2">
                        CURSO {curso.keyLocal}
                     </span>
                     <h2 className="text-xl font-black text-gray-900 tracking-tight leading-tight uppercase">
                        {curso.nivel ? `Nivel ${curso.nivel}` : "Nivel S/N"}
                     </h2>
                  </div>
               </div>

               <div className="p-6 pt-5 bg-white flex flex-col gap-4 relative">
                  
                  <div className="absolute right-6 -top-5 flex flex-col items-center justify-center w-14 h-14 bg-gray-900 border-4 border-white text-white rounded-2xl shadow-md group-hover:bg-indigo-600 transition-colors">
                     <span className="text-xl font-black">{curso.totalAlumnos}</span>
                     <span className="text-[0.6rem] font-bold uppercase tracking-wider -mt-1 opacity-80">Alum.</span>
                  </div>

                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-xl shadow-inner text-gray-500">👨‍🏫</div>
                     <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Coordinador ID</p>
                        <p className="font-bold text-gray-800">{curso.coordinador_id ? `#${curso.coordinador_id}` : "Sin Asignar"}</p>
                     </div>
                  </div>

               </div>
               
               {/* BOTÓN DE PÁNICO ZONA PELIGROSA */}
               <div className="p-3 bg-rose-50 border-t border-rose-100 mt-auto rounded-b-[2rem]">
                  <button 
                     onClick={() => dispararCancelarClase(curso)}
                     disabled={isCancelando || curso.totalAlumnos === 0}
                     className={`w-full py-3 px-4 rounded-xl font-black text-sm transition-all focus:ring-4 focus:ring-rose-200 uppercase tracking-wider
                        ${isCancelando 
                           ? "bg-rose-300 text-rose-800 cursor-wait animate-pulse" 
                           : (curso.totalAlumnos === 0 
                              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                              : "bg-rose-600 hover:bg-rose-700 text-white shadow-md hover:shadow-rose-400"
                              )
                        }`}
                  >
                     {isCancelando ? "Enviando masivo..." : (curso.totalAlumnos === 0 ? "Aula sin alumnos" : "🚨 Cancelar Clase Masivo")}
                  </button>
               </div>

            </div>
          )})}
      </div>

    </div>
  );
}
