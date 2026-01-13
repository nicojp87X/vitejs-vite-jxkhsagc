import React, { useState, useEffect } from 'react';
import { Mic, Trash2, Download, Plus, ArrowDown, ArrowUp } from 'lucide-react';

// --- COMPONENTE PRINCIPAL ---
export default function App() {
  const [transacciones, setTransacciones] = useState([]);
  const [escuchando, setEscuchando] = useState(false);
  const [filtro, setFiltro] = useState('todos'); // todos, gasto, ingreso
  const [mensaje, setMensaje] = useState('Pulsa el micro y habla...');

  // 1. CARGAR DATOS (Offline / LocalStorage)
  useEffect(() => {
    const guardados = localStorage.getItem('finance_data');
    if (guardados) {
      setTransacciones(JSON.parse(guardados));
    }
  }, []);

  // 2. GUARDAR DATOS (Cada vez que cambian)
  useEffect(() => {
    localStorage.setItem('finance_data', JSON.stringify(transacciones));
  }, [transacciones]);

  // 3. LÓGICA DE VOZ
  const activarVoz = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert("Tu navegador no soporta comandos de voz. Intenta con Chrome o Safari.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'es-ES';
    recognition.continuous = false;

    setEscuchando(true);
    setMensaje("Escuchando... (Ej: 'Gasto de 20 euros en comida')");

    recognition.onstart = () => {
      console.log("Microfono activado");
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      procesarComando(transcript);
      setEscuchando(false);
    };

    recognition.onerror = (event) => {
      console.error(event.error);
      setEscuchando(false);
      setMensaje("Error o silencio. Intenta de nuevo.");
    };

    recognition.start();
  };

  // 4. EL CEREBRO (Procesar texto a datos)
  const procesarComando = (texto) => {
    const textoLower = texto.toLowerCase();
    
    // Detectar Tipo
    let tipo = 'gasto'; // Por defecto
    if (textoLower.includes('ingreso') || textoLower.includes('ingresar')) {
      tipo = 'ingreso';
    }

    // Detectar Dinero (Busca números con decimales coma o punto)
    const matchDinero = textoLower.match(/(\d+[.,]?\d*)/);
    if (!matchDinero) {
      setMensaje(`No entendí el monto en: "${texto}"`);
      return;
    }
    
    let monto = parseFloat(matchDinero[0].replace(',', '.'));

    // Detectar Tag (Eliminamos las palabras clave y el número)
    let tag = textoLower
      .replace('añade', '')
      .replace('gasto', '')
      .replace('ingreso', '')
      .replace('de', '')
      .replace('en', '')
      .replace('euros', '')
      .replace('€', '')
      .replace(matchDinero[0], '')
      .trim();
    
    // Capitalizar primera letra del tag
    tag = tag.charAt(0).toUpperCase() + tag.slice(1);
    if (!tag) tag = "Varios";

    agregarTransaccion(tipo, monto, tag);
    setMensaje(`¡Entendido! ${tipo} de ${monto}€ en ${tag}`);
  };

  const agregarTransaccion = (tipo, monto, tag) => {
    const nueva = {
      id: Date.now(),
      fecha: new Date().toLocaleString(),
      tipo,
      monto,
      tag
    };
    setTransacciones([nueva, ...transacciones]);
  };

  const borrarTransaccion = (id) => {
    if(confirm("¿Borrar este registro?")) {
      setTransacciones(transacciones.filter(t => t.id !== id));
    }
  };

  // 5. EXPORTAR CSV
  const exportarCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,ID,Fecha,Tipo,Monto,Tag\n";
    transacciones.forEach(row => {
      csvContent += `${row.id},${row.fecha},${row.tipo},${row.monto},${row.tag}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "mis_finanzas.csv");
    document.body.appendChild(link);
    link.click();
  };

  // CÁLCULOS
  const balance = transacciones.reduce((acc, t) => t.tipo === 'ingreso' ? acc + t.monto : acc - t.monto, 0);
  const filtradas = transacciones.filter(t => filtro === 'todos' ? true : t.tipo === filtro);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 font-sans max-w-md mx-auto">
      {/* HEADER */}
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold text-gray-200">Vibe Finance</h1>
        <button onClick={exportarCSV} className="p-2 bg-gray-800 rounded-full hover:bg-gray-700">
          <Download size={20} />
        </button>
      </header>

      {/* BALANCE CARD */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 rounded-2xl shadow-lg mb-8 text-center">
        <p className="text-sm text-indigo-100 uppercase tracking-wider">Balance Total</p>
        <h2 className="text-4xl font-bold mt-2">{balance.toFixed(2)} €</h2>
      </div>

      {/* BOTÓN DE ACCIÓN PRINCIPAL (VOZ) */}
      <div className="flex justify-center mb-8">
        <button 
          onClick={activarVoz}
          className={`p-6 rounded-full shadow-2xl transition-all transform hover:scale-105 active:scale-95 ${
            escuchando ? 'bg-red-500 animate-pulse' : 'bg-green-500'
          }`}
        >
          <Mic size={40} color="white" />
        </button>
      </div>
      <p className="text-center text-gray-400 text-sm mb-8 h-6">{mensaje}</p>

      {/* FILTROS */}
      <div className="flex justify-center gap-2 mb-4">
        {['todos', 'gasto', 'ingreso'].map(f => (
          <button 
            key={f}
            onClick={() => setFiltro(f)}
            className={`px-4 py-1 rounded-full text-sm capitalize ${
              filtro === f ? 'bg-white text-black font-bold' : 'bg-gray-800 text-gray-400'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* LISTA */}
      <div className="space-y-3 pb-20">
        {filtradas.length === 0 && <p className="text-center text-gray-500 mt-10">No hay movimientos.</p>}
        
        {filtradas.map(t => (
          <div key={t.id} className="bg-gray-800 p-4 rounded-xl flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${t.tipo === 'ingreso' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                {t.tipo === 'ingreso' ? <ArrowUp size={18} /> : <ArrowDown size={18} />}
              </div>
              <div>
                <p className="font-bold text-gray-200 capitalize">{t.tag}</p>
                <p className="text-xs text-gray-500">{t.fecha.split(',')[0]}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`font-mono font-bold ${t.tipo === 'ingreso' ? 'text-green-400' : 'text-gray-200'}`}>
                {t.tipo === 'ingreso' ? '+' : '-'}{t.monto.toFixed(2)}
              </span>
              <button onClick={() => borrarTransaccion(t.id)} className="text-gray-600 hover:text-red-400">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}