import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { useAuthStore } from '../stores/authStore';
import { API_BASE } from '../data/venuePresets';
import { Ticket, Calendar, MapPin } from 'lucide-react';

export default function MyTickets() {
  const token = useAuthStore((s) => s.token);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/tickets/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setTickets(d.tickets || []))
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-black mb-2 flex items-center gap-3"><Ticket size={32} /> Mis Tickets</h1>
        <p className="text-gray-500 font-mono text-sm mb-8">Presenta el QR en la entrada del evento</p>

        {loading ? (
          <p className="text-gray-500">Cargando...</p>
        ) : tickets.length === 0 ? (
          <p className="text-gray-500">No tienes tickets aún.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tickets.map((t: any) => (
              <div key={t.id} className={`bg-[#0a0a0a] border rounded-xl p-5 ${t.scanned_at ? 'border-gray-700 opacity-60' : 'border-brand-blue'}`}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-xs text-gray-500 font-mono uppercase">TICKET</div>
                    <div className="font-bold text-lg">{t.section_name}</div>
                    <div className="text-xs text-gray-400 font-mono">{t.seat_label}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono text-gray-400">{t.currency} {t.price}</div>
                    {t.scanned_at && <span className="text-xs text-gray-500">✓ Usado</span>}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg inline-block mb-3">
                  <QRCode value={t.qr_payload || t.id} size={120} />
                </div>
                <div className="text-xs text-gray-500 font-mono">
                  <div className="flex items-center gap-2"><Calendar size={12} /> {new Date(t.created_at).toLocaleDateString()}</div>
                  <div className="flex items-center gap-2 mt-1"><MapPin size={12} /> {t.venue_name}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
