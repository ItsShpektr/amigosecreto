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
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  // Cargar solo la lista de nombres para el selector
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
      setResultado(data);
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
          style={{ padding: '10px', fontSize: '16px' }}
        />

        <button
          type="submit"
          disabled={cargando}
          style={{ padding: '12px', fontSize: '16px', cursor: 'pointer', background: '#111', color: '#fff', border: 'none', borderRadius: '6px' }}
        >
          {cargando ? 'Sorteando...' : 'Ver mi Amigo Secreto'}
        </button>
      </form>

      {error && <p style={{ color: 'red', marginTop: '15px' }}>{error}</p>}

      {resultado && (
        <div style={{ marginTop: '25px', padding: '20px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px' }}>
          <p style={{ margin: 0, fontSize: '14px', color: '#166534' }}>Te tocó regalarle a:</p>
          <h2 style={{ margin: '10px 0 0', color: '#15803d', fontSize: '28px' }}>{resultado}</h2>
        </div>
      )}
    </div>
  );
}