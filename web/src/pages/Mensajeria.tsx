import React, { useState } from 'react';

export default function Mensajeria() {
  const [online, setOnline] = useState(false);
  const [price, setPrice] = useState('50');

  const mensajeros = [
    { id: 1, name: 'Carlos M.', zone: 'Centro Habana', distance: '2.3 km', price: 50, rating: 4.8 },
    { id: 2, name: 'Yordi P.', zone: 'Vedado', distance: '1.1 km', price: 40, rating: 4.9 },
    { id: 3, name: 'Ana G.', zone: 'Playa', distance: '5.7 km', price: 80, rating: 4.7 },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="border-b border-[#1a1a1a] pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">Mensajeria</h1>
          <p className="text-gray-500 text-sm mt-1">Ordenes, mensajeros y entregas en tiempo real</p>
        </div>
        <button onClick={() => setOnline(!online)} className={online ? 'bg-green-500 text-black px-4 py-2 rounded font-bold' : 'bg-[#222] text-white px-4 py-2 rounded font-bold'}>
          {online ? 'ONLINE' : 'OFFLINE'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-xl">
          <p className="text-xs text-gray-500 font-mono">ORDENES ACTIVAS</p>
          <p className="text-3xl text-white font-bold mt-2">3</p>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-xl">
          <p className="text-xs text-gray-500 font-mono">MENSAJEROS LIBRES</p>
          <p className="text-3xl text-white font-bold mt-2">{mensajeros.length}</p>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-5 rounded-xl">
          <p className="text-xs text-gray-500 font-mono">MI PRECIO / KM</p>
          <div className="flex items-center mt-2">
            <span className="text-green-500 text-xl mr-1">$</span>
            <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="bg-transparent text-white text-3xl font-bold outline-none w-full" />
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-3">MENSAJEROS DISPONIBLES</h2>
        <div className="space-y-2">
          {mensajeros.map(m => (
            <div key={m.id} className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex justify-between items-center">
              <div>
                <p className="text-white font-bold">{m.name}</p>
                <p className="text-gray-500 text-xs">{m.zone} · {m.distance} de distancia</p>
              </div>
              <div className="text-right">
                <p className="text-green-500 font-bold">${m.price}</p>
                <p className="text-yellow-500 text-xs">⭐ {m.rating}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
