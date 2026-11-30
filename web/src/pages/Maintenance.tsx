import React from 'react';
import { Hammer, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Maintenance() {
  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 text-center">
      <Hammer size={64} className="text-brand-blue mb-6 animate-pulse" />
      <h1 className="text-4xl font-bold text-white font-mono mb-4">PRÓXIMAMENTE</h1>
      <p className="text-gray-400 max-w-md mb-8">
        Estamos trabajando duro en esta sección. Mientras tanto, puedes explorar nuestro catálogo de productos y servicios.
      </p>
      <Link to="/catalog" className="bg-brand-blue text-black font-bold px-6 py-3 rounded-lg flex items-center gap-2 hover:bg-blue-400 transition-colors">
        <ArrowLeft size={18} /> Ir al Catálogo
      </Link>
    </div>
  );
}
