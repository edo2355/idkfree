import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useAuthStore } from '../stores/authStore';
import { Mail, Loader2, ShieldCheck } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      // 1. Autenticarse con Firebase (Abre el popup de Google)
      const result = await signInWithPopup(auth, googleProvider);
      
      // 2. Obtener el Token de ID de Firebase
      const idToken = await result.user.getIdToken();

      // 3. Enviar el token a tu Backend en Render para validarlo y obtener tu propio JWT
      const res = await fetch('https://idkfree.onrender.com/api/auth/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Error validando el token en el servidor');

      // 4. Guardar la sesión en Zustand y navegar al catálogo
      login(data.accessToken, data.user);
      navigate('/catalog', { replace: true });

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error al iniciar sesión con Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 font-mono">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl p-8 text-center">
        
        <div className="flex justify-center mb-4">
            <ShieldCheck size={48} className="text-brand-blue" />
        </div>

        <h1 className="text-3xl font-bold text-white mb-2 tracking-widest">IDKMEDIA</h1>
        <p className="text-gray-500 text-sm mb-8">Acceso seguro al catálogo</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-500 p-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full bg-white text-black font-bold px-6 py-4 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-200 transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : <Mail size={20} />}
          {loading ? 'VERIFICANDO...' : 'CONTINUAR CON GOOGLE'}
        </button>

        <p className="text-gray-600 text-xs mt-6">
          Al continuar, verificas que eres una persona real y aceptas nuestros Términos y Privacidad.
        </p>
      </div>
    </div>
  );
}
