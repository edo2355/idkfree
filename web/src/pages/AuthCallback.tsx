import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [status, setStatus] = useState('Procesando autenticación...');

  useEffect(() => {
    const code = searchParams.get('code');
    
    if (!code) {
      setStatus('Error: No se recibió código de autorización.');
      setTimeout(() => navigate('/login'), 3000);
      return;
    }

    const processLogin = async () => {
      try {
        // Enviamos el código al backend
        const res = await fetch('https://idkfree.onrender.com/api/auth/github', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
        
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Error validando código');

        // Guardamos la sesión y vamos al dashboard
        login(data.accessToken, data.user || { id: data.userId, alias: data.alias });
        navigate('/dashboard', { replace: true });
        
      } catch (err: any) {
        setStatus(`Error: ${err.message}`);
        setTimeout(() => navigate('/login'), 3000);
      }
    };

    processLogin();
  }, [searchParams, navigate, login]);

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center text-white font-sans">
      <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mb-6"></div>
      <p className="text-lg font-medium">{status}</p>
      <p className="text-sm text-gray-500 mt-2">Redirigiendo...</p>
    </div>
  );
}
