import { createContext, useContext, useState, ReactNode } from 'react';

type AuthContextType = {
  user: { id: string; email: string } | null;
  loading: boolean;
  signInAsGuest: () => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

const GUEST_USER = { id: 'guest', email: 'guest@local' };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const signInAsGuest = () => setUser(GUEST_USER);
  const signOut = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, loading: false, signInAsGuest, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
