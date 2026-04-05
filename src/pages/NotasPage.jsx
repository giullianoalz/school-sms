import { useState, useEffect, useMemo } from "react";
import { apiCall } from "../api/client";

// MOCKS LOCALES (ESTÁNDAR)
const CURSOS = ["10A", "11A", "11B"];
const ASIGNATURAS = [
  "Matemáticas", 
  "Ciencias", 
  "Historia", 
  "Lenguaje", 
  "Inglés", 
  "Educación Física", 
  "Arte"
];
const PERIODOS = ["Q1 (Primer Quimestre)", "Q2 (Segundo Quimestre)"];

export default function NotasPage() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorBackend, setErrorBackend] = useState(null);
  
  // PARÁMETROS DE LA EVALUACIÓN
  const [cursoActual, setCursoActual] = useState(CURSOS[0]);
  const [asignaturaActual, setAsignaturaActual] = useState(ASIGNATURAS[0]);
  const [periodoActual, setPeriodoActual] = useState(PERIODOS[0]);
  const [nombreActividad, setNombreActividad] = useState("");
  
  // ESTADOS DE GUARDADO
  const [guardado, setGuardado] = useState(false);
  const [guardandoNube, setGuardandoNube] = useState(false);

  // 1. CARGA DESDE LA API
  useEffect(() => {
    async function cargarEstudiantes() {
      try {
        setCargando(true);
        setErrorBackend(null);
        const dataNube = await apiCall("obtenerEstudiantes");
        
        const preparados = dataNube.map(e => ({
          ...e,
          avatar: typeof e.nombre === 'string' && e.nombre.length > 0 ? e.nombre.charAt(0).toUpperCase() : "?",
          calificacion: "" // Arranca en blanco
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

  // 2. FILTRAR POR CURSO
  const estudiantesDelCurso = useMemo(() => {
    return estudiantes.filter(e => {
       const cur = e.curso ? e.curso.toString().trim().toUpperCase() : "";
       return cur === cursoActual.toUpperCase();
    });
  }, [estudiantes, cursoActual]);

  // 3. STATS DE LA EVALUACIÓN Y SEMÁFORO
  const stats = useMemo(() => {
    let sumatoria = 0;
    let calificados = 0;
    let aprobados = 0;
    let reprobados = 0;

    estudiantesDelCurso.forEach(e => {
      const nota = parseFloat(e.calificacion);
      if (!isNaN(nota)) {
        sumatoria += nota;
        calificados++;
        if (nota >= 7) aprobados++; // Asumimos > 7 es pase
        else reprobados++;
      }
    });

    const promedioObj = calificados > 0 ? (sumatoria / calificados).toFixed(1) : "0.0";
    
    return {
      calificados,
      faltantes: estudiantesDelCurso.length - calificados,
      aprobados,
      reprobados,
      promedio: promedioObj
    };
  }, [estudiantesDelCurso]);

  // COLOR DEL SEMÁFORO INDIVIDUAL (ESCALA 0 A 10)
  const colorSemaforo = (notaStr) => {
    if (notaStr === "" || isNaN(parseFloat(notaStr))) return "border-gray-200 bg-gray-50 focus:border-primary-500";
    const nota = parseFloat(notaStr);
    
    if (nota >= 0 && nota <= 4.9) return "border-rose-400 bg-rose-50 text-rose-800 focus:border-rose-500 focus:ring-rose-200"; // ROJO (Reprobado Crítico)
    if (nota >= 5 && nota <= 6.9) return "border-amber-400 bg-amber-50 text-amber-800 focus:border-amber-500 focus:ring-amber-200"; // AMARILLO (Riesgo)
    if (nota >= 7 && nota <= 8.9) return "border-emerald-400 bg-emerald-50 text-emerald-800 focus:border-emerald-500 focus:ring-emerald-200"; // VERDE CLARO (Aprobado)
    if (nota >= 9 && nota <= 10) return "border-blue-400 bg-blue-50 text-blue-800 focus:border-blue-500 focus:ring-blue-200 shadow-sm shadow-blue-100"; // AZUL MAGNÍFICO (Excelente)
    
    return "border-gray-200 bg-white";
  };

  // COLOR PROMEDIO
  const colorPromedio = () => {
    const p = parseFloat(stats.promedio);
    if (p == 0) return "text-gray-400";
    if (p < 5) return "text-rose-500";
    if (p < 7) return "text-amber-500";
    if (p < 9) return "text-emerald-500";
    return "text-blue-500 text-shadow-sm";
  };

  // MANEJADOR DE NOTAS
  const handleNotaChange = (id, value) => {
    // Validamos solo numeros y formato logico de 0 a 10
    let valStr = value.replace(/[^0-9.]/g, ''); // solo acepta num o punto
    if (valStr.split('.').length > 2) valStr = valStr.replace(/\.+$/, "");
    
    let numerico = parseFloat(valStr);
    if (!isNaN(numerico) && numerico > 10) valStr = "10";
    if (!isNaN(numerico) && numerico < 0) valStr = "0";

    setEstudiantes(estudiantes.map(e => 
      e.id === id ? { ...e, calificacion: valStr } : e
    ));
    setGuardado(false);
  };

  // BOTÓN MÁGICO DE GUARDAR A LA NUBE
  const guardarPlanillaFinal = async () => {
    if (guardandoNube) return;

    if (stats.faltantes > 0) {
      alert("Aún hay estudiantes con calificación vacía. Llena todas las celdas.");
      return;
    }
    if (nombreActividad.trim() === "") {
      alert("Debes ponerle nombre a la actividad evaluada (Ej: Prueba Parcial).");
      return;
    }

    try {
      setGuardandoNube(true);
      
      const payload = estudiantesDelCurso.map(e => ({
         fecha: new Date().toLocaleDateString('es-ES'),
         curso: cursoActual,
         asignatura: asignaturaActual,
         actividad: nombreActividad.trim(),
         estudiante_id: e.id,
         nombre: e.nombre,
         calificacion: e.calificacion
      }));

      await apiCall("guardarNotas", { registros: payload });

      setGuardado(true);
      setTimeout(() => setGuardado(false), 5000);
      
    } catch (err) {
      alert("Fallo al enviar notas a la nube: " + err.message);
    } finally {
      setGuardandoNube(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 relative">
      
      {/* SKELETON LOADER */}
      {cargando && (
         <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center rounded-3xl min-h-[500px]">
             <div className="spinner w-12 h-12 border-primary-500 border-4 border-t-transparent rounded-full animate-spin"></div>
             <p className="mt-4 text-primary-700 font-bold tracking-widest text-sm animate-pulse">
               SINCRONIZANDO CON BASE DE DATOS...
             </p>
         </div>
      )}

      {/* HEADER DE EVALUACIÓN (CRITICO PARA UI PREMIUM) */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start lg:items-center gap-8 relative overflow-hidden">
        <div className="absolute top-[-20%] right-[-5%] w-72 h-72 bg-blue-100 blur-[80px] rounded-full opacity-50 pointer-events-none" />
        
        <div className="z-10 relative flex-1">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Registro de Calificaciones</h1>
          <p className="text-gray-500 mt-2 font-medium">Asienta notas de {0} a 10 con decimales.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full md:w-3/5 z-10 relative">
          
          <select value={cursoActual} onChange={(e) => setCursoActual(e.target.value)} disabled={cargando || guardandoNube}
            className="w-full bg-gray-50 border border-gray-200 text-gray-800 rounded-xl px-4 py-3 font-semibold focus:ring-2 focus:ring-primary-500 transition-shadow appearance-none disabled:opacity-50"
          >
            {CURSOS.map(c => <option key={c} value={c}>Curso {c}</option>)}
          </select>

          <select value={periodoActual} onChange={(e) => setPeriodoActual(e.target.value)} disabled={cargando || guardandoNube}
            className="w-full bg-gray-50 border border-gray-200 text-gray-800 rounded-xl px-4 py-3 font-semibold focus:ring-2 focus:ring-primary-500 transition-shadow appearance-none disabled:opacity-50"
          >
            {PERIODOS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          <select value={asignaturaActual} onChange={(e) => setAsignaturaActual(e.target.value)} disabled={cargando || guardandoNube}
            className="w-full bg-gray-50 border border-gray-200 text-gray-800 rounded-xl px-4 py-3 font-semibold focus:ring-2 focus:ring-primary-500 transition-shadow appearance-none disabled:opacity-50"
          >
            {ASIGNATURAS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>

          <input 
            type="text" 
            placeholder="Evaluación (Ej. Examen 1)"
            value={nombreActividad}
            onChange={(e) => setNombreActividad(e.target.value)}
            className="w-full bg-white border border-gray-200 text-gray-800 rounded-xl px-4 py-3 font-semibold focus:ring-2 focus:ring-primary-500 transition-shadow disabled:opacity-50"
          />

        </div>
      </div>

      {errorBackend && (
        <div className="bg-rose-50 text-rose-700 p-4 rounded-xl border border-rose-200 font-medium">
          🚨 Obtención fallida: {errorBackend}
        </div>
      )}

      {/* DASHBOARD DE STATS DE CLASE (INTELIGENTE) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 border border-gray-800 p-5 rounded-3xl flex flex-col justify-center shadow-lg relative overflow-hidden">
            <span className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1 z-10">Promedio Curso</span>
            <span className={`text-5xl font-black tracking-tighter drop-shadow-sm z-10 ${colorPromedio()}`}>{stats.promedio}</span>
            <div className={`absolute bottom-0 right-0 w-24 h-24 blur-[40px] opacity-40 mix-blend-screen bg-blue-500`}></div>
        </div>
        <StatCard titulo="Aprobados" valor={stats.aprobados} subtitulo=">= 7" color="bg-emerald-50 border border-emerald-100 text-emerald-800" />
        <StatCard titulo="Reprobados" valor={stats.reprobados} subtitulo="< 7" color="bg-rose-50 border border-rose-100 text-rose-800" />
        <StatCard titulo="Completado" valor={`${stats.calificados}/${stats.calificados + stats.faltantes}`} subtitulo="Alumnos" color="bg-white border border-gray-200 text-gray-800" />
      </div>

      {/* GRID DE INGRESO DE NOTAS (SEMAFORO) */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
           <h3 className="font-bold text-gray-700 uppercase tracking-tight text-sm">Libreta de Ingresos</h3>
        </div>

        <div className="divide-y divide-gray-50">
          {estudiantesDelCurso.length === 0 && !cargando && !errorBackend && (
             <div className="p-8 text-center text-gray-400 font-medium">
               No hay estudiantes listados para este curso.
             </div>
          )}

          {estudiantesDelCurso.map(estudiante => (
            <div key={estudiante.id} className="p-4 md:px-6 md:py-4 flex flex-col sm:flex-row items-center justify-between gap-4 hover:bg-gray-50 transition-colors group">
              
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className={`w-10 h-10 flex items-center justify-center rounded-xl font-bold border border-gray-200 bg-white text-gray-600 shadow-sm`}>
                  {estudiante.avatar}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{estudiante.nombre}</p>
                  <p className="text-xs text-gray-400 font-medium mt-0.5">
                    ID: {estudiante.id}
                  </p>
                </div>
              </div>

              {/* INPUT NUMÉRICO ESPECIAL CON SEMÁFORO */}
              <div className="w-full sm:w-32">
                <input
                  type="text"
                  maxLength="4"
                  placeholder="0.0"
                  value={estudiante.calificacion}
                  onChange={(e) => handleNotaChange(estudiante.id, e.target.value)}
                  className={`w-full text-center text-xl font-extrabold py-3 px-2 rounded-2xl border-2 outline-none transition-all duration-300
                    ${colorSemaforo(estudiante.calificacion)}
                  `}
                />
              </div>

            </div>
          ))}
        </div>
      </div>

      {/* FOOTER BAR */}
      <div className="fixed bottom-6 right-6 md:right-10 flex flex-col items-end z-50">
        {guardado && (
          <div className="bg-emerald-500 text-white px-6 py-3 rounded-2xl mb-3 shadow-lg flex items-center gap-3 font-semibold animate-bounce border border-emerald-400">
            ✅ ¡Notas publicadas Exitosamente!
          </div>
        )}

        <button 
          onClick={guardarPlanillaFinal}
          disabled={stats.faltantes > 0 || guardandoNube || guardado || nombreActividad.trim() === ""}
          className={`px-8 py-4 rounded-3xl font-bold text-lg shadow-2xl transition-all flex items-center gap-3
            ${(stats.faltantes > 0 || guardado || guardandoNube || nombreActividad.trim() === "") 
              ? "bg-gray-200 text-gray-400 cursor-not-allowed border-2 border-transparent" 
              : "bg-gray-900 text-white hover:bg-black hover:shadow-gray-400 hover:scale-[1.02] active:scale-95"}
          `}
        >
           {guardandoNube 
             ? "⏳ Cifrando y subiendo..." 
             : (stats.faltantes > 0) 
                ? `Casillas vacías (${stats.faltantes})` 
                : nombreActividad.trim() === "" 
                ? 'Falta nombrar Actividad'
                : '☁️ Publicar Notas'}
        </button>
      </div>

    </div>
  );
}

function StatCard({ titulo, valor, subtitulo, color }) {
  return (
    <div className={`p-4 rounded-3xl flex flex-col justify-center ${color}`}>
        <span className="text-xs font-bold uppercase tracking-widest mb-1 flex items-center justify-between opacity-80">
          <span>{titulo}</span> 
          <span>{subtitulo}</span>
        </span>
        <span className="text-4xl font-extrabold tracking-tighter drop-shadow-sm">{valor}</span>
    </div>
  );
}
