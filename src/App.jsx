import { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const COLORES = [
  '#86efac', // verde claro
  '#f3d9a4', // beige
  '#d896d8', // lila
  '#3b66f5', // azul
  '#f87171', // rojo coral
  '#fde047', // amarillo
  '#67e8f9', // celeste
  '#fdba74', // naranjo
];

export default function App() {
  const [nombres, setNombres] = useState([]);
  const [seleccionado, setSeleccionado] = useState('');
  const [pin, setPin] = useState('');
  const [resultado, setResultado] = useState(null);
  const [rotacion, setRotacion] = useState(0);
  const [girando, setGirando] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const animationFrame = useRef(null);

  useEffect(() => {
    async function cargarNombres() {
      const { data } = await supabase
        .from('participantes')
        .select('nombre')
        .order('nombre');
      if (data) setNombres(data.map((p) => p.nombre));
    }
    cargarNombres();
  }, []);

  useEffect(() => {
    return () => {
      if (animationFrame.current !== null) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, []);

  // Lista que se dibuja en la ruleta (excluye tu propio nombre si ya lo elegiste)
  const candidatos = nombres.filter((n) => n !== seleccionado);
  const listaRuleta = candidatos.length > 0 ? candidatos : nombres;

  const iniciarRuleta = (ganador) => {
    const indexGanador = listaRuleta.indexOf(ganador);
    if (indexGanador === -1) {
      setResultado(ganador);
      return;
    }

    setGirando(true);
    setResultado(null);

    const total = listaRuleta.length;
    const anguloPorPorcion = 360 / total;
    const centroGanador = indexGanador * anguloPorPorcion + anguloPorPorcion / 2;

    // Pequeña variación aleatoria dentro de la porción para que sea más realista
    const desfase = (Math.random() - 0.5) * (anguloPorPorcion * 0.5);
    const anguloObjetivo = 360 - (centroGanador + desfase);

    // Calcular rotación acumulada para que siempre gire hacia adelante (6 vueltas)
    const vueltasExtra = 360 * 6;
    const rotacionActualMod = rotacion % 360;
    const delta = (anguloObjetivo - rotacionActualMod + 360) % 360;
    const nuevaRotacion = rotacion + vueltasExtra + delta;

    const duracion = 4500;
    const inicioTiempo = performance.now();
    const rotacionInicial = rotacion;

    const avanzar = (tiempoActual) => {
      const progreso = Math.min((tiempoActual - inicioTiempo) / duracion, 1);
      const progresoSuave = 1 - Math.pow(1 - progreso, 3);
      setRotacion(
        rotacionInicial + (nuevaRotacion - rotacionInicial) * progresoSuave
      );

      if (progreso < 1) {
        animationFrame.current = requestAnimationFrame(avanzar);
      } else {
        animationFrame.current = null;
        setGirando(false);
        setResultado(ganador);
      }
    };

    animationFrame.current = requestAnimationFrame(avanzar);
  };

  const handleSortear = async (e) => {
    e.preventDefault();
    setError('');
    setResultado(null);
    setCargando(true);

    const { data, error: rpcError } = await supabase.rpc('sortear_amigo', {
      p_nombre: seleccionado,
      p_pin: pin,
    });

    setCargando(false);

    if (rpcError) {
      setError(rpcError.message);
    } else {
      iniciarRuleta(data);
    }
  };

  // Función auxiliar para dibujar cada porción del círculo en SVG
  const crearPorcion = (index, total) => {
    const angulo = 360 / total;
    const inicio = index * angulo;
    const fin = inicio + angulo;

    const radInicio = (inicio * Math.PI) / 180;
    const radFin = (fin * Math.PI) / 180;

    const x1 = 150 + 145 * Math.cos(radInicio);
    const y1 = 150 + 145 * Math.sin(radInicio);
    const x2 = 150 + 145 * Math.cos(radFin);
    const y2 = 150 + 145 * Math.sin(radFin);

    const largeArc = angulo > 180 ? 1 : 0;
    return `M 150 150 L ${x1} ${y1} A 145 145 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: 24 }}>
      <h1>Amigo secreto</h1>
      <p>Elige tu nombre y descubre a quién te toca regalar.</p>

      <form
        onSubmit={handleSortear}
        style={{ display: 'grid', gap: 12, margin: '24px 0' }}
      >
        <label>
          Tu nombre
          <select
            value={seleccionado}
            onChange={(e) => {
              setSeleccionado(e.target.value);
              setResultado(null);
            }}
            required
            style={{ display: 'block', width: '100%', padding: 10 }}
          >
            <option value="">Selecciona tu nombre</option>
            {nombres.map((nombre) => (
              <option key={nombre} value={nombre}>
                {nombre}
              </option>
            ))}
          </select>
        </label>

        <label>
          PIN
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            required
            style={{ display: 'block', width: '100%', padding: 10 }}
          />
        </label>

        <button type="submit" disabled={cargando || girando || !nombres.length}>
          {cargando ? 'Sorteando...' : girando ? 'Girando...' : 'Sortear'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {listaRuleta.length > 0 && (
        <div style={{ position: 'relative', width: 'min(100%, 320px)', margin: '0 auto' }}>
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              zIndex: 1,
              top: '50%',
              right: -8,
              transform: 'translateY(-50%)',
              borderTop: '12px solid transparent',
              borderBottom: '12px solid transparent',
              borderRight: '20px solid #222',
            }}
          />
          <svg
            viewBox="0 0 300 300"
            role="img"
            aria-label="Ruleta de participantes"
            style={{
              display: 'block',
              width: '100%',
              transform: `rotate(${rotacion}deg)`,
            }}
          >
            {listaRuleta.map((nombre, index) => {
              const angulo = (index + 0.5) * (360 / listaRuleta.length);
              const rad = (angulo * Math.PI) / 180;
              const x = 150 + 92 * Math.cos(rad);
              const y = 150 + 92 * Math.sin(rad);

              return (
                <g key={nombre}>
                  <path
                    d={crearPorcion(index, listaRuleta.length)}
                    fill={COLORES[index % COLORES.length]}
                    stroke="white"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={y}
                    transform={`rotate(${angulo - rotacion} ${x} ${y})`}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="20"
                    fill="#222"
                  >
                    {nombre}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {resultado && (
        <p role="status" style={{ marginTop: 24, fontSize: 20, fontWeight: 700 }}>
          Tu amigo secreto es: {resultado}
        </p>
      )}
    </main>
  );
}