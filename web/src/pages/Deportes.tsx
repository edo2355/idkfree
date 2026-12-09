import React from 'react';

export default function Deportes() {
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-4">Módulo de Deportes (En Desarrollo)</h1>
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 text-gray-400 space-y-4">
        <p><strong className="text-white">¿Qué hará este módulo?</strong></p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Creación de equipos de cualquier deporte con logos profesionales.</li>
          <li>Gestión de alineaciones, jugadores y fotos.</li>
          <li>Registro de resultados, eventos amistosos y entrenamientos.</li>
          <li>Vinculación al perfil del usuario como un CV deportivo.</li>
        </ul>
      </div>
    </div>
  );
}