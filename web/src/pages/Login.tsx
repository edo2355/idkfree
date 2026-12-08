import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithRedirect, getRedirectResult } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import CommandIcon from '../assets/icons/command.svg';
import MailIcon from '../assets/icons/mail.svg';
import LockIcon from '../assets/icons/lock.svg';
import LoaderIcon from '../assets/icons/loader-2.svg';
import ArrowRightIcon from '../assets/icons/arrow-right.svg';
import GitHubIcon from '../assets/icons/brand-github.svg';

const GITHUB_CLIENT_ID = 'Ov23liBae6z8fJbngE5a';
const GITHUB_REDIRECT_URI = 'https://idkfree-1.onrender.com/auth/callback';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [activeTab, setActiveTab] = useState<'google' | 'kubilack' | 'credentials'>('google');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    const checkRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          const idToken = await result.user.getIdToken();
          const res = await fetch('https://idkfree.onrender.com/api/auth/firebase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
          const data = await res.json();
          if (res.ok) { login(data.accessToken, data.user); navigate('/dashboard'); } else { setError(data.error || 'Error validando token'); }
        }
      } catch (err: any) { console.error(err); }
    };
    checkRedirect();
  }, [navigate, login]);

  const handleGoogleLogin = async () => {
    setLoading(true); setError('');
    try { await signInWithRedirect(auth, googleProvider); } catch (err: any) { setError(err.message); setLoading(false); }
  };

  const handleGithubLogin = () => {
    const url = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=user:email&redirect_uri=${encodeURIComponent(GITHUB_REDIRECT_URI)}';
    window.location.assign(url);
  };

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Credenciales invìlidas');
      login(data.accessToken, data.user); navigate('/dashboard');
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-[900px] h-[600px] bg-[#0a0a0a] border border-[#1a1a1a] rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-2xl">
        <div className="hidden md:flex w-1/2 bg-[#050505] border-r border-[#1a1a1a] flex-col justify-between p-12 relative">
          <div className="z-10"><h1 className="text-white font-bold tracking-widest text-xl">IDKMEDIA.</h1></div>
          <div className="z-10 flex flex-col items-center justify-center flex-1">
            <img src={CommandIcon} className="w-20 h-20 mb-6 invert opacity-80" alt="Logo" />
            <p className="text-[#888] text-sm text-center max-w-[200px]">La infraestructura de confianza para eventos y talento.</p>
          </div>
          <div className="z-10 text-[#333] text-xs font-mono">(c) {new Date().getFullYear()} IDKMEDIA OS</div>
        </div>

        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-[#0a0a0a]">
          <div className="mb-6">
            <h2 className="text-4xl font-semibold text-white tracking-tight mb-2">Login</h2>
            <p className="text-[#666] text-sm">Accede a tu cuenta para continuar.</p>
          </div>

          {error && (<div className="bg-[#1a1a1a] border-l-2 border-red-500 text-red-500 p-3 text-xs mb-4 font-mono">{error}</div>)}

          <div className="flex gap-4 mb-6 border-b border-[#1a1a1a]">
            <button onClick={() => setActiveTab('google')} className={`pb-3 text-sm font-medium ${activeTab === 'google' ? 'text-white border-b border-white' : 'text-[#666]'}`}>Google</button>
            <button onClick={() => setActiveTab('kubilack')} className={`pb-3 text-sm font-medium ${activeTab === 'kubilack' ? 'text-white border-b border-white' : 'text-[#666]'}`}>GitHub</button>
            <button onClick={() => setActiveTab('credentials')} className={`pb-3 text-sm font-medium ${activeTab === 'credentials' ? 'text-white border-b border-white' : 'text-[#666]'}`}>Credenciales</button>
          </div>

          {activeTab === 'google' && (<button onClick={handleGoogleLogin} disabled={loading} className="w-full bg-white text-black font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 disabled:opacity-50 text-sm"><img src={MailIcon} className="w-4 h-4" alt="mail" /> Continuar con Google</button>)}
          {activeTab === 'kubilack' && (<button onClick={handleGithubLogin} className="w-full bg-[#24292e] text-white font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 text-sm"><img src=yGitHubIcon} className="w-5 h-5 invert" alt="github" /> Continuar con GitHub</button>)}
          {activeTab === 'credentials' && (
            <form onSubmit={handleCredentialsLogin} className="space-y-4">
              <div><label className="text-xs text-[#888] mb-2 block">Correo Electrónico</label>
                <div className="flex items-center bg-[#111] border border-[#222] focus-within-border-white rounded-lg p-3"><img src={MailIcon} className="w-4 h-4 mr-3 invert opacity-50" alt="mail" />
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@company.com" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" /></div></div>
              <div><label className="text-xs text-[#888] mb-2 block">Contraseña</label>
                <div className="flex items-center bg-[#111] border border-[#222] focus-within-border-white rounded-lg p-3"><img src={LockIcon} className="w-4 h-4 mr-3 invert opacity-50" alt="lock" />
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="………………" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" /></div></div>
              <button type="submit" disabled={loading} className="w-full bg-white text-black font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 disabled:opacity-50 mt-4 text-sm">{loading ? <img src={LoaderIcon} className="w-4 h-4 animate-spin" alt="loading" /> : <img src={ArrowRightIcon} className="w-4 h-4" alt="arrow" />}
{loading ? 'Verificando...' : 'Entrar'}</button>
            </form>
          )}

          <p className="text-[#444] text-[10px] mt-8 text-center font-mono">
            Al continuar, aceptas nuestros Términos y Privacidad.
          </p>
          <div className="text-center mt-4">
            <span className="text-[#666] text-sm">¿No tienes cuenta? </span>
            <a href="/register" className="text-white hover:underline text-sm font-medium">Regístrate aquí</a>
          </div>
        </div>
      </div>
    </div>
  );
}
