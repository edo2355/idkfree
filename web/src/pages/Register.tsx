import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithRedirect } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import MailIcon from '../assets/icons/mail.svg';
import LockIcon from '../assets/icons/lock.svg';
import LoaderIcon from '../assets/icons/loader-2.svg';
import GitHubIcon from '../assets/icons/brand-github.svg';
import UserIcon from '../assets/icons/user.svg';

const GITHUB_CLIENT_ID = 'Ov23liBae6z8fJbngE5q';
const GITHUB_REDIRECT_URI = 'https://idkfree-1.onrender.com/auth/callback';

export default function Register() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, name, alias: email.split('@')[0] }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al registrar');
      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };

  const handleGoogleRegister = async () => {
    setLoading(true); setError('');
    try { await signInWithRedirect(auth, googleProvider); } catch (err: any) { setError(err.message); setLoading(false); }
  };

  const handleGithubRegister = () => {
    const url = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=user:email&redirect_uri=${encodeURIComponent(GITHUB_REDIRECT_URI)}';
    window.location.assign(url);
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-[450px] bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8">
        <h2 className="text-3xl font-semibold text-white tracking-tight mb-2 text-center">Crear cuenta</h2>
        <p className="text-[#666] text-sm mb-6 text-center">Únete a la infraestructura de confianza.</p>

        {error && (<div className="bg-[#1a1a1a] border-l-2 border-red-500 text-red-500 p-3 text-xs mb-4 font-mono">{error}</div>)}

        <div className="space-y-3 mb-6">
          <button onClick={handleGoogleRegister} disabled={loading} className="w-full bg-white text-black font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 text-sm"><img src={MailIcon} className="w-4 h-4" alt="mail" /> Registrarse con Google</button>
          <button onClick={handleGithubRegister} className="w-full bg-[#24292e] text-white font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 text-sm"><img src={GitHubIcon} className="w-5 h-5 invert" alt="github" /> Registrarse con GitHub</button>
        </div>

        <div className="flex items-center gap-3 mb-6"><div className="flex-1 h-px bg-[#222]"></div><span className="text-[#666] text-xs font-mono">O úsa tu correo</span><div className="flex-1 h-px bg-[#222]"></div></div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div><label className="text-xs text-[#888] mb-2 block">Nombre</label>
            <div className="flex items-center bg-[#111] border border-[#222] focus-within-border-white rounded-lg p-3"><img src={UserIcon} className="w-4 h-4 mr-3 invert opacity-50" alt="user" />
              <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Tu nombre" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" /></div></div>
          <div><label className="text-xs text-[#888] mb-2 block">Correo Electrónico</label>
            <div className="flex items-center bg-[#111] border border-[#222] focus-within-border-white rounded-lg p-3"><img src={MailIcon} className="w-4 h-4 mr-3 invert opacity-50" alt="mail" />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@company.com" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" /></div></div>
          <div><label className="text-xs text-[#888] mb-2 block">Contraseña</label>
            <div className="flex items-center bg-[#111] border border-[#222] focus-within-border-white rounded-lg p-3"><img src={LockIcon} className="w-4 h-4 mr-3 invert opacity-50" alt="lock" />
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" /></div></div>
          <button type="submit" disabled={loading} className="w-full bg-white text-black font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 disabled:opacity-50 mt-4 text-sm">{loading ? <img src={LoaderIcon} className="w-4 h-4 animate-spin" alt="loading" /> : 'Registrarse'}</button>
        </form>

        <p className="text-[#444] text-[10px] mt-6 text-center font-mono">Al continuar, aceptas nuestros Términos y Privacidad.</p>
        <div className="text-center mt-4"><span className="text-[#666] text-sm">¿Ya tienes cuenta? </span><a href="/login" className="text-white hover:underline text-sm font-medium">Iniciar sesión</a></div>
      </div>
    </div>
  );
}
