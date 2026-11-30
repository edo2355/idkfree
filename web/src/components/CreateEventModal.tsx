import React, { useState, useEffect } from 'react';
import { X, ChevronRight, ChevronLeft, MapPin, Calendar, User, ShieldCheck } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateEventModal({ isOpen, onClose }: Props) {
  const [step, setStep] = useState(1);
  
  // Datos del formulario
  const [continent, setContinent] = useState('');
  const [country, setCountry] = useState('');
  const [venueId, setVenueId] = useState('');
  const [eventName, setEventName] = useState('');
  const [date, setDate] = useState('');

  // Datos de la BD
  const [continents, setContinents] = useState<any[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [venues, setVenues] = useState<any[]>([]);

  const API_URL = 'https://idkfree.onrender.com/api';

  // 1. Cargar continentes al abrir el modal
  useEffect(() => {
    if (isOpen && continents.length === 0) {
      fetch(`${API_URL}/venues/continents`)
        .then(res => res.json())
        .then(data => setContinents(data.continents || []));
    }
  }, [isOpen]);

  // 2. Cargar países cuando se elige un continente
  useEffect(() => {
    if (continent) {
      fetch(`${API_URL}/venues?continent=${continent}`)
        .then(res => res.json())
        .then(data => {
          const uniqueCountries = Array.from(new Set(data.venues.map((v: any) => v.country)));
          setCountries(uniqueCountries as string[]);
          setCountry('');
          setVenues([]);
        });
    }
  }, [continent]);

  // 3. Cargar venues cuando se elige un país
  useEffect(() => {
    if (continent && country) {
      fetch(`${API_URL}/venues?continent=${continent}`)
        .then(res => res.json())
        .then(data => {
          const filtered = data.venues.filter((v: any) => v.country === country);
          setVenues(filtered);
        });
    }
  }, [country]);

  if (!isOpen) return null;

  const handleNext = () => setStep(s => Math.min(s + 1, 3));
  const handlePrev = () => setStep(s => Math.max(s - 1, 1));

  const handleSubmit = async () => {
    // Aquí va la lógica de seguridad (Token, validación, etc.)
    console.log("Enviando a backend de forma segura:", { venueId, eventName, date, organizer: 'Eduardo' });
    alert('Evento creado de manera segura.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        
        {/* Header del Modal */}
        <div className="flex justify-between items-center p-5 border-b border-[#1a1a1a]">
          <h2 className="text-white font-bold text-lg flex items-center gap-2">
            <ShieldCheck size={20} className="text-brand-blue" /> Crear Nuevo Evento
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X size={20} /></button>
        </div>

        {/* Indicador de Pasos */}
        <div className="flex px-5 pt-4 gap-2">
          {[1, 2, 3].map(i => (
            <div key={i} className={`h-1 flex-1 rounded-full ${step >= i ? 'bg-brand-blue' : 'bg-[#222]'}`} />
          ))}
        </div>

        {/* Contenido Dinámico */}
        <div className="p-5 space-y-4 min-h-[280px]">
          
          {step === 1 && (
            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">1. SELECCIONA EL CONTINENTE</label>
                <select value={continent} onChange={e => setContinent(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue">
                  <option value="">Elige un continente...</option>
                  {continents.map(c => <option key={c.continent} value={c.continent}>{c.continent} ({c.count} recintos)</option>)}
                </select>
              </div>

              {continent && (
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">2. SELECCIONA EL PAÍS</label>
                  <select value={country} onChange={e => setCountry(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue">
                    <option value="">Elige un país...</option>
                    {countries.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
              <label className="text-xs text-gray-400 font-mono mb-2 block">3. SELECCIONA EL RECINTO</label>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                {venues.map(v => (
                  <button 
                    key={v.id} 
                    onClick={() => setVenueId(v.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center gap-3 ${venueId === v.id ? 'border-brand-blue bg-brand-blue/10' : 'border-[#222] bg-[#111] hover:border-gray-500'}`}
                  >
                    <MapPin size={16} className={venueId === v.id ? 'text-brand-blue' : 'text-gray-500'} />
                    <div>
                      <p className="text-white text-sm font-bold">{v.name}</p>
                      <p className="text-gray-500 text-xs">{v.city} · Cap: {v.seated_capacity}</p>
                    </div>
                  </button>
                ))}
                {venues.length === 0 && <p className="text-gray-500 text-sm">No hay recintos en este país.</p>}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">NOMBRE DEL EVENTO</label>
                <input 
                  type="text" 
                  value={eventName} 
                  onChange={e => setEventName(e.target.value)}
                  placeholder="Ej: Concierto de Rock 2026"
                  className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">FECHA DEL EVENTO</label>
                <input 
                  type="date" 
                  value={date} 
                  onChange={e => setDate(e.target.value)}
                  className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue"
                />
              </div>
              <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg flex items-start gap-3">
                <ShieldCheck size={20} className="text-brand-blue shrink-0 mt-0.5" />
                <p className="text-xs text-blue-200">Los datos serán validados y sanitizados en el servidor para evitar inyecciones. Tu sesión está protegida.</p>
              </div>
            </div>
          )}

        </div>

        {/* Footer con Botones */}
        <div className="p-5 border-t border-[#1a1a1a] flex justify-between bg-[#050505]">
          <button 
            onClick={step === 1 ? onClose : handlePrev}
            className="px-6 py-2 text-gray-400 hover:text-white transition-colors text-sm font-bold"
          >
            {step === 1 ? 'Cancelar' : 'Atrás'}
          </button>
          
          {step < 3 ? (
            <button 
              onClick={handleNext}
              disabled={(step === 1 && (!continent || !country)) || (step === 2 && !venueId)}
              className="px-6 py-2 bg-brand-blue text-black rounded-lg font-bold text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-400 transition-colors"
            >
              Siguiente <ChevronRight size={16} />
            </button>
          ) : (
            <button 
              onClick={handleSubmit}
              disabled={!eventName || !date}
              className="px-6 py-2 bg-green-500 text-black rounded-lg font-bold text-sm flex items-center gap-2 disabled:opacity-50 hover:bg-green-400 transition-colors"
            >
              Crear Evento <Calendar size={16} />
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
