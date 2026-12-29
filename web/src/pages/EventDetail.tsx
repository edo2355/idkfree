import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Ticket, ArrowLeft } from 'lucide-react';
import { API_BASE } from '../data/venuePresets';
import { useAuthStore } from '../stores/authStore';

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const idemRef = useRef<string | null>(null);
  const token = useAuthStore((s) => s.token);

  const [event, setEvent] = useState<any>(null);
  const [availMap, setAvailMap] = useState<Record<string, number>>({});
  const [types, setTypes] = useState<any[]>([]);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!id) return;
    fetch(`${API_BASE}/events/${id}`)
      .then(r => r.json())
      .then(d => { setEvent(d.event); setTypes(d.ticket_types || []); })
      .catch(() => setEvent(null))
      .finally(() => setLoading(false));
  }, [id]);
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`${API_BASE}/events/${id}/availability`);
        if (!r.ok) return;
        const d = await r.json();
        if (cancelled) return;
        const map: Record<string, number> = {};
        (d.availability || []).forEach((a: any) => { map[a.ticket_type_id] = a.available; });
        setAvailMap(map);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [id]);


  const buy = async (tt: any) => {
    if (!token) { navigate('/login'); return; }
    const qty = selected[tt.id] || 1;
    setBuying(tt.id); setMsg('');
    try {
      if (!idemRef.current) {
        idemRef.current = (typeof crypto !== 'undefined' && (crypto as any).randomUUID)
          ? (crypto as any).randomUUID()
          : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      }
      const res = await fetch(`${API_BASE}/events/${id}/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': idemRef.current || '',
        },
        body: JSON.stringify({ ticket_type_id: tt.id, quantity: qty }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Error');
      if (d.payment_url) { window.location.href = d.payment_url; return; }
      idemRef.current = null;
        if (d.order_id) { navigate(`/order/${d.order_id}/status`); return; }
      setMsg(`✅ Compra creada.`);
    } catch (e: any) { setMsg(`❌ ${e.message}`); }
    finally { setBuying(null); }
  };

  if (loading) return <div className="min-h-screen bg-black text-white p-10">Cargando...</div>;
  if (!event) return <div className="min-h-screen bg-black text-white p-10">Evento no encontrado</div>;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-4xl mx-auto p-6">
        <button onClick={() => navigate('/events')} className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 text-sm">
          <ArrowLeft size={16} /> Volver a eventos
        </button>

        <h1 className="text-4xl font-black mb-3">{event.name}</h1>
        <div className="flex flex-col gap-1 text-gray-400 font-mono text-sm mb-8">
          <span className="flex items-center gap-2"><Calendar size={14} /> {new Date(event.event_date).toLocaleString('es-ES')}</span>
          <span className="flex items-center gap-2"><MapPin size={14} /> {event.venue_name} {event.venue_city ? '· ' + event.venue_city : ''}</span>
        </div>

        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Ticket size={20} /> Entradas disponibles</h2>

        {types.length === 0 ? (
          <p className="text-gray-500">El organizador aún no ha creado tipos de ticket.</p>
        ) : (
          <div className="space-y-3 mb-6">
            {types.map((tt: any) => (
              <div key={tt.id} className="bg-[#0a0a0a] border border-[#222] rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="font-bold">{tt.name}</div>
                  {tt.description && <p className="text-sm text-gray-500">{tt.description}</p>}
                  <div className="text-xs text-gray-500 font-mono mt-1">{(availMap[tt.id] ?? tt.available ?? Math.max(0, (tt.capacity || 0) - (tt.sold || 0)))} disponibles · máx {tt.max_per_order}/compra</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-brand-blue">{tt.currency} {tt.price}</div>
                  <div className="flex gap-2 mt-2">
                    <select
                      value={selected[tt.id] || 1}
                      onChange={(e) => setSelected({ ...selected, [tt.id]: Number(e.target.value) })}
                      className="bg-black border border-[#333] rounded px-2 py-1 text-sm"
                    >
                      {Array.from({ length: Math.min((availMap[tt.id] ?? tt.available ?? Math.max(0, (tt.capacity || 0) - (tt.sold || 0))), tt.max_per_order || 10) }, (_, i) => i + 1).map(n => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => buy(tt)}
                      disabled={buying === tt.id || (availMap[tt.id] ?? tt.available ?? Math.max(0, (tt.capacity || 0) - (tt.sold || 0))) <= 0}
                      className="bg-white text-black font-bold text-sm px-4 py-1 rounded hover:bg-brand-blue hover:text-white disabled:opacity-40"
                    >
                      {buying === tt.id ? 'Procesando...' : (availMap[tt.id] ?? tt.available ?? Math.max(0, (tt.capacity || 0) - (tt.sold || 0))) <= 0 ? 'Agotado' : 'Comprar'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {msg && <div className="bg-blue-900/30 border border-blue-700 text-blue-200 p-3 rounded-lg text-sm">{msg}</div>}
      </div>
    </div>
  );
}
