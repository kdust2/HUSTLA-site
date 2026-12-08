import { useEffect, useState, type FormEvent } from 'react';
import { Link, Redirect, useLocation } from 'wouter';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
export const EMAIL_SENT_KEY = 'hustla-email-sent';

export function VerifyEmailPage() {
  const { user, needsVerification, verifyEmail, resendCode, signOut } = useAuth();
  const [, setLocation] = useLocation();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(EMAIL_SENT_KEY) === '0') {
        window.sessionStorage.removeItem(EMAIL_SENT_KEY);
        setError('We could not send the email just now. Tap “Send a new code” in a moment.');
      }
    } catch { /* storage can be unavailable */ }
  }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  if (user && !needsVerification) return <Redirect to={user.isAdmin ? '/admin' : '/dashboard'} />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      await verifyEmail(code.replace(/\s/g, ''));
      setLocation('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally { setBusy(false); }
  };
  const resend = async () => {
    setError(''); setInfo(''); setBusy(true);
    try {
      await resendCode();
      setInfo('A new code is on its way. Check your inbox and spam folder.');
      setCooldown(60);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'too_soon') setCooldown(45);
      setError(err instanceof Error ? err.message : 'Could not send a new code.');
    } finally { setBusy(false); }
  };

  return (
    <main className="auth-wrap">
      <div className="auth-panel">
        <Link className="brand" href="/" data-testid="link-verify-brand"><img src={`${basePath}/assets/hustla-mark.png`} alt="" /> HUSTLA</Link>
        <p className="auth-caption">Discover. Hustle. Earn.</p>
        <div className="auth-card">
          <form onSubmit={submit}>
            <h1 className="display auth-title">Check your email</h1>
            <p className="auth-text">We sent a 6-digit code to <strong data-testid="verify-email-address">{user?.email}</strong>. It expires in 15 minutes. Check your spam folder if you cannot see it.</p>
            <label htmlFor="verify-code" className="auth-label">Your code</label>
            <input id="verify-code" className="field code-input" data-testid="input-verify-code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d\s]/g, ''))} />
            {error && <div className="notice" role="alert" style={{ marginTop: 14 }}>{error}</div>}
            {info && <div className="admin-note" role="status" style={{ marginTop: 14 }}><p>{info}</p></div>}
            <button type="submit" className="btn btn-primary auth-wide" data-testid="button-verify" disabled={busy || code.replace(/\s/g, '').length !== 6}>{busy ? 'Please wait…' : 'Confirm my email'}</button>
            <button type="button" className="btn auth-wide" style={{ marginTop: 10 }} data-testid="button-resend-code" disabled={busy || cooldown > 0} onClick={() => void resend()}>{cooldown > 0 ? `Send a new code (${cooldown}s)` : 'Send a new code'}</button>
            <p className="auth-caption auth-center">Typed the wrong email? <Link href="/account" data-testid="link-verify-account">Delete this account</Link> and sign up again.</p>
            <p className="auth-caption auth-center"><button type="button" className="report-link" style={{ fontSize: 13 }} data-testid="button-verify-signout" onClick={() => void signOut()}>Sign out</button></p>
          </form>
        </div>
      </div>
    </main>
  );
}
