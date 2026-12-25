import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EventCard from '../components/EventCard';
import { API_BASE } from '../data/venuePresets';

export default function Events() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/events/public`)
      .then(r => r.json())
      .then(d => setEvents(d.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-black mb-2">Eventos</h1>
        <p className="text-gray-500 font-mono text-sm mb-8">Descubre eventos y compra tus entradas</p>

        {loading ? (
          <p className="text-gray-500">Cargando eventos...</p>
        ) : events.length === 0 ? (
          <p className="text-gray-500">No hay eventos disponibles aún.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((e: any) => (
              <EventCard
                key={e.id}
                id={e.id}
                name={e.name}
                date={e.event_date}
                venueName={e.venue_name || 'Por definir'}
                imageUrl={e.promo_image_url}
                onClick={() => navigate(`/events/${e.id}`)}
                category={e.category || 'general'}
                organizerAlias={e.organizer_alias || 'Organizador'}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
