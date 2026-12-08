import { useState, useEffect } from 'react';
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

    setRotacion(nuevaRotacion);

    // Mostrar el resultado cuando termina la animación (4.5 segundos)
    setTimeout(() => {
      setGirando(false);
      setResultado(ganador);
    }, 4500);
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