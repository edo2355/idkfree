import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import CreateEventModal from '../components/CreateEventModal';
import { Wallet, ShieldCheck, Ticket, ShoppingBag, Code, Megaphone } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1a1a1a] pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">CONTROL_PANEL</h1>
          <p className="text-gray-500 text-sm mt-1">Bienvenido, @{user?.alias || 'usuario'}</p>
        </div>
        <div className="px-3 py-1.5 bg-[#0a0a0a] border border-[#222] rounded flex items-center gap-2 text-xs font-mono text-green-500">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> SISTEMA ONLINE
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl hover:border-[#333] transition-colors">
          <p className="text-xs text-gray-500 font-mono mb-4">BALANCE DISPONIBLE</p>
          <p className="text-3xl font-bold text-white">$0.00 <span className="text-sm text-gray-500 font-normal">USD</span></p>
          <Link to="/wallet" className="text-xs text-white hover:underline mt-2 inline-block">Recargar Saldo -&gt;</Link>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl hover:border-[#333] transition-colors">
          <p className="text-xs text-gray-500 font-mono mb-4">TRUST SCORE REAL</p>
          <p className="text-3xl font-bold text-white">10 <span className="text-sm text-gray-500 font-normal">/ 100</span></p>
          <Link to="/profile" className="text-xs text-white hover:underline mt-2 inline-block">Aumentar Score -&gt;</Link>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl hover:border-[#333] transition-colors">
          <p className="text-xs text-gray-500 font-mono mb-4">CONTRATOS EN GARANTIA</p>
          <p className="text-3xl font-bold text-white">0</p>
          <span className="text-xs text-gray-500 mt-2 inline-block">Ver Contratos -&gt;</span>
        </div>
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl hover:border-[#333] transition-colors">
          <p className="text-xs text-gray-500 font-mono mb-4">API KEYS B2B</p>
          <p className="text-3xl font-bold text-white">0</p>
          <span className="text-xs text-gray-500 mt-2 inline-block">Crear Llave -&gt;</span>
        </div>
      </div>

      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-4 flex items-center gap-2">ESTADO DE LOS MODULOS</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <ShieldCheck className="w-5 h-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">KYC Identity</p>
                <p className="text-xs text-yellow-500">Pendiente</p>
              </div>
            </div>
            <button className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222]">Verificar</button>
          </div>

          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <Wallet className="w-5 h-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">QvaPay Wallet</p>
                <p className="text-xs text-green-500">Conectado</p>
              </div>
            </div>
            <Link to="/wallet" className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222]">Gestionar</Link>
          </div>

          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <Ticket className="w-5 h-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">Ticketera</p>
                <p className="text-xs text-green-500">Organizador</p>
              </div>
            </div>
            <button onClick={() => setIsEventModalOpen(true)} className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222]">Crear Evento</button>
          </div>

          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <ShoppingBag className="w-5 h-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">IDK Shop</p>
                <p className="text-xs text-green-500">Vendedor</p>
              </div>
            </div>
            <Link to="/catalog" className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222]">Ir al Shop</Link>
          </div>

          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <Code className="w-5 h-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">Developer API</p>
                <p className="text-xs text-yellow-500">Sin Llaves</p>
              </div>
            </div>
            <button className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222]">Crear API Key</button>
          </div>
        </div>
      </div>

      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 mt-8">
        <h2 className="text-sm text-gray-500 font-mono mb-4 flex items-center gap-2">
          <Megaphone className="w-4 h-4" /> ACTIVIDAD RECIENTE
        </h2>
        <div className="text-center py-8 border border-dashed border-[#222] rounded-lg">
          <p className="text-gray-500 text-sm font-mono">No hay transacciones recientes en el sistema.</p>
        </div>
      </div>

      <CreateEventModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} />
    </div>
  );
}
