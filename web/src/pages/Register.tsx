import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithRedirect, getRedirectResult } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import LegalModal from '../components/LegalModal';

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
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  useEffect(() => {
    const checkRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          const idToken = await result.user.getIdToken();
          const res = await fetch('https://idkfree.onrender.com/api/auth/firebase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken })
          });
          const data = await res.json();
          if (res.ok) {
            login(data.accessToken, data.user);
            navigate('/dashboard');
          } else {
            setError(data.error || 'Error validando token');
          }
        }
      } catch (err) { console.error(err); }
    };
    checkRedirect();
  }, [navigate, login]);

  const handleGoogleRegister = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      setError(err.message || 'Error con Google');
      setLoading(false);
    }
  };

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

  const githubUrl = 'https://github.com/login/oauth/authorize?client_id=' + GITHUB_CLIENT_ID + '&scope=user:email&redirect_uri=' + encodeURIComponent(GITHUB_REDIRECT_URI);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-8 w-full max-w-md">
        <h1 className="text-white text-3xl font-bold mb-2">Crear cuenta</h1>
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 mb-6 text-left">
          <p className="text-xs text-yellow-500 font-medium mb-1">Aviso importante para usuarios en Cuba:</p>
          <p className="text-xs text-gray-400">Si te encuentras en Cuba, necesitarás una VPN activa para registrarte o iniciar sesión con Google o GitHub. Si no cuentas con una, por favor utiliza el registro con email y contraseña.</p>
        </div>
        <p className="text-gray-500 text-sm mb-6">Unete a IDKMEDIA</p>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <div className="space-y-3 mb-6">
          <button onClick={handleGoogleRegister} type="button" disabled={loading} className="w-full bg-white text-black font-medium p-3 rounded disabled:opacity-50">
            {loading ? 'Conectando...' : 'Registrarse con Google'}
          </button>
          <a href={githubUrl} className="w-full bg-[#24292e] text-white font-medium p-3 rounded flex items-center justify-center text-center block">
            Registrarse con GitHub
          </a>
          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 h-px bg-[#222]"></div>
            <span className="text-xs text-gray-500">O con email</span>
            <div className="flex-1 h-px bg-[#222]"></div>
          </div>
        </div>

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
