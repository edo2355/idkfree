import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateEventModal from '../components/CreateEventModal';
import { Calendar, Plus, MapPin, Clock, Edit3, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

const API_URL = 'https://idkfree.onrender.com/api';

interface EventRow {
  id: string;
  name: string;
  event_date: string;
  status: string;
  venue_id?: string;
  category?: string;
}

export default function Ticketera() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const token = useAuthStore((s) => s.token);
  const navigate = useNavigate();

  const loadEvents = async () => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/ticketing/events`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error cargando eventos');
      // soporta array directo, {events: []} o {rows: []}
      const list = Array.isArray(data) ? data : (data.events || data.rows || []);
      setEvents(list);
    } catch (e: any) {
      setError(e?.message || 'Error de red');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line
  }, [token]);

  const deleteEvent = async (id: string) => {
    if (!confirm('¿Eliminar este evento? Esta acción no se puede deshacer.')) return;
    try {
      const res = await fetch(`${API_URL}/ticketing/events/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Error eliminando');
      loadEvents();
    } catch (e: any) {
      alert(e?.message || 'Error eliminando');
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return 'Sin fecha';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleString('es-ES', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch { return iso; }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center border-b border-gray-200 dark:border-[#1a1a1a] pb-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-mono flex items-center gap-3">
            <Calendar size={28} className="text-brand-blue" /> TICKETERA
          </h1>
          <p className="text-gray-500 text-sm mt-1">Gestiona tus eventos y venta de entradas.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-brand-blue text-black font-bold font-mono px-6 py-2 rounded-lg hover:bg-blue-400 transition-colors flex items-center gap-2"
        >
          <Plus size={16} /> CREAR EVENTO
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-300 p-4 rounded-xl flex items-center gap-2">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {loading && (
        <div className="text-center py-20 text-gray-600 dark:text-gray-400 flex items-center justify-center gap-2">
          <Loader2 size={20} className="animate-spin" /> Cargando eventos...
        </div>
      )}

      {!loading && events.length === 0 && !error && (
        <div className="text-center py-20 text-gray-500 font-mono border border-dashed border-gray-300 dark:border-[#333] rounded-xl">
          No tienes eventos creados aún.
        </div>
      )}

      {!loading && events.length > 0 && (
        <div className="grid gap-3">
          {events.map((ev) => (
            <div key={ev.id} className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#1a1a1a] rounded-xl p-4 hover:border-brand-blue transition-colors">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-gray-900 dark:text-white font-bold text-lg">{ev.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      ev.status === 'published' ? 'bg-green-900 text-green-300' :
                      ev.status === 'draft' ? 'bg-yellow-900 text-yellow-300' :
                      'bg-gray-800 text-gray-600 dark:text-gray-400'
                    }`}>
                      {ev.status || 'draft'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {formatDate(ev.event_date)}
                    </span>
                    {ev.venue_id && (
                      <span className="flex items-center gap-1">
                        <MapPin size={14} /> {ev.venue_id.slice(0, 12)}...
                      </span>
                    )}
                    {ev.category && (
                      <span className="text-xs bg-blue-900/40 text-blue-300 px-2 py-0.5 rounded">
                        {ev.category}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      try {
                        const mod = await import('../stores/authStore');
                        const tk = (mod as any).useAuthStore.getState().token;
                        const ep = ev.status === 'published' ? 'unpublish' : 'publish';
                        const base = (import.meta as any).env?.VITE_API_URL || 'https://idkfree.onrender.com/api';
                        const r = await fetch(`${base}/ticketing/events/${ev.id}/${ep}`, {
                          method: 'POST',
                          headers: { Authorization: `Bearer ${tk}` },
                        });
                        if (r.ok) window.location.reload();
                      } catch {}
                    }}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium text-white ${ev.status === 'published' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                  >{ev.status === 'published' ? 'Despublicar' : 'Publicar'}</button>
                  <button onClick={() => navigate(`/organizer/live/${ev.id}`)}
                    className="text-xs bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-lg font-medium"
                  >
                    En vivo
                  </button>
                  <button
                    onClick={() => navigate(`/organizer/wizard/${ev.id}`)}
                    className="text-xs bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg font-medium flex items-center gap-1"
                  >
                    <Edit3 size={12} /> Organizar recinto
                  </button>
                  <button
                    onClick={() => navigate(`/organizer/sponsors/${ev.id}`)}
                    className="text-xs bg-purple-600 hover:bg-purple-700 px-3 py-1.5 rounded-lg font-medium"
                  >
                    Sponsors
                  </button>
                  <button
                    onClick={() => deleteEvent(ev.id)}
                    className="text-xs text-red-400 hover:text-red-300 p-1.5"
                    title="Eliminar evento"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateEventModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); loadEvents(); }}
      />
    </div>
  );
}
