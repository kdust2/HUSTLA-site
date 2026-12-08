import { useState, type FormEvent, type ReactNode } from 'react';
import { Route, Switch, Redirect, Router as WouterRouter, useLocation, Link } from 'wouter';
import { HomePage } from '@/pages/HomePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ExplorePage } from '@/pages/ExplorePage';
import { NewCampaignPage } from '@/pages/NewCampaignPage';
import { CampaignsPage } from '@/pages/CampaignsPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { HowItWorksPage } from '@/pages/HowItWorksPage';
import { PricingPage } from '@/pages/PricingPage';
import { HelpPage } from '@/pages/HelpPage';
import { AdminPage } from '@/pages/AdminPage';
import { WalletPage } from '@/pages/WalletPage';
import { CampaignDetailPage } from '@/pages/CampaignDetailPage';
import { TaskPage } from '@/pages/TaskPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { VerifyEmailPage, EMAIL_SENT_KEY } from '@/pages/VerifyEmailPage';
import { AccountPage } from '@/pages/AccountPage';
import { FLASH_KEY } from '@/lib/campaigns';
import { TermsPage, PrivacyPage, RefundsPage, ComplaintsPage } from '@/pages/LegalPages';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ModeProvider } from '@/lib/mode';
import { ApiError } from '@/lib/api';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function Loading() {
  return <div className="auth-wrap"><div className="auth-panel"><p className="auth-caption" role="status">Loading…</p></div></div>;
}

function Protected({ children, admin = false, allowUnverified = false }: { children: ReactNode; admin?: boolean; allowUnverified?: boolean }) {
  const { user, isSignedIn, loading, needsVerification } = useAuth();
  if (loading) return <Loading />;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  // The admin account only uses the admin area; member pages are for member accounts.
  if (user?.isAdmin && !admin) return <Redirect to="/admin" />;
  // New members confirm their email with a code before using the platform.
  if (needsVerification && !allowUnverified) return <Redirect to="/verify-email" />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user, isSignedIn, loading, needsVerification } = useAuth();
  if (loading) return <Loading />;
  if (isSignedIn) return <Redirect to={user?.isAdmin ? '/admin' : needsVerification ? '/verify-email' : '/dashboard'} />;
  return <HomePage />;
}

