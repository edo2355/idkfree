import React, { useState } from 'react';
import CreateEventModal from '../components/CreateEventModal';
import { Calendar, Plus } from 'lucide-react';

export default function Ticketera() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center border-b border-[#1a1a1a] pb-4">
        <div>
          <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-3">
            <Calendar size={28} className="text-brand-blue" /> TICKETERA
          </h1>
          <p className="text-gray-500 text-sm mt-1">Gestiona tus eventos y venta de entradas.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-brand-blue text-black font-bold font-mono px-6 py-2 rounded-lg hover:bg-blue-400 transition-colors flex items-center gap-2"
        >
          <Plus size={16} /> CREAR EVENTO
        </button>
      </div>

      <div className="text-center py-20 text-gray-500 font-mono border border-dashed border-[#333] rounded-xl">
        No tienes eventos creados aún.
      </div>

      <CreateEventModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
