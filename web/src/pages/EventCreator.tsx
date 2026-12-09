import React, { useState } from 'react';

export default function EventCreator() {
  const [step, setStep] = useState(1);
  const [tipo, setTipo] = useState('');
  const [ubicacion, setUbicacion] = useState('');

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="border-b border-[#1a1a1a] pb-4">
        <h1 className="text-3xl font-bold text-white">Crear Evento</h1>
        <p className="text-gray-500 text-sm mt-1">Asistente paso a paso para organizar tu evento</p>
      </div>

      <div className="flex gap-2 mb-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className={step >= i ? 'h-1 flex-1 bg-white rounded' : 'h-1 flex-1 bg-[#222] rounded'} />
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-white font-bold text-xl">¿Que tipo de evento es?</h2>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => { setTipo('concierto'); setStep(2); }} className="bg-[#0a0a0a] border border-[#1a1a1a] hover:border-white p-6 rounded-xl text-white text-center">
              <p className="text-3xl mb-2">🎵</p>
              <p className="font-bold">Concierto</p>
              <p className="text-xs text-gray-500 mt-1">Musica en vivo, festivales</p>
            </button>
            <button onClick={() => { setTipo('deporte'); setStep(2); }} className="bg-[#0a0a0a] border border-[#1a1a1a] hover:border-white p-6 rounded-xl text-white text-center">
              <p className="text-3xl mb-2">⚽</p>
              <p className="font-bold">Deporte</p>
              <p className="text-xs text-gray-500 mt-1">Futbol, basquet, beisbol</p>
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-white font-bold text-xl">¿Donde sera el evento?</h2>
          <input
            type="text"
            value={ubicacion}
            onChange={e => setUbicacion(e.target.value)}
            placeholder="Nombre del lugar o direccion"
            className="w-full bg-[#0a0a0a] border border-[#1a1a1a] text-white p-4 rounded-lg outline-none"
          />
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="flex-1 bg-[#222] text-white p-3 rounded-lg">Atras</button>
            <button onClick={() => ubicacion && setStep(3)} disabled={!ubicacion} className="flex-1 bg-white text-black font-bold p-3 rounded-lg disabled:opacity-50">Siguiente</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-white font-bold text-xl">Configuracion de detalles</h2>
          <p className="text-gray-400 text-sm">Aqui se preguntara: fecha, hora, capacidad, tipo de entradas</p>
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg">
            <p className="text-gray-500 text-sm">Tipo: <span className="text-white">{tipo}</span></p>
            <p className="text-gray-500 text-sm">Ubicacion: <span className="text-white">{ubicacion}</span></p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep(2)} className="flex-1 bg-[#222] text-white p-3 rounded-lg">Atras</button>
            <button onClick={() => setStep(4)} className="flex-1 bg-white text-black font-bold p-3 rounded-lg">Continuar</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-white font-bold text-xl">Editor visual del recinto</h2>
          <p className="text-gray-400 text-sm">Aqui se dibujaran los pisos, grupos de asientos, zonas VIP y entradas del lugar</p>
          <div className="bg-[#0a0a0a] border border-dashed border-[#333] p-12 rounded-xl text-center">
            <p className="text-gray-500">🎨 Editor visual (en desarrollo)</p>
          </div>
          <button onClick={() => setStep(3)} className="w-full bg-[#222] text-white p-3 rounded-lg">Atras</button>
        </div>
      )}
    </div>
  );
}
