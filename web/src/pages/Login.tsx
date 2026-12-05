import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import { Mail, Lock, Loader2, ArrowRight, Command } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  
  const [activeTab, setActiveTab] = useState<'google' | 'credentials'>('google');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 font-sans selection:bg-white selection:text-black">
      
      <div className="w-full max-w-[900px] h-[600px] bg-[#0a0a0a] border border-[#1a1a1a] rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-2xl">
        
        {/* Panel Izquierdo (Branding) */}
        <div className="hidden md:flex w-1/2 bg-[#050505] border-r border-[#1a1a1a] flex-col justify-between p-12 relative">
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #333 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
          
          <div className="z-10">
            <h1 className="text-white font-bold tracking-widest text-xl">IDKMEDIA.</h1>
          </div>

          <div className="z-10 flex flex-col items-center justify-center flex-1">
            <Command size={80} className="text-white mb-6" strokeWidth={1} />
            <p className="text-[#888] text-sm text-center max-w-[200px]">
              La infraestructura de confianza para eventos y talento.
            </p>
         <[200~cd ~/idkfree/web
cat << 'EOF' > src/pages/Login.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import { Mail, Lock, Loader2, ArrowRight, Command } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  
  const [activeTab, setActiveTab] = useState<'google' | 'credentials'>('google');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 font-sans selection:bg-white selection:text-black">
      
      <div className="w-full max-w-[900px] h-[600px] bg-[#0a0a0a] border border-[#1a1a1a] rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-2xl">
        
        {/* Panel Izquierdo (Branding) */}
        <div className="hidden md:flex w-1/2 bg-[#050505] border-r border-[#1a1a1a] flex-col justify-between p-12 relative">
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #333 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
          
          <div className="z-10">
            <h1 className="text-white font-bold tracking-widest text-xl">IDKMEDIA.</h1>
          </div>

          <div className="z-10 flex flex-col items-center justify-center flex-1">
            <Command size={80} className="text-white mb-6" strokeWidth={1} />
            <p className="text-[#888] text-sm text-center max-w-[200px]">
              La infraestructura de confianza para eventos y talento.
            </p>
          </div>

          <div className="z-10 text-[#333] text-xs font-mono">
            © {new Date().getFullYear()} IDKMEDIA OS
          </div>
        </div>

        {/* Panel Derecho (Formulario) */}
        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-[#0a0a0a]">
          
          <div className="mb-8">
            <h2 className="text-4xl font-semibold text-white tracking-tight mb-2">Login</h2>
            <p className="text-[#666] text-sm">Accede a tu cuenta para continuar.</p>
          </div>

          {error && (
            <div className="bg-[#1a1a1a] border-l-2 border-red-500 text-red-500 p-3 text-xs mb-6 font-mono">
              {error}
            </div>
          )}

          <div className="flex gap-6 mb-8 border-b border-[#1a1a1a]">
            <button onClick={() => setActiveTab('google')} className={`pb-3 text-sm font-medium transition-colors ${activeTab === 'google' ? 'text-white border-b border-white' : 'text-[#666] hover:text-[#999]'}`}>Google</button>
            <button onClick={() => setActiveTab('credentials')} className={`pb-3 text-sm font-medium transition-colors ${activeTab === 'credentials' ? 'text-white border-b border-white' : 'text-[#666] hover:text-[#999]'}`}>Credenciales</button>
          </div>

          {activeTab === 'google' ? (
            <button onClick={handleGoogleLogin} disabled={loading} className="w-full bg-white text-black font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 hover:bg-gray-200 transition-colors disabled:opacity-50 text-sm">
              {loading ? <Loader2 className="animate-spin" size={18} /> : <Mail size={18} />}
              {loading ? 'Conectando...' : 'Continuar con Google'}
            </button>
          ) : (
            <form onSubmit={handleCredentialsLogin} className="space-y-5">
              <div>
                <label className="text-xs text-[#888] mb-2 block">Correo Electrónico</label>
                <div className="flex items-center bg-[#111] border border-[#222] focus-within:border-white rounded-lg p-3 transition-colors">
                  <Mail size={18} className="text-[#666] mr-3" />
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@company.com" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" />
                </div>
              </div>
              <div>
                <label className="text-xs text-[#888] mb-2 block">Contraseña</label>
                <div className="flex items-center bg-[#111] border border-[#222] focus-within:border-white rounded-lg p-3 transition-colors">
                  <Lock size={18} className="text-[#666] mr-3" />
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" className="bg-transparent text-white outline-none w-full text-sm placeholder-[#444]" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-white text-black font-medium px-6 py-3.5 rounded-lg flex items-center justify-center gap-3 hover:bg-gray-200 transition-colors disabled:opacity-50 mt-4 text-sm">
                {loading ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
                {loading ? 'Verificando...' : 'Entrar'}
              </button>
            </form>
          )}

          <p className="text-[#444] text-[10px] mt-12 text-center font-mono">
            Al continuar, aceptas nuestros Términos y Privacidad.
          </p>
        </div>
      </div>
    </div>
  );
}
