import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import CreateEventModal from '../components/CreateEventModal';
import { useAuthStore } from '../stores/authStore';

// Iconos SVG locales
import WalletIcon from '../assets/icons/wallet.svg';
import ShieldIcon from '../assets/icons/shield.svg';
import KeyIcon from '../assets/icons/key.svg';
import LockIcon from '../assets/icons/lock.svg';
import ActivityIcon from '../assets/icons/chart-bar.svg';
import MegaphoneIcon from '../assets/icons/bell.svg';
import TicketIcon from '../assets/icons/ticket.svg';
import BagIcon from '../assets/icons/shopping-bag.svg';
import TerminalIcon from '../assets/icons/command.svg';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 p-6 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1a1a1a] pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            CONTROL_PANEL
          </h1>
          <p className="text-gray-500 text-sm mt-1">Bienvenido, @{user?.alias || 'usuario'}</p>
        </div>
        <div className="flex gap-3">
          <div className="px-3 py-1.5 bg-[#0a0a0a] border border-[#222] rounded flex items-center gap-2 text-xs font-mono text-green-500">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> SISTEMA ONLINE
          </div>
        </div>
      </div>

      {/* Tarjetas de Resumen (Grid 2x2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">BALANCE DISPONIBLE</p>
            <img src={WalletIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">$0.00 <span className="text-sm text-gray-500 font-normal">USD</span></p>
            <Link to="/wallet" className="text-xs text-white hover:underline mt-2 inline-block">Recargar Saldo →</Link>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">TRUST SCORE REAL</p>
            <img src={ShieldIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">10 <span className="text-sm text-gray-500 font-normal">/ 100</span></p>
            <Link to="/profile" className="text-xs text-white hover:underline mt-2 inline-block">Aumentar Score →</Link>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">CONTRATOS EN GARANTÍA</p>
            <img src={LockIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <span className="text-xs text-gray-500 mt-2 inline-block">Ver Contratos →</span>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">API KEYS B2B</p>
            <img src={KeyIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <span className="text-xs text-gray-500 mt-2 inline-block">Crear Llave →</span>
          </div>
        </div>
      </div>

      {/* Estado de los Módulos */}
      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-4 flex items-center gap-2"><img src={ActivityIcon} className="w-4 h-4 invert opacity-50"/> ESTADO DE LOS MÓDULOS</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Módulo KYC*/[200~cd ~/idkfree/web
cat << 'EOF' > src/pages/Dashboard.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import CreateEventModal from '../components/CreateEventModal';
import { useAuthStore } from '../stores/authStore';

// Iconos SVG locales
import WalletIcon from '../assets/icons/wallet.svg';
import ShieldIcon from '../assets/icons/shield.svg';
import KeyIcon from '../assets/icons/key.svg';
import LockIcon from '../assets/icons/lock.svg';
import ActivityIcon from '../assets/icons/chart-bar.svg';
import MegaphoneIcon from '../assets/icons/bell.svg';
import TicketIcon from '../assets/icons/ticket.svg';
import BagIcon from '../assets/icons/shopping-bag.svg';
import TerminalIcon from '../assets/icons/command.svg';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 p-6 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1a1a1a] pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            CONTROL_PANEL
          </h1>
          <p className="text-gray-500 text-sm mt-1">Bienvenido, @{user?.alias || 'usuario'}</p>
        </div>
        <div className="flex gap-3">
          <div className="px-3 py-1.5 bg-[#0a0a0a] border border-[#222] rounded flex items-center gap-2 text-xs font-mono text-green-500">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> SISTEMA ONLINE
          </div>
        </div>
      </div>

      {/* Tarjetas de Resumen (Grid 2x2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">BALANCE DISPONIBLE</p>
            <img src={WalletIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">$0.00 <span className="text-sm text-gray-500 font-normal">USD</span></p>
            <Link to="/wallet" className="text-xs text-white hover:underline mt-2 inline-block">Recargar Saldo →</Link>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">TRUST SCORE REAL</p>
            <img src={ShieldIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">10 <span className="text-sm text-gray-500 font-normal">/ 100</span></p>
            <Link to="/profile" className="text-xs text-white hover:underline mt-2 inline-block">Aumentar Score →</Link>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">CONTRATOS EN GARANTÍA</p>
            <img src={LockIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <span className="text-xs text-gray-500 mt-2 inline-block">Ver Contratos →</span>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">API KEYS B2B</p>
            <img src={KeyIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <span className="text-xs text-gray-500 mt-2 inline-block">Crear Llave →</span>
          </div>
        </div>
      </div>

      {/* Estado de los Módulos */}
      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-4 flex items-center gap-2"><img src={ActivityIcon} className="w-4 h-4 invert opacity-50"/> ESTADO DE LOS MÓDULOS</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Módulo KYC */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between hover:border-[#333] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <img src={ShielIccd c[200~cd ~/idkfree/web
cat << 'EOF' > src/pages/Dashboard.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import CreateEventModal from '../components/CreateEventModal';
import { useAuthStore } from '../stores/authStore';

