import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, type ApiUser } from '@/lib/api';

type Auth = {
  user: ApiUser | null;
  loading: boolean;
  isSignedIn: boolean;
  /** True when HUSTLA can send email, so new members must confirm their address. */
  verificationRequired: boolean;
  /** Signed in, but still has to confirm their email with the code. */
  needsVerification: boolean;
  signIn: (email: string, password: string) => Promise<{ user: ApiUser; needsVerification: boolean }>;
  signUp: (input: { name: string; email: string; password: string; adminCode?: string }) => Promise<{ user: ApiUser; emailSent: boolean; needsVerification: boolean }>;
  signOut: () => Promise<void>;
  verifyEmail: (code: string) => Promise<void>;
  resendCode: () => Promise<void>;
  /** Used after the account is deleted on the server. */
  forgetUser: () => void;
};

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api<{ user: ApiUser | null; verificationRequired?: boolean }>('/auth/me')
      .then((data) => { if (active) { setUser(data.user); setVerificationRequired(!!data.verificationRequired); } })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await api<{ user: ApiUser; verificationRequired?: boolean }>('/auth/signin', { body: { email, password } });
    setUser(data.user);
    setVerificationRequired(!!data.verificationRequired);
    return { user: data.user, needsVerification: !!data.verificationRequired && !data.user.verified && !data.user.isAdmin };
  }, []);
  const signUp = useCallback(async (input: { name: string; email: string; password: string; adminCode?: string }) => {
    const data = await api<{ user: ApiUser; verificationRequired?: boolean; emailSent?: boolean }>('/auth/signup', { body: input });
    setUser(data.user);
    setVerificationRequired(!!data.verificationRequired);
    return { user: data.user, emailSent: !!data.emailSent, needsVerification: !!data.verificationRequired && !data.user.verified && !data.user.isAdmin };
  }, []);
  const signOut = useCallback(async () => {
    try { await api('/auth/signout', { method: 'POST', body: {} }); } catch { /* cookie may already be gone */ }
    setUser(null);
  }, []);
  const verifyEmail = useCallback(async (code: string) => {
    const data = await api<{ user: ApiUser }>('/auth/verify-email', { body: { code } });
    setUser(data.user);
  }, []);
  const resendCode = useCallback(async () => { await api('/auth/resend-code', { method: 'POST', body: {} }); }, []);
  const forgetUser = useCallback(() => setUser(null), []);

  const needsVerification = !!user && verificationRequired && !user.verified && !user.isAdmin;
  return (
    <Ctx.Provider value={{ user, loading, isSignedIn: !!user, verificationRequired, needsVerification, signIn, signUp, signOut, verifyEmail, resendCode, forgetUser }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): Auth {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
