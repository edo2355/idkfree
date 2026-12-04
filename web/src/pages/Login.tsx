import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import { Mail, Lock, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  
  const [activeTab, setActiveTab] = useState<'google' | 'credentials'>('google');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Estados para credenciales
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      const res = await fetch('https://idkfree.onrender.com/api/auth/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error validando token');

      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Error al conectar con Google');
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Credenciales inválidas');

      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 font-mono">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-[#1a1a1a] oun[200~cd ~/idkfree/web
cat << 'EOF' > src/pages/Login.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import { Mail, Lock, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  
  const [activeTab, setActiveTab] = useState<'google' | 'credentials'>('google');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Estados para credenciales
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      const res = await fetch('https://idkfree.onrender.com/api/auth/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error validando token');

      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Error al conectar con Google');
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('https://idkfree.onrender.com/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Credenciales inválidas');

      login(data.accessToken, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 font-mono">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8">
        
        <div className="flex justify-center mb-6">
          <ShieldCheck size={48} className="text-brand-blue" />
        </div>
        <h1 className="text-3xl font-bold text-white text-center mb-2 tracking-widest">IDKMEDIA</h1>
        <p className="text-gray-500 text-sm text-center mb-8">Acceso a la plataforma</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded-lg text-sm mb-6 text-center">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab('google')} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'google' ? 'bg-brand-blue text-black' : 'bg-[#111] text-gray-400'}`}>Google</button>
          <button onClick={() => setActiveTab('credentials')} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-colors ${activeTab === 'credentials' ? 'bg-brand-blue text-black' : 'bg-[#111] text-gray-400'}`}>Credenciales</button>
        </div>

        {activeTab === 'google' ? (
          <button onClick={handleGoogleLogin} disabled={loading} className="w-full bg-white text-black font-bold px-6 py-4 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-200 transition-colors disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" size={20} /> : <Mail size={20} />}
            {loading ? 'CONECTANDO...' : 'CONTINUAR CON GOOGLE'}
          </button>
        ) : (
          <form onSubmit={handleCredentialsLogin} className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">CORREO ELECTRÓNICO</label>
              <div className="flex items-center bg-[#111] border border-[#333] rounded-lg p-3">
                <Mail size={18} className="text-gray-500 mr-3" />
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="user@idkmedia.os" className="bg-transparent text-white outline-none w-full text-sm" />
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">CONTRASEÑA</label>
              <div className="flex items-center bg-[#111] border border-[#333] rounded-lg p-3">
                <Lock size={18} className="text-gray-500 mr-3" />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" className="bg-transparent text-white outline-none w-full text-sm" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-brand-blue text-black font-bold px-6 py-4 rounded-xl flex items-center justify-center gap-3 hover:bg-blue-400 transition-colors disabled:opacity-50">
              {loading ? <Loader2 className="animate-spin" size={20} /> : <ArrowRight size={20} />}
              {loading ? 'VERIFICANDO...' : 'INICIAR SESIÓN'}
            </button>
          </form>
        )}

        <p className="text-gray-600 text-xs mt-8 text-center">
          Al continuar, aceptas nuestros Términos y Privacidad.
        </p>
      </div>
    </div>
  );
}
