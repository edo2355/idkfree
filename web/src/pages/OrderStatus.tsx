import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const API = import.meta.env.VITE_API_URL || 'https://idkfree.onrender.com';
type Status = 'pending' | 'paid' | 'failed' | 'cancelled';

export default function OrderStatus() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const token = useAuthStore(s => s.token);
  const [status, setStatus] = useState<Status>('pending');
  const [amount, setAmount] = useState('');
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!id || !token) return;
    let cancel = false;
    const poll = async () => {
      try {
        const r = await fetch(`${API}/api/orders/${id}/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!r.ok) return;
        const d = await r.json();
        if (cancel) return;
        setStatus(d.status || 'pending');
        if (d.amount) setAmount(String(d.amount));
        if (d.status === 'paid') setTimeout(() => nav('/wallet'), 1500);
      } catch {}
      finally { if (!cancel) setTries(t => t + 1); }
    };
    poll();
    const iv = setInterval(poll, 3000);
    const stop = setTimeout(() => clearInterval(iv), 5 * 60 * 1000);
    return () => { cancel = true; clearInterval(iv); clearTimeout(stop); };
  }, [id, token, nav]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white p-6">
      <div className="max-w-md w-full border border-white/10 rounded-2xl p-8 text-center">
        {status === 'pending' && (
          <>
            <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-6" />
            <h1 className="text-2xl font-bold mb-2">Verificando pago…</h1>
            <p className="text-white/60 text-sm">Si ya pagaste, esto se actualiza solo.</p>
            {amount && <p className="mt-4 text-white/80">Monto: <span className="font-mono font-bold">${amount}</span></p>}
            <p className="mt-6 text-xs text-white/30">intento #{tries}</p>
          </>
        )}
        {status === 'paid' && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h1 className="text-2xl font-bold mb-2">¡Pago confirmado!</h1>
            <p className="text-white/60 text-sm">Redirigiendo a tu wallet…</p>
          </>
        )}
        {status === 'failed' && (
          <>
            <div className="text-5xl mb-4">❌</div>
            <h1 className="text-2xl font-bold mb-2">Pago rechazado</h1>
            <button onClick={() => nav(-1)} className="mt-6 px-6 py-2 bg-white text-black rounded-lg font-medium">Volver</button>
          </>
        )}
      </div>
    </div>
  );
}
