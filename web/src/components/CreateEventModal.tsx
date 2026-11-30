import React, { useState, useEffect } from 'react';
import { X, ChevronRight, ChevronLeft, MapPin, Calendar, Clock, FileText, Users, Armchair, ShieldCheck, CheckCircle2 } from 'lucide-react';
import CustomDropdown from './CustomDropdown';

interface Props { isOpen: boolean; onClose: () => void; }

export default function CreateEventModal({ isOpen, onClose }: Props) {
  const [step, setStep] = useState(1);
  
  const [continent, setContinent] = useState('');
  const [country, setCountry] = useState('');
  const [venueId, setVenueId] = useState('');
  const [selectedVenue, setSelectedVenue] = useState<any>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  
  const [ticketType, setTicketType] = useState<'general' | 'seated' | null>(null);
  const [price, setPrice] = useState('');
  const [capacity, setCapacity] = useState('');

  const [continents, setContinents] = useState<any[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [venues, setVenues] = useState<any[]>([]);

  const API_URL = 'https://idkfree.onrender.com/api';

  // 1. Cargar continentes
  useEffect(() => {
    if (isOpen && continents.length === 0) {
      fetch(`${API_URL}/venues/continents`)
        .then(res => res.json())
        .then(data => setContinents(data.continents || []));
    }
  }, [isOpen]);

  // 2. Cargar países (Usando el nuevo endpoint)
  useEffect(() => {
    if (continent) {
      fetch(`${API_URL}/venues/countries?continent=${continent}`)
        .then(res => res.json())
        .then(data => {
          setCountries(data.countries || []);
          setCountry(''); // Resetear país al cambiar continente
          setVenues([]);
        });
    }
  }, [continent]);

  // 3. Cargar venues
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

  useEffect(() => {
    if (selectedVenue) setCapacity(selectedVenue.seated_capacity?.toString() || '0');
  }, [selectedVenue]);

  if (!isOpen) return null;

  const handleNext = () => setStep(s => Math.min(s + 1, 4));
  const handlePrev = () => setStep(s => Math.max(s - 1, 1));
  const handleSubmit = () => {
    alert('¡Evento creado exitosamente!');
    onClose();
  };

  // Opciones formateadas para el CustomDropdown
  const continentOptions = continents.map(c => ({ value: c.continent, label: `${c.continent} (${c.count} recintos)` }));
  const countryOptions = countries.map(c => ({ value: c, label: c }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        <div className="flex justify-between items-center p-5 border-b border-[#1a1a1a]">
          <h2 className="text-white font-bold text-lg flex items-center gap-2">
            <ShieldCheck size={20} className="text-brand-blue" /> Crear Nuevo Evento
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white"><X size={20} /></button>
        </div>

        <div className="flex px-5 pt-4 gap-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${step >= i ? 'bg-brand-blue' : 'bg-[#222]'}`} />
          ))}
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* PASO 1 */}
          {step === 1 && (
            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">1. CONTINENTE</label>
                <CustomDropdown 
                  options={continentOptions} 
                  value={continent} 
                  onChange={setContinent} 
                  placeholder="Elige un continente..." 
                />
              </div>
              {continent && (
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">2. PAÍS</label>
                  <CustomDropdown 
                    options={countryOptions} 
                    value={country} 
                    onChange={setCountry} 
                    placeholder="Elige un país..." 
                  />
                </div>
              )}
              {country && (
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">3. RECINTO</label>
                  <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                    {venues.map(v => (
                      <button key={v.id} onClick={() => { setVenueId(v.id); setSelectedVenue(v); }} className={`w-full text-left p-3 rounded-lg border flex items-center gap-3 transition-colors ${venueId === v.id ? 'border-brand-blue bg-brand-blue/10' : 'border-[#222] bg-[#111] hover:border-gray-500'}`}>
                        <MapPin size={16} className={venueId === v.id ? 'text-brand-blue' : 'text-gray-500'} />
                        <div>
                          <p className="text-white text-sm font-bold">{v.name}</p>
                          <p className="text-gray-500 text-xs">{v.city} · Cap: {v.seated_capacity}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PASO 2 (Sin cambios) */}
          {step === 2 && (
             <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
             <div>
               <label className="text-xs text-gray-400 font-mono mb-2 block flex items-center gap-2"><FileText size={14}/> NOMBRE DEL EVENTO</label>
               <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej: Concierto de Rock 2026" className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue" />
             </div>
             <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="text-xs text-gray-400 font-mono mb-2 block flex items-center gap-2"><Calendar size={14}/> FECHA</label>
                 <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue" />
               </div>
               <div>
                 <label className="text-xs text-gray-400 font-mono mb-2 block flex items-center gap-2"><Clock size={14}/> HORA</label>
                 <input type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue" />
               </div>
             </div>
             <div>
               <label className="text-xs text-gray-400 font-mono mb-2 block">DESCRIPCIÓN CORTA</label>
               <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe de qué trata el evento..." rows={3} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue resize-none" />
             </div>
           </div>
          )}

          {/* PASO 3 (Sin cambios) */}
          {step === 3 && (
             <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
             <label className="text-xs text-gray-400 font-mono mb-2 block">¿CÓMO SE VENDERÁN LAS ENTRADAS?</label>
             
             <button onClick={() => setTicketType('general')} className={`w-full p-4 rounded-xl border flex items-center gap-4 transition-colors ${ticketType === 'general' ? 'border-brand-blue bg-brand-blue/10' : 'border-[#222] bg-[#111] hover:border-gray-500'}`}>
               <div className="w-12 h-12 rounded-full bg-[#222] flex items-center justify-center"><Users size={24} className={ticketType === 'general' ? 'text-brand-blue' : 'text-gray-400'} /></div>
               <div className="text-left">
                 <h3 className="text-white font-bold">Entrada General / De Pie</h3>
                 <p className="text-gray-500 text-sm">Sin asientos numerados.</p>
               </div>
             </button>

             <button onClick={() => setTicketType('seated')} className={`w-full p-4 rounded-xl border flex items-center gap-4 transition-colors ${ticketType === 'seated' ? 'border-brand-blue bg-brand-blue/10' : 'border-[#222] bg-[#111] hover:border-gray-500'}`}>
               <div className="w-12 h-12 rounded-full bg-[#222] flex items-center justify-center"><Armchair size={24} className={ticketType === 'seated' ? 'text-brand-blue' : 'text-gray-400'} /></div>
               <div className="text-left">
                 <h3 className="text-white font-bold">Asientos Numerados</h3>
                 <p className="text-gray-500 text-sm">Editor visual de butacas.</p>
               </div>
             </button>
           </div>
          )}

          {/* PASO 4 (Sin cambios) */}
          {step === 4 && (
            <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
              <div className="bg-[#111] p-4 rounded-xl border border-[#222] mb-4">
                <p className="text-sm text-gray-400">Creando <strong className="text-white">{title}</strong> en <strong className="text-white">{selectedVenue?.name}</strong>.</p>
              </div>
              {ticketType === 'general' ? (
                <>
                  <div>
                    <label className="text-xs text-gray-400 font-mono mb-2 block">PRECIO (USD)</label>
                    <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-mono mb-2 block">CAPACIDAD</label>
                    <input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none focus:border-brand-blue" />
                  </div>
                </>
              ) : (
                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex flex-col items-center text-center gap-3">
                  <Armchair size={32} className="text-brand-blue" />
                  <h3 className="text-white font-bold">Editor de Asientos</h3>
                  <p className="text-sm text-blue-200">Deberás dibujar los asientos después de crear el borrador.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[#1a1a1a] flex justify-between bg-[#050505]">
          <button onClick={step === 1 ? onClose : handlePrev} className="px-6 py-2 text-gray-400 hover:text-white text-sm font-bold">
            {step === 1 ? 'Cancelar' : 'Atrás'}
          </button>
          
          {step < 4 ? (
            <button onClick={handleNext} disabled={(step === 1 && !venueId) || (step === 2 && (!title || !date)) || (step === 3 && !ticketType)} className="px-6 py-2 bg-brand-blue text-black rounded-lg font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              Siguiente <ChevronRight size={16} />
            </button>
          ) : (
            <button onClick={handleSubmit} className="px-6 py-2 bg-green-500 text-black rounded-lg font-bold text-sm">
              {ticketType === 'seated' ? 'Crear Borrador' : 'Publicar Evento'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