function AuthScreen({ mode }: { mode: 'in' | 'up' }) {
  const { signIn, signUp, user, isSignedIn, loading, needsVerification } = useAuth();
  const [flash] = useState(() => { try { const text = window.sessionStorage.getItem(FLASH_KEY); if (text) window.sessionStorage.removeItem(FLASH_KEY); return text ?? ''; } catch { return ''; } });
  const [, setLocation] = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [needsAdminCode, setNeedsAdminCode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && isSignedIn) return <Redirect to={user?.isAdmin ? '/admin' : needsVerification ? '/verify-email' : '/dashboard'} />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = mode === 'in'
        ? await signIn(email.trim(), password)
        : await signUp({ name: name.trim() || email.split('@')[0], email: email.trim(), password, adminCode: needsAdminCode ? adminCode : undefined });
      if ('emailSent' in result && result.needsVerification && !result.emailSent) { try { window.sessionStorage.setItem(EMAIL_SENT_KEY, '0'); } catch { /* storage can be unavailable */ } }
      setLocation(result.user.isAdmin ? '/admin' : result.needsVerification ? '/verify-email' : '/dashboard');
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'admin_code_required' || err.code === 'admin_code_invalid')) setNeedsAdminCode(true);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-wrap">
      <div className="auth-panel">
        <Link className="brand" href="/" data-testid="link-auth-brand"><img src={`${basePath}/assets/hustla-mark.png`} alt="" /> HUSTLA</Link>
        <p className="auth-caption">Discover. Hustle. Earn.</p>
        <form onSubmit={submit} style={{ background: '#fffefa', borderRadius: 16, padding: 24, textAlign: 'left', boxShadow: '0 12px 40px #22314d1f' }}>
          <h1 className="display" style={{ fontSize: 28, margin: '0 0 4px' }}>{mode === 'in' ? 'Welcome back' : 'Make your next move'}</h1>
          <p className="auth-caption" style={{ marginTop: 0 }}>{mode === 'in' ? 'Sign in with your email and password.' : 'Create your HUSTLA account. It takes under a minute.'}</p>
          {mode === 'up' && <>
            <label htmlFor="auth-name" style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '12px 0 5px' }}>Your name</label>
            <input id="auth-name" className="field" data-testid="input-auth-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ama Mensah" required minLength={2} />
          </>}
          <label htmlFor="auth-email" style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '12px 0 5px' }}>Email</label>
          <input id="auth-email" className="field" data-testid="input-auth-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
          <label htmlFor="auth-password" style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '12px 0 5px' }}>Password</label>
          <input id="auth-password" className="field" data-testid="input-auth-password" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'up' ? 'At least 8 characters' : 'Your password'} required minLength={mode === 'up' ? 8 : 1} />
          {mode === 'in' && <p style={{ margin: '10px 0 0', fontSize: 13, textAlign: 'right' }}><Link href="/forgot-password" data-testid="link-forgot-password">Forgot password?</Link></p>}
          {mode === 'up' && needsAdminCode && <>
            <label htmlFor="auth-admin-code" style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '12px 0 5px' }}>Admin setup code</label>
            <input id="auth-admin-code" className="field" data-testid="input-auth-admin-code" type="password" autoComplete="off" value={adminCode} onChange={(e) => setAdminCode(e.target.value)} />
          </>}
          {flash && mode === 'in' && <div className="admin-note" role="status" style={{ marginTop: 14 }} data-testid="auth-flash"><p>{flash}</p></div>}
          {error && <div className="notice" role="alert" style={{ marginTop: 14 }}>{error}</div>}
          <button type="submit" className="btn btn-primary" data-testid="button-auth-submit" disabled={busy} style={{ width: '100%', marginTop: 18 }}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
          {mode === 'up' && <p className="auth-caption" style={{ textAlign: 'center', margin: '14px 0 0' }}>By creating an account you agree to the <Link href="/terms" data-testid="link-signup-terms">Terms</Link> and <Link href="/privacy" data-testid="link-signup-privacy">Privacy policy</Link>.</p>}
          <p className="auth-caption" style={{ textAlign: 'center', marginBottom: 0 }}>
            {mode === 'in'
              ? <>New here? <Link href="/sign-up" data-testid="link-to-sign-up">Create an account</Link></>
              : <>Already have an account? <Link href="/sign-in" data-testid="link-to-sign-in">Sign in</Link></>}
          </p>
        </form>
      </div>
    </main>
  );
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={() => <AuthScreen mode="in" />} />
      <Route path="/sign-up/*?" component={() => <AuthScreen mode="up" />} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/dashboard">{() => <Protected><DashboardPage /></Protected>}</Route>
      <Route path="/new-campaign">{() => <Protected><NewCampaignPage /></Protected>}</Route>
      <Route path="/explore">{() => <Protected><ExplorePage /></Protected>}</Route>
      <Route path="/campaigns">{() => <Protected><CampaignsPage /></Protected>}</Route>
      <Route path="/businesses"><Redirect to="/campaigns" /></Route>
      <Route path="/campaigns/:id">{() => <Protected><CampaignDetailPage /></Protected>}</Route>
      <Route path="/tasks/:id">{() => <Protected><TaskPage /></Protected>}</Route>
      <Route path="/notifications">{() => <Protected admin><NotificationsPage /></Protected>}</Route>
      <Route path="/verify-email">{() => <Protected allowUnverified><VerifyEmailPage /></Protected>}</Route>
      <Route path="/account">{() => <Protected allowUnverified><AccountPage /></Protected>}</Route>
      <Route path="/wallet">{() => <Protected><WalletPage /></Protected>}</Route>
      <Route path="/admin">{() => <Protected admin><AdminPage /></Protected>}</Route>
      <Route path="/terms" component={TermsPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/refunds" component={RefundsPage} />
      <Route path="/complaints" component={ComplaintsPage} />
      <Route path="/leaderboard">{() => <Protected><LeaderboardPage /></Protected>}</Route>
      <Route path="/creators"><Redirect to="/leaderboard" /></Route>
      <Route path="/how-it-works">{() => <Protected><HowItWorksPage /></Protected>}</Route>
      <Route path="/pricing">{() => <Protected><PricingPage /></Protected>}</Route>
      <Route path="/help">{() => <Protected><HelpPage /></Protected>}</Route>
      <Route><div className="auth-wrap"><div className="auth-panel"><h1 className="display">Page not found</h1><a className="btn btn-primary" href={basePath || '/'} data-testid="link-home-fallback">Back to HUSTLA</a></div></div></Route>
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <AuthProvider>
        <ModeProvider>
        <AppRoutes />
        </ModeProvider>
      </AuthProvider>
    </WouterRouter>
  );
}

export default App;
