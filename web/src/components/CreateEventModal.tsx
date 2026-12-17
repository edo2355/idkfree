import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import XIcon from '../assets/icons/x.svg';
import ChevronRightIcon from '../assets/icons/chevron-right.svg';
import ChevronLeftIcon from '../assets/icons/chevron-left.svg';
import MapPinIcon from '../assets/icons/map-pin.svg';
import CalendarIcon from '../assets/icons/calendar.svg';
import ClockIcon from '../assets/icons/clock.svg';
import UsersIcon from '../assets/icons/users.svg';
import ShieldCheckIcon from '../assets/icons/shield-check.svg';
import CircleCheckIcon from '../assets/icons/circle-check.svg';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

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
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const token = useAuthStore((s) => s.token);
  const API_URL = 'https://idkfree.onrender.com/api';

  useEffect(() => {
    if (isOpen && continents.length === 0) {
      fetch(`${API_URL}/venues/continents`).then(res => res.json()).then(data => setContinents(data.continents || []));
    }
  }, [isOpen]);

  useEffect(() => {
    if (continent) {
      fetch(`${API_URL}/venues/countries?continent=${continent}`).then(res => res.json()).then(data => {
        setCountries(data.countries || []);
        setCountry('');
        setVenues([]);
      });
    }
  }, [continent]);

  useEffect(() => {
    if (continent && country) {
      fetch(`${API_URL}/venues?continent=${continent}`)
        .then(res => res.json())
        .then(data => {
          // Blindaje: si data.venues no es un array, usamos uno vacío
          const list = Array.isArray(data?.venues) ? data.venues : [];
          const filtered = list.filter((v: any) => v.country === country);
          setVenues(filtered);
        })
        .catch(err => {
          console.error("Error cargando recintos:", err);
          setVenues([]);
        });
    }
  }, [country]);

  useEffect(() => {
    if (selectedVenue) setCapacity(selectedVenue.seated_capacity?.toString() || '0');
  }, [selectedVenue]);

  if (!isOpen) return null;
  const handleNext = () => setStep(s => Math.min(s + 1, 4));
  const handlePrev = () => setStep(s => Math.max(s - 1, 1));
  const handleSubmit = async () => {
    if (!title || !venueId || !date) {
      setSubmitError('Título, fecha y recinto son requeridos');
      return;
    }
    if (!token) {
      setSubmitError('Sesión expirada. Inicia sesión de nuevo.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      const eventDateTime = time ? `${date}T${time}:00` : date;
      const res = await fetch(`${API_URL}/ticketing/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          venueId,
          name: title,
          date: eventDateTime,
          category: ticketType || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error creando evento');
      alert('¡Evento creado exitosamente!');
      onClose();
    } catch (e: any) {
      setSubmitError(e?.message || 'Error de red');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#0a0a0a] border border-[#222] rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-5 border-b border-[#1a1a1a]">
          <h2 className="text-white font-bold text-lg flex items-center gap-2">
            <img src={ShieldCheckIcon} className="w-5 h-5 invert" alt="shield" />
            Crear Nuevo Evento
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            <img src={XIcon} className="w-5 h-5 invert" alt="close" />
          </button>
        </div>

                {submitError && (
          <div className="mx-5 mt-3 p-2 bg-red-900/30 border border-red-700 text-red-300 text-sm rounded">
            {submitError}
          </div>
        )}
<div className="flex px-5 pt-4 gap-2">
          {[1, 2, 3, 4].map(i => (<div key={i} className={`h-1 flex-1 rounded-full ${step >= i ? 'bg-white' : 'bg-[#222]'}`} />))}
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">1. CONTINENTE</label>
                <select value={continent} onChange={e => setContinent(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none">
                  <option value="">Elige un continente...</option>
                  {continents.map(c => <option key={c.continent} value={c.continent}>{c.continent}</option>)}
                </select>
              </div>
              {continent && (
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">2. PAÍS</label>
                  <select value={country} onChange={e => setCountry(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none">
                    <option value="">Elige un país...</option>
                    {countries.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
              {country && (
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">3. RECINTO</label>
                  <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                    {venues.map(v => (
                      <button key={v.id} onClick={() => { setVenueId(v.id); setSelectedVenue(v); }} className={`w-full text-left p-3 rounded-lg border flex items-center gap-3 ${venueId === v.id ? 'border-white bg-white/10' : 'border-[#222] bg-[#111]'}`}>
                        <img src={MapPinIcon} className="w-4 h-4 invert opacity-70" alt="pin" />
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

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">NOMBRE DEL EVENTO</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">FECHA</label>
                  <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="text-xs text-gray-400 font-mono mb-2 block">HORA</label>
                  <input type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none" />
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-400 font-mono mb-2 block">DESCRIPCIÓN</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none resize-none" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <label className="text-xs text-gray-400 font-mono mb-2 block">TIPO DE ENTRADA</label>
              <button onClick={() => setTicketType('general')} className={`w-full p-4 rounded-xl border flex items-center gap-4 ${ticketType === 'general' ? 'border-white bg-white/10' : 'border-[#222] bg-[#111]'}`}>
                <img src={UsersIcon} className="w-6 h-6 invert" alt="users" />
                <div className="text-left"><h3 className="text-white font-bold">Entrada General</h3><p className="text-gray-500 text-sm">Sin asientos numerados.</p></div>
              </button>
              <button onClick={() => setTicketType('seated')} className={`w-full p-4 rounded-xl border flex items-center gap-4 ${ticketType === 'seated' ? 'border-white bg-white/10' : 'border-[#222] bg-[#111]'}`}>
                <img src={CircleCheckIcon} className="w-6 h-6 invert" alt="seated" />
                <div className="text-left"><h3 className="text-white font-bold">Asientos Numerados</h3><p className="text-gray-500 text-sm">Editor visual.</p></div>
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="bg-[#111] p-4 rounded-xl border border-[#222]">
                <p className="text-sm text-gray-400">Creando <strong className="text-white">{title}</strong> en <strong className="text-white">{selectedVenue?.name}</strong>.</p>
              </div>
              {ticketType === 'general' && (
                <>
                  <div>
                    <label className="text-xs text-gray-400 font-mono mb-2 block">PRECIO</label>
                    <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 font-mono mb-2 block">CAPACIDAD</label>
                    <input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg outline-none" />
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="p-5 border-t border-[#1a1a1a] flex justify-between bg-[#050505]">
          <button onClick={step === 1 ? onClose : handlePrev} className="px-6 py-2 text-gray-400 hover:text-white text-sm font-bold">
            {step === 1 ? 'Cancelar' : 'Atrás'}
          </button>
          {step < 4 ? (
            <button onClick={handleNext} disabled={(step === 1 && !venueId) || (step === 2 && (!title || !date)) || (step === 3 && !ticketType)} className="px-6 py-2 bg-white text-black rounded-lg font-bold text-sm disabled:opacity-50">
              Siguiente
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={submitting} className="px-6 py-2 bg-green-500 text-black rounded-lg font-bold text-sm disabled:opacity-50">
              {submitting ? 'Creando...' : (ticketType === 'seated' ? 'Crear Borrador' : 'Publicar')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
