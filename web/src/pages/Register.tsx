import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useAuthStore } from '../stores/authStore';

const GOOGLE_CLIENT_ID = ((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID as string) || '';
const GOOGLE_READY = GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes('REEMPLAZA');
const GITHUB_CLIENT_ID = 'Ov23liBae6z8fJbngE5q';
const GITHUB_REDIRECT_URI = 'https://idkfree-1.onrender.com/auth/callback';

export default function Register() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      setError(err?.message || 'Error al registrarte con Google');
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, alias: email.split('@')[0] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const githubUrl =
    'https://github.com/login/oauth/authorize?client_id=' +
    GITHUB_CLIENT_ID +
    '&scope=user:email&redirect_uri=' +
    encodeURIComponent(GITHUB_REDIRECT_URI);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-8 w-full max-w-md">
        <h1 className="text-white text-3xl font-bold mb-2">Crear cuenta</h1>
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 mb-6 text-left">
          <p className="text-xs text-yellow-500 font-medium mb-1">Aviso para usuarios en Cuba:</p>
          <p className="text-xs text-gray-400">
            Si tienes problemas al registrarte con Google o GitHub, usa el registro con email y contraseña.
          </p>
        </div>
        <p className="text-gray-500 text-sm mb-6">Únete a IDKMEDIA</p>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <div className="space-y-3 mb-6">
          {GOOGLE_READY ? (
            <div className="flex justify-center">
              <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setError('Error al conectar con Google')}
                  theme="outline"
                  size="large"
                  shape="pill"
                  text="signup_with"
                  width={320}
                />
              </GoogleOAuthProvider>
            </div>
          ) : (
            <div className="text-xs text-yellow-600 text-center">
              Google OAuth no configurado (falta VITE_GOOGLE_CLIENT_ID)
            </div>
          )}

          <a
            href={githubUrl}
            className="w-full bg-[#24292e] text-white font-medium p-3 rounded flex items-center justify-center text-center block"
          >
            Registrarse con GitHub
          </a>
          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 h-px bg-[#222]"></div>
            <span className="text-xs text-gray-500">O con email</span>
            <div className="flex-1 h-px bg-[#222]"></div>
          </div>
        </div>

        <form onSubmit={submit}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tu nombre"
            required
            className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-3"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-3"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            className="w-full bg-[#111] border border-[#222] text-white p-3 rounded mb-4"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black font-bold p-3 rounded"
          >
            {loading ? 'Creando...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="text-gray-500 text-sm mt-4 text-center">
          ¿Ya tienes cuenta?{' '}
          <a href="/login" className="text-white underline">
            Inicia sesión
          </a>
        </p>
      </div>
    </div>
  );
}
