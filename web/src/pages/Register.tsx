import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export default function Register() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, alias: email.split('@')[0] })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-8 w-full max-w-md">
        <h1 className="text-white text-3xl font-bold mb-2">Crear cuenta</h1>
        <p className="text-gray-500 text-sm mb-6">Unete a IDKMEDIA</p>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
        <form onSubmit={submit}>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" required className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-3" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-3" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-4" />
          <button type="submit" disabled={loading} className="w-full bg-white text-black font-bold p-3 rounded">
            {loading ? 'Creando...' : 'Crear cuenta'}
          </button>
        </form>
        <p className="text-gray-500 text-sm mt-4 text-center">
          Ya tienes cuenta? <a href="/login" className="text-white underline">Inicia sesion</a>
        </p>
      </div>
    </div>
  );
}
