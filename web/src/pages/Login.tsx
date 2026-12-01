import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { Github, Loader2 } from 'lucide-react';

const GITHUB_CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID || 'Ov23liBae6z8fJbngE5q';
const REDIRECT_URI = 'https://idkfree-1.onrender.com/login'; // Asegúrate que coincida con tu GitHub

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const code = queryParams.get('code');

    if (code) {
      handleGitHubLogin(code);
    }
  }, [location]);

  const handleGitHubLogin = async (code: string) => {
    setLoading(true);
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Error al autenticar');

      login(data.accessToken, data.user);
      navigate('/catalog', { replace: true }); // Entra directo al catálogo
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleRedirect = () => {
    window.location.href = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=user:email&redirect_uri=${REDIRECT_URI}`;
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 font-mono">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8 text-center">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-widest">IDKMEDIA</h1>
        <p className="text-gray-500 text-sm mb-8">Acceso restringido al catálogo</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        <button
          onClick={handleRedirect}
          disabled={loading}
          className="w-full bg-white text-black font-bold px-6 py-4 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-200 transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : <Github size={20} />}
          {loading ? 'AUTENTICANDO...' : 'CONTINUAR CON GITHUB'}
        </button>

        <p className="text-gray-600 text-xs mt-6">
          Al continuar, verificas que eres una persona real y aceptas nuestros Términos y Privacidad.
        </p>
      </div>
    </div>
  );
}
