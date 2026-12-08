import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export default function App() {
  const [nombres, setNombres] = useState([]);
  const [seleccionado, setSeleccionado] = useState('');
  const [pin, setPin] = useState('');
  const [resultado, setResultado] = useState(null);
  const [nombreRuleta, setNombreRuleta] = useState('');
  const [girando, setGirando] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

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

  const iniciarRuleta = (ganador) => {
    setGirando(true);
    setResultado(null);

    const candidatos = nombres.filter((n) => n !== seleccionado);
    const lista = candidatos.length > 0 ? candidatos : [ganador];

    let paso = 0;
    const totalPasos = 25;

    const girar = () => {
      const nombreAleatorio = lista[Math.floor(Math.random() * lista.length)];
      setNombreRuleta(nombreAleatorio);
      paso++;

      if (paso < totalPasos) {
        // Aumenta el tiempo entre cambios para simular que va frenando
        const delay = 50 + Math.pow(paso, 1.7) * 2.5;
        setTimeout(girar, delay);
      } else {
        setNombreRuleta(ganador);
        setResultado(ganador);
        setGirando(false);
      }
    };

    girar();
  };

  const handleSortear = async (e) => {
    e.preventDefault();
    setError('');
    setResultado(null);
    setNombreRuleta('');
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

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', fontFamily: 'sans-serif', textAlign: 'center', padding: '20px' }}>
      <h1>🎁 Amigo Secreto</h1>
      <p>Elige tu nombre e ingresa tu PIN secreto.</p>

      <form onSubmit={handleSortear} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <select
          value={seleccionado}
          onChange={(e) => setSeleccionado(e.target.value)}
          required
          disabled={girando}
          style={{ padding: '10px', fontSize: '16px' }}
        >
          <option value="">-- ¿Quién eres? --</option>
          {nombres.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>

        <input
          type="password"
          placeholder="Tu PIN (ej: 1234)"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          required
          disabled={girando}
          style={{ padding: '10px', fontSize: '16px' }}
        />

        <button
          type="submit"
          disabled={cargando || girando}
          style={{
            padding: '12px',
            fontSize: '16px',
            cursor: cargando || girando ? 'not-allowed' : 'pointer',
            background: cargando || girando ? '#555' : '#111',
            color: '#fff',
            border: 'none',
            borderRadius: '6px'
          }}
        >
          {cargando ? 'Conectando...' : girando ? 'Girando ruleta...' : 'Ver mi Amigo Secreto'}
        </button>
      </form>

      {error && <p style={{ color: 'red', marginTop: '15px' }}>{error}</p>}

      {(girando || resultado) && (
        <div
          style={{
            marginTop: '25px',
            padding: '24px 20px',
            background: girando ? '#fef9c3' : '#f0fdf4',
            border: `2px solid ${girando ? '#facc15' : '#86efac'}`,
            borderRadius: '10px',
            transition: 'all 0.3s ease'
          }}
        >
          <p style={{ margin: 0, fontSize: '14px', color: girando ? '#854d0e' : '#166534' }}>
            {girando ? 'Sorteando...' : 'Te tocó regalarle a:'}
          </p>
          <h2
            style={{
              margin: '10px 0 0',
              color: girando ? '#a16207' : '#15803d',
              fontSize: '30px',
              letterSpacing: '1px'
            }}
          >
            {girando ? nombreRuleta : resultado}
          </h2>
        </div>
      )}
    </div>
  );
}