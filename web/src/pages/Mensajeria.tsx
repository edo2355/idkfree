import React from 'react';

export default function Mensajeria() {
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-4">Módulo de Mensajería (En Desarrollo)</h1>
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 text-gray-400 space-y-4">
        <p><strong className="text-white">¿Qué hará este módulo?</strong></p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Permitir a los negocios contratar mensajeros fijos o sortear órdenes en línea.</li>
          <li>Los mensajeros podrán ponerse en estado "Libre" y ver pedidos disponibles.</li>
          <li>Los mensajeros definirán sus precios según la distancia.</li>
          <li>Asignación automática de órdenes basada en la cercanía (geolocalización).</li>
        </ul>
      </div>
    </div>
  );
}