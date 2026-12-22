import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-6">
      <div className="font-mono text-7xl md:text-9xl font-bold text-brand-blue mb-4">404</div>
      <div className="font-mono text-xs text-gray-500 mb-2 tracking-widest">[ SIGNAL LOST ]</div>
      <h1 className="text-xl md:text-2xl font-bold mb-2">Ruta no encontrada</h1>
      <p className="text-gray-500 text-sm text-center mb-8 max-w-md font-mono">
        La señal se perdió. Verifica la URL o vuelve al inicio del protocolo.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link to="/" className="bg-white text-black font-bold font-mono text-sm px-6 py-3 hover:bg-brand-blue hover:text-white transition">
          ← VOLVER AL INICIO
        </Link>
        <button
          onClick={() => window.history.back()}
          className="border border-white/20 text-white font-mono text-sm px-6 py-3 hover:border-white transition"
        >
          ATRÁS
        </button>
      </div>
      <div className="mt-12 text-xs text-gray-600 font-mono">
        404 · IDKMEDIA.OS · Off-Grid Creator Economy
      </div>
    </div>
  );
}
