'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSupabaseBrowser, isAuthEnabled } from './supabase-browser';
import type { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDevMode: boolean;
}

const AuthContext = createContext<AuthState>({ user: null, session: null, loading: true, isDevMode: true });

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, session: null, loading: true, isDevMode: !isAuthEnabled() });

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      // Dev mode — no auth configured, allow access
      setState({ user: null, session: null, loading: false, isDevMode: true });
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data }) => {
      setState({ user: data.session?.user ?? null, session: data.session, loading: false, isDevMode: false });
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setState((prev) => ({ ...prev, user: session?.user ?? null, session, loading: false }));
    });

    return () => subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
