import React, { useState, useEffect } from 'react';
import { Search, MapPin, Users, Loader2, ChevronRight, Globe } from 'lucide-react';

export default function Venues() {
  const [continents, setContinents] = useState<any[]>([]);
  const [activeContinent, setActiveContinent] = useState<string | null>(null);
  const [venues, setVenues] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [search, setSearch] = useState('');

  const API_URL = 'https://idkfree.onrender.com/api';

  // 1. Cargar los continentes al inicio
  useEffect(() => {
    fetch(`${API_URL}/venues/continents`)
      .then(res => res.json())
      .then(data => {
        setContinents(data.continents || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  // 2. Cargar los estadios cuando se toca un continente
  const handleContinentClick = async (continent: string) => {
    if (activeContinent === continent) {
      setActiveContinent(null);
      return;
    }
    
    setActiveContinent(continent);
    setLoadingVenues(true);
    try {
      const res = await fetch(`${API_URL}/venues?continent=${continent}`);
      const data = await res.json();
      setVenues(data.venues || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingVenues(false);
    }
  };

  const filteredVenues = venues.filter(v => 
    v.name?.toLowerCase().includes(search.toLowerCase()) || 
    v.city?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-blue" size={32} /></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="border-b border-[#1a1a1a] pb-4">
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-3">
          <Globe size={28} className="text-brand-blue" /> TICKETERA GLOBAL
        </h1>
        <p className="text-gray-500 text-sm mt-1">Selecciona un continente para explorar los recintos.</p>
      </div>

      {/* Buscador Global */}
      <div className="flex items-center bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg px-4 py-3">
        <Search size={20} className="text-gray-500 mr-3" />
        <input 
          type="text" 
          placeholder="Buscar estadio en el continente seleccionado..." 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
          className="bg-transparent outline-none text-sm w-full text-white" 
        />
      </div>

      {/* Lista de Continentes */}
      {!activeContinent && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {continents.map((c: any) => (
            <button 
              key={c.continent}
              onClick={() => handleContinentClick(c.continent)}
              className="flex items-center justify-between p-6 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl hover:border-brand-blue transition-colors group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-brand-blue/10 flex items-center justify-center">
                  <MapPin size={24} className="text-brand-blue" />
                </div>
                <div className="text-left">
                  <h3 className="text-white font-bold text-lg group-hover:text-brand-blue transition-colors">{c.continent}</h3>
                  <p className="text-gray-500 text-sm">{c.count} recintos disponibles</p>
                </div>
              </div>
              <ChevronRight size={24} className="text-gray-600 group-hover:text-brand-blue" />
            </button>
          ))}
        </div>
      )}

      {/* Lista de Venues del Continente Seleccionado */}
      {activeContinent && (
        <div className="space-y-4">
          <button onClick={() => setActiveContinent(null)} className="text-brand-blue text-sm hover:underline mb-4 inline-block">
            ← Volver a los continentes
          </button>
          
          <h2 className="text-xl font-bold text-white mb-4">Recintos en {activeContinent}</h2>

          {loadingVenues ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-blue" size={24} /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVenues.map(venue => (
                <div key={venue.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 hover:border-brand-blue transition-colors">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-brand-blue/10 flex items-center justify-center shrink-0">
                      <MapPin size={20} className="text-brand-blue" />
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-base leading-tight mb-1">{venue.name}</h3>
                      <p className="text-gray-500 text-sm mb-2">{venue.city ? `${venue.city}, ` : ''}{venue.country}</p>
                      <div className="flex items-center gap-2 text-xs font-mono text-gray-400 bg-[#111] px-2 py-1 rounded w-fit border border-[#222]">
                        <Users size={12} /> Cap: {venue.capacity?.toLocaleString() || 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
