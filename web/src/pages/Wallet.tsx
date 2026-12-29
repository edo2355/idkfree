import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import TicketCard from '../components/TicketCard';
import { Wallet as WalletIcon, Ticket } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { API_BASE } from '../data/venuePresets';

export default function Wallet() {
  const token = useAuthStore((s) => s.token);
  const [tickets, setTickets] = useState<any[]>([]);
  const [transferId, setTransferId] = useState<string | null>(null);
  const [transferEmail, setTransferEmail] = useState('');
  const [transferMsg, setTransferMsg] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/tickets/mine?prefetch=60`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setTickets(d.tickets || []))
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 border-b border-gray-200 dark:border-brand-border pb-4">
        <WalletIcon size={28} className="text-brand-blue" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-mono tracking-tight">MI WALLET</h1>
          <p className="text-gray-500 text-sm">Tus boletos digitales para eventos.</p>
        </div>
      </div>

      {loading && <p className="text-gray-500">Cargando...</p>}

      {!loading && tickets.length === 0 && (
        <div className="text-center py-12 border border-dashed border-gray-300 dark:border-brand-border rounded-lg">
          <Ticket size={48} className="text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500">No tienes tickets todavía.</p>
          <a href="/events" className="text-brand-blue text-sm mt-2 inline-block hover:underline">Explorar eventos →</a>
        </div>
      )}

      {!loading && tickets.length > 0 && (
        <div className="space-y-4">
          {tickets.map((t: any) => (
            <div key={t.id} className={`bg-white dark:bg-[#0a0a0a] border-2 rounded-2xl p-4 ${t.scanned_at ? 'border-gray-300 dark:border-gray-700 opacity-60' : 'border-brand-blue'}`}>
              <div className="flex gap-4 items-start">
                <div className="flex-1 min-w-0">
                  <TicketCard
                    eventName={t.event_name || 'Evento'}
                    eventDate={t.event_date || t.created_at}
                    venueName={t.venue_name || 'Venue'}
                    section={t.section_name || 'GA'}
                    row={t.row_name || 'GA'}
                    seat={t.seat_label || '1'}
                  />
                </div>
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div className="bg-white p-2 rounded-lg">
              <button onClick={() => { setTransferId(t.id); setTransferEmail(''); setTransferMsg(''); }}
                className="text-[10px] text-blue-600 hover:underline mt-1 block">Transferir</button>
              {transferId === t.id && (
                <div className="mt-1 p-2 border rounded-lg space-y-1">
                  <input type="email" placeholder="email receptor" value={transferEmail}
                    onChange={(e) => setTransferEmail(e.target.value)}
                    className="w-full text-[10px] p-1 border rounded" />
                  <div className="flex gap-1">
                    <button onClick={async () => {
                      setTransferBusy(true); setTransferMsg('');
                      try {
                        const r = await fetch(`${API_BASE}/tickets/${t.id}/transfer`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ recipient_email: transferEmail }),
                        });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.message || d.error || 'Error');
                        setTransferMsg('✅ ' + (d.message || 'OK'));
                        setTimeout(() => window.location.reload(), 1200);
                      } catch (e: any) { setTransferMsg('❌ ' + e.message); }
                      finally { setTransferBusy(false); }
                    }} disabled={transferBusy || !transferEmail}
                      className="flex-1 text-[10px] bg-blue-600 text-white rounded p-1 disabled:opacity-50">
                      {transferBusy ? '...' : 'Enviar'}</button>
                    <button onClick={() => setTransferId(null)} className="text-[10px] px-2 border rounded">×</button>
                  </div>
                  {transferMsg && <div className="text-[10px]">{transferMsg}</div>}
                </div>
              )}

                    <QRCode
                      value={(() => {
                        const f = (t as any).qr_future;
                        if (Array.isArray(f) && f.length) {
                          const now = Date.now();
                          let best = f[0], bestD = Math.abs(best.t - now);
                          for (const x of f) { const d = Math.abs(x.t - now); if (d < bestD) { best = x; bestD = d; } }
                          return `${(t as any).qr_payload || t.id}:${best.totp}`;
                        }
                        return (t as any).qr_display || t.qr_payload || t.id;
                      })()}
                      size={100}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-gray-500">
                    {t.scanned_at ? '✓ USADO' : 'VÁLIDO'}
                  </span>
                  <span className="text-xs font-mono text-brand-blue">
                    {t.currency} {t.price}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
