import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = ((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID as string) || '';
const GOOGLE_READY = GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes('REEMPLAZA');

function useGsiReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const check = () => {
      if ((window as any)?.google?.accounts?.id) { setReady(true); return; }
      setTimeout(check, 200);
    };
    check();
  }, []);
  return ready;
}

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const gsiReady = useGsiReady();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      login(data.accessToken, data.user || { id: data.userId, alias: data.alias });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al autenticar con Google');
      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Error al iniciar con Google');
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-8 w-full max-w-md">
        <h1 className="text-white text-3xl font-bold mb-2">Login</h1>
        <p className="text-gray-500 text-sm mb-6">Accede a tu cuenta</p>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        {GOOGLE_READY ? (
          <div className="mb-4 flex justify-center">
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              {gsiReady ? (
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setError('Error al conectar con Google')}
                  theme="outline"
                  size="large"
                  shape="pill"
                  text="continue_with"
                  width={320}
                />
              ) : (
                <div className="h-[44px] w-[320px] flex items-center justify-center gap-2 rounded-full border border-[#2a2a2a] bg-[#111] text-gray-400 text-sm">
                  <span className="inline-block w-4 h-4 rounded-full border-2 border-gray-500 border-t-transparent animate-spin"></span>
                  Cargando Google...
                </div>
              )}
            </GoogleOAuthProvider>
          </div>
        ) : (
          <div className="mb-4 text-xs text-yellow-600 text-center">
            Google OAuth no configurado (falta VITE_GOOGLE_CLIENT_ID en web/.env)
          </div>
        )}

        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-[#1a1a1a]"></div>
          <span className="text-xs text-gray-600">o con email</span>
          <div className="h-px flex-1 bg-[#1a1a1a]"></div>
        </div>

        <form onSubmit={submit}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-3" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-4" />
          <button type="submit" disabled={loading} className="w-full bg-white text-black font-bold p-3 rounded">
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
        <p className="text-gray-500 text-sm mt-4 text-center">
          ¿No tienes cuenta? <a href="/register" className="text-white underline">Regístrate</a>
        </p>
      </div>
    </div>
  );
}
