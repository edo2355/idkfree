import React from 'react';

export default function EventCreator() {
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-4">Creador Avanzado de Eventos (En Desarrollo)</h1>
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 text-gray-400 space-y-4">
        <p><strong className="text-white">¿Qué hará este módulo?</strong></p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Asistente paso a paso: ¿Concierto o Partido? → Ubicación → Dirección.</li>
          <li>Editor visual intuitivo de recintos: Pisos, grupos de asientos, simetría, entradas, zonas VIP.</li>
          <li>Preguntas guiadas para dibujar estadios, arenas o discotecas.</li>
          <li>Configuración de asientos estáticos o removibles.</li>
        </ul>
      </div>
    </div>
  );
}