// Iconos SVG locales
import WalletIcon from '../assets/icons/wallet.svg';
import ShieldIcon from '../assets/icons/shield.svg';
import KeyIcon from '../assets/icons/key.svg';
import LockIcon from '../assets/icons/lock.svg';
import ActivityIcon from '../assets/icons/chart-bar.svg';
import MegaphoneIcon from '../assets/icons/bell.svg';
import TicketIcon from '../assets/icons/ticket.svg';
import BagIcon from '../assets/icons/shopping-bag.svg';
import TerminalIcon from '../assets/icons/command.svg';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 p-6 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1a1a1a] pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            CONTROL_PANEL
          </h1>
          <p className="text-gray-500 text-sm mt-1">Bienvenido, @{user?.alias || 'usuario'}</p>
        </div>
        <div className="flex gap-3">
          <div className="px-3 py-1.5 bg-[#0a0a0a] border border-[#222] rounded flex items-center gap-2 text-xs font-mono text-green-500">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> SISTEMA ONLINE
          </div>
        </div>
      </div>

      {/* Tarjetas de Resumen (Grid 2x2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">BALANCE DISPONIBLE</p>
            <img src={WalletIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">$0.00 <span className="text-sm text-gray-500 font-normal">USD</span></p>
            <Link to="/wallet" className="text-xs text-white hover:underline mt-2 inline-block">Recargar Saldo →</Link>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">TRUST SCORE REAL</p>
            <img src={ShieldIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">10 <span className="text-sm text-gray-500 font-normal">/ 100</span></p>
            <Link to="/profile" className="text-xs text-white hover:underline mt-2 inline-block">Aumentar Score →</Link>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">CONTRATOS EN GARANTÍA</p>
            <img src={LockIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <span className="text-xs text-gray-500 mt-2 inline-block">Ver Contratos →</span>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-6 rounded-xl flex flex-col justify-between hover:border-[#333] transition-colors group">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs text-gray-500 font-mono">API KEYS B2B</p>
            <img src={KeyIcon} className="w-6 h-6 invert opacity-20 group-hover:opacity-50 transition-opacity" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white">0</p>
            <span className="text-xs text-gray-500 mt-2 inline-block">Crear Llave →</span>
          </div>
        </div>
      </div>

      {/* Estado de los Módulos */}
      <div>
        <h2 className="text-sm text-gray-500 font-mono mb-4 flex items-center gap-2"><img src={ActivityIcon} className="w-4 h-4 invert opacity-50"/> ESTADO DE LOS MÓDULOS</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Módulo KYC */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between hover:border-[#333] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <img src={ShieldIcon} className="w-5 h-5 invert opacity-70" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">KYC Identity</p>
                <p className="text-xs text-yellow-500">Pendiente</p>
              </div>
            </div>
            <button className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222] transition-colors">Verificar</button>
          </div>

          {/* Módulo Billetera */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between hover:border-[#333] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <img src={WalletIcon} className="w-5 h-5 invert opacity-70" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">QvaPay Wallet</p>
                <p className="text-xs text-green-500">Conectado</p>
              </div>
            </div>
            <Link to="/wallet" className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222] transition-colors">Gestionar</Link>
          </div>

          {/* Módulo Ticketera */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between hover:border-[#333] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <img src={TicketIcon} className="w-5 h-5 invert opacity-70" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">Ticketera</p>
                <p className="text-xs text-green-500">Organizador</p>
              </div>
            </div>
            <button onClick={() => setIsEventModalOpen(true)} className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222] transition-colors">Crear Evento</button>
          </div>

          {/* Módulo Catálogo */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between hover:border-[#333] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <img src={BagIcon} className="w-5 h-5 invert opacity-70" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">IDK Shop</p>
                <p className="text-xs text-green-500">Vendedor</p>
              </div>
            </div>
            <Link to="/catalog" className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222] transition-colors">Ir al Shop</Link>
          </div>

          {/* Módulo Developer API */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-lg flex items-center justify-between hover:border-[#333] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#111] flex items-center justify-center border border-[#222]">
                <img src={TerminalIcon} className="w-5 h-5 invert opacity-70" />
              </div>
              <div>
                <p className="text-sm text-white font-medium">Developer API</p>
                <p className="text-xs text-yellow-500">Sin Llaves</p>
              </div>
            </div>
            <button className="text-xs px-3 py-1.5 border border-[#333] rounded text-gray-300 hover:text-white hover:bg-[#222] transition-colors">Crear API Key</button>
          </div>
        </div>
      </div>

      {/* Actividad Reciente */}
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 mt-8">
        <h2 className="text-sm text-gray-500 font-mono mb-4 flex items-center gap-2">
          <img src={MegaphoneIcon} className="w-4 h-4 invert opacity-50"/> ACTIVIDAD RECIENTE
        </h2>
        <div className="text-center py-8 border border-dashed border-[#222] rounded-lg">
          <p className="text-gray-500 text-sm font-mono">No hay transacciones recientes en el sistema.</p>
        </div>
      </div>

      <CreateEventModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} />
    </div>
  );
}
