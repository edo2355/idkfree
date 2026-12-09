import React from 'react';

export default function Reservas() {
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-4">Módulo de Reservas / Citas (En Desarrollo)</h1>
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 text-gray-400 space-y-4">
        <p><strong className="text-white">¿Qué hará este módulo?</strong></p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Agenda para peluquerías, barberías, consultorios, etc.</li>
          <li>El proveedor creará un mini-catálogo de servicios específicos.</li>
          <li>Los clientes podrán agendar citas directamente y recibir notificaciones.</li>
          <li>Gestión eficiente de horarios y disponibilidad.</li>
        </ul>
      </div>
    </div>
  );
}