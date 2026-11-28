import React, { useState, useEffect } from 'react';
import { Search, MapPin, Users, Loader2, AlertCircle } from 'lucide-react';

interface Venue {
  id: string;
  name: string;
  country: string;
  city: string;
  capacity: number;
}

export default function Venues() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchVenues = async () => {
      try {
        // Usamos un AbortController para que no se quede colgado si Render tarda
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 segs max
        
        const res = await fetch('https://idkfree.onrender.com/api/venues', { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          setVenues(data.venues || []);
        } else {
          setError('El servidor respondió con un error. Puede que Render esté reiniciando.');
        }
      } catch (err: any) {
        setError('Error de conexión: No se pudo contactar con el servidor (o tardó demasiado).');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchVenues();
  }, []);

  const filteredVenues = venues.filter(v => 
    v.name?.toLowerCase().includes(search.toLowerCase()) || 
    v.city?.toLowerCase().includes(search.toLowerCase()) ||
    v.country?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1a1a1a] pb-4 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white font-mono tracking-tight flex items-center gap-3">
            <MapPin size={28} className="text-brand-blue" /> RECINTOS GLOBALES
          </h1>
          <p className="text-gray-500 text-sm mt-1">Explora {venues.length} estadios y arenas en todo el mundo.</p>
        </div>
      </div>

      {/* Buscador */}
      <div className="flex items-center bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg px-4 py-3">
        <Search size={20} className="text-gray-500 mr-3" />
        <input 
          type="text" 
          placeholder="Buscar por estadio, ciudad o país..." 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
          className="bg-transparent outline-none text-sm w-full text-white" 
        />
      </div>

      {/* Renderizado de Estado */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="animate-spin text-brand-blue" size={32} />
          <p className="text-gray-500 font-mono text-sm">Cargando base de datos...</p>
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500 text-red-500 p-6 rounded-lg text-center flex flex-col items-center gap-3">
          <AlertCircle size={32} />
          <p className="font-bold">{error}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVenues.map(venue => (
            <div key={venue.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 hover:border-brand-blue transition-colors group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-brand-blue/10 flex items-center justify-center shrink-0">
                  <MapPin size={24} className="text-brand-blue" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg leading-tight mb-1 group-hover:text-brand-blue transition-colors">{venue.name}</h3>
                  <p className="text-gray-500 text-sm mb-3">{venue.city ? `${venue.city}, ` : ''}{venue.country}</p>
                  <div className="flex items-center gap-2 text-xs font-mono text-gray-400 bg-[#111] px-2 py-1 rounded w-fit border border-[#222]">
                    <Users size={12} /> Capacidad: {venue.capacity?.toLocaleString() || 'N/A'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && filteredVenues.length === 0 && (
        <div className="text-center py-20 text-gray-500 font-mono">
          No se encontraron recintos con esa búsqueda.
        </div>
      )}
    </div>
  );
}
