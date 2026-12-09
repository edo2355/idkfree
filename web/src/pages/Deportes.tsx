import React from 'react';

export default function Deportes() {
  const equipos = [
    { id: 1, name: 'Habana FC', deporte: 'Futbol', jugadores: 22, logo: '⚽' },
    { id: 2, name: 'Vedado BC', deporte: 'Baloncesto', jugadores: 15, logo: '🏀' },
    { id: 3, name: 'Cuba Baseball', deporte: 'Beisbol', jugadores: 25, logo: '⚾' },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="border-b border-[#1a1a1a] pb-4">
        <h1 className="text-3xl font-bold text-white">Deportes</h1>
        <p className="text-gray-500 text-sm mt-1">Equipos, alineaciones y resultados</p>
      </div>

      <button className="w-full bg-white text-black font-bold p-4 rounded-lg">
        + Crear Nuevo Equipo
      </button>

      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-3">MIS EQUIPOS</h2>
        <div className="space-y-2">
          {equipos.map(e => (
            <div key={e.id} className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#111] flex items-center justify-center text-2xl">
                {e.logo}
              </div>
              <div className="flex-1">
                <p className="text-white font-bold">{e.name}</p>
                <p className="text-gray-500 text-xs">{e.deporte} · {e.jugadores} jugadores</p>
              </div>
              <button className="text-xs border border-[#333] px-3 py-1 rounded text-gray-300 hover:text-white hover:bg-[#222]">Gestionar</button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-3">PROXIMOS PARTIDOS</h2>
        <div className="bg-[#0a0a0a] border border-dashed border-[#333] p-8 rounded-xl text-center text-gray-500">
          No hay partidos programados
        </div>
      </div>
    </div>
  );
}
