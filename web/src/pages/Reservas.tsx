import React, { useState } from 'react';

export default function Reservas() {
  const [servicio, setServicio] = useState('');
  const [fecha, setFecha] = useState('');

  const servicios = [
    { id: 1, name: 'Corte de Cabello', duration: '30 min', price: 15 },
    { id: 2, name: 'Corte + Barba', duration: '45 min', price: 25 },
    { id: 3, name: 'Tinte Completo', duration: '90 min', price: 60 },
    { id: 4, name: 'Lavado y Peinado', duration: '40 min', price: 20 },
  ];

  const confirmar = () => {
    if (!servicio || !fecha) return alert('Selecciona servicio y fecha');
    alert('Cita confirmada para ' + fecha + ' - ' + servicio);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="border-b border-[#1a1a1a] pb-4">
        <h1 className="text-3xl font-bold text-white">Reservas y Citas</h1>
        <p className="text-gray-500 text-sm mt-1">Agenda tu servicio con proveedores verificados</p>
      </div>

      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-3">SELECCIONA UN SERVICIO</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {servicios.map(s => (
            <button
              key={s.id}
              onClick={() => setServicio(s.name)}
              className={servicio === s.name ? 'bg-white text-black p-4 rounded-lg text-left' : 'bg-[#0a0a0a] border border-[#1a1a1a] text-white p-4 rounded-lg text-left hover:border-[#333]'}
            >
              <p className="font-bold">{s.name}</p>
              <p className="text-xs opacity-70 mt-1">{s.duration} · ${s.price}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-3">SELECCIONA FECHA Y HORA</h2>
        <input
          type="datetime-local"
          value={fecha}
          onChange={e => setFecha(e.target.value)}
          className="w-full bg-[#0a0a0a] border border-[#1a1a1a] text-white p-4 rounded-lg outline-none"
        />
      </div>

      <button onClick={confirmar} className="w-full bg-white text-black font-bold p-4 rounded-lg">
        Confirmar Cita
      </button>
    </div>
  );
}
