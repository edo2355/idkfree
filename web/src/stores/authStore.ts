import { create } from 'zustand';

interface AuthState {
  token: string | null;
  user: any | null;
  login: (token: string, user: any) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  // Al iniciar, leemos si hay un token guardado en el navegador
  token: localStorage.getItem('idk_token'),
  user: (function() {
    const raw = localStorage.getItem('idk_user');
    if (!raw || raw === 'undefined' || raw === 'null') return null;
    try { return JSON.parse(raw); } catch { localStorage.removeItem('idk_user'); return null; }
  })(),

  login: (token, user) => {
    localStorage.setItem('idk_token', token);
    const safeUser = user ?? null;
    if (safeUser === null) {
      localStorage.removeItem('idk_user');
    } else {
      try { localStorage.setItem('idk_user', JSON.stringify(safeUser)); }
      catch { localStorage.removeItem('idk_user'); }
    }
    set({ token, user: safeUser });
  },

  logout: () => {
    localStorage.removeItem('idk_token');
    localStorage.removeItem('idk_user');
    set({ token: null, user: null });
  },
}));
