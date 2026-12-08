import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'wouter';
import { api } from '@/lib/api';
import { FLASH_KEY } from '@/lib/campaigns';
import { useAuth } from '@/lib/auth';
import { AppShell, Header } from '@/components/layout';

type AccountInfo = { user: { name: string; email: string; verified: boolean }; canDelete: boolean; blockers: string[] };

export function AccountPage() {
  const { forgetUser } = useAuth();
  const [, setLocation] = useLocation();
  const [info, setInfo] = useState<AccountInfo | null>(null);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    try { setInfo(await api<AccountInfo>('/account')); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not load your account.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    setDeleteError(''); setBusy(true);
    try {
      await api('/account/delete', { body: { password } });
      try { window.sessionStorage.setItem(FLASH_KEY, 'Your account has been deleted. You are welcome back any time.'); } catch { /* storage can be unavailable */ }
      forgetUser();
      setLocation('/sign-in');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete your account.');
      await load();
    } finally { setBusy(false); }
  };

  return (
    <AppShell title="Account">
      <Header eyebrow="Account" title="Your account." description="Your details, and the option to delete your account." />
      {error && <div className="notice" role="alert">{error}</div>}
      {!info && !error && <p className="auth-caption" role="status">Loading…</p>}
      {info && (
        <>
          <section className="surface wallet-panel" data-testid="account-details">
            <div className="surface-head"><h2>Your details</h2></div>
            <p className="wallet-help"><strong>Name:</strong> {info.user.name}</p>
            <p className="wallet-help"><strong>Email:</strong> {info.user.email} <span className={`pill ${info.user.verified ? 'pill-live' : 'pill-pending_review'}`} data-testid="account-verified">{info.user.verified ? 'Confirmed' : 'Not confirmed yet'}</span></p>
          </section>

          <section className="surface wallet-panel danger-zone" data-testid="delete-account">
            <div className="surface-head"><h2>Delete my account</h2></div>
            <p className="wallet-help">This cannot be undone. When you delete your account:</p>
            <ul className="blocker-list">
              <li><strong>Removed:</strong> your name, email address, mobile money number and notifications.</li>
              <li><strong>Kept, under “Deleted member”:</strong> money records, and the tasks and disputes you took part in. HUSTLA needs these for audits and so the other person&rsquo;s records stay correct.</li>
              <li>You can sign up again later with the same email, but you start from nothing.</li>
            </ul>
            {info.blockers.length > 0 ? (
              <div data-testid="delete-blockers">
                <div className="notice" role="alert">You cannot delete your account yet:</div>
                <ul className="blocker-list">{info.blockers.map((b) => <li key={b}>{b}</li>)}</ul>
              </div>
            ) : (
              <form onSubmit={remove} className="wallet-form">
                <label htmlFor="delete-password" className="auth-label">Confirm with your password</label>
                <input id="delete-password" className="field" data-testid="input-delete-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <label className="check-row"><input type="checkbox" data-testid="check-delete-sure" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>I understand my account will be deleted and this cannot be undone.</span></label>
                {deleteError && <div className="notice" role="alert" style={{ marginTop: 10 }}>{deleteError}</div>}
                <button type="submit" className="btn btn-danger" data-testid="button-delete-account" style={{ marginTop: 14 }} disabled={busy || !password || !sure}>{busy ? 'Deleting…' : 'Delete my account'}</button>
              </form>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
