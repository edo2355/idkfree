import React, { useState, useEffect } from 'react';
import { Search, MapPin, Users, Loader2, AlertCircle, ChevronDown, ChevronRight } from 'lucide-react';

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
  
  // Estado para el acordeón (qué país está abierto)
  const [expandedCountry, setExpandedCountry] = useState<string | null>(null);

  useEffect(() => {
    const fetchVenues = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); 
        
        const res = await fetch('https://idkfree.onrender.com/api/venues', { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          setVenues(data.venues || []);
        } else {
          setError('Error del servidor al cargar los recintos.');
        }
      } catch (err: any) {
        setError('Error de conexión. El servidor está despertando, intenta de nuevo.');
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

  // Agrupar por país (si no hay país, poner "Desconocido")
  const groupedByCountry = filteredVenues.reduce((acc, venue) => {
    const country = venue.country || 'Desconocido';
    if (!acc[country]) acc[country] = [];
    acc[country].push(venue);
    return acc;
  }, {} as Record<string, Venue[]>);

  const sortedCountries = Object.keys(groupedByCountry).sort();

  const toggleCountry = (country: string) => {
    if (expandedCountry === country) {
      setExpandedCountry(null);
    } else {
      setExpandedCountry(country);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1a1a1a] pb-4 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white font-mono tracking-tight flex items-center gap-3">
            <MapPin size={28} className="text-brand-blue" /> TICKETERA GLOBAL
          </h1>
          <p className="text-gray-500 text-sm mt-1">Explora {venues.length} recintos en {sortedCountries.length} países.</p>
        </div>
      </div>

      {/* Buscador */}
      <div className="flex items-center bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg px-4 py-3">
        <Search size={20} className="text-gray-500 mr-3" />
        <input 
          type="text" 
          placeholder="Buscar por país, ciudad o estadio..." 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
          className="bg-transparent outline-none text-sm w-full text-white" 
        />
      </div>

      {/* Lista en Cascada */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="animate-spin text-brand-blue" size={32} />
          <p className="text-gray-500 font-mono text-sm">Descargando 4,500+ recintos...</p>
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500 text-red-500 p-6 rounded-lg text-center flex flex-col items-center gap-3">
          <AlertCircle size={32} />
          <p className="font-bold">{error}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedCountries.map(country => {
            const countryVenues = groupedByCountry[country];
            const isExpanded = expandedCountry === country;
            
            return (
              <div key={country} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden">
                {/* Cabecera del País (Botón para desplegar) */}
                <button 
                  onClick={() => toggleCountry(country)}
                  className="w-full flex items-center justify-between p-4 hover:bg-[#111] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-blue/10 flex items-center justify-center">
                      {isExpanded ? <ChevronDown size={18} className="text-brand-blue" /> : <ChevronRight size={18} className="text-brand-blue" />}
                    </div>
                    <span className="text-white font-bold text-lg">{country}</span>
                    <span className="bg-[#1a1a1a] text-gray-400 text-xs py-1 px-2 rounded-full">
                      {countryVenues.length} recintos
                    </span>
                  </div>
                </button>

                {/* Lista de Venues del País (Si está abierto) */}
                {isExpanded && (
                  <div className="border-t border-[#1a1a1a] p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#050505]">
                    {countryVenues.map(venue => (
                      <div key={venue.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-4 hover:border-brand-blue transition-colors group">
                        <h3 className="text-white font-bold text-sm mb-1 group-hover:text-brand-blue transition-colors">{venue.name}</h3>
                        <p className="text-gray-500 text-xs mb-2">{venue.city || 'Ciudad desconocida'}</p>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-gray-400 bg-[#111] px-2 py-1 rounded w-fit border border-[#222]">
                          <Users size={10} /> Cap: {venue.capacity?.toLocaleString() || 'N/A'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
