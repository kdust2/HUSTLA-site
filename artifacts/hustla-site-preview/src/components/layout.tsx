import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Bell, Briefcase, CircleHelp, Compass, CreditCard, Home, LogOut, Megaphone, Menu, ShieldCheck, Trophy, User, Wallet, X, Zap } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useMode } from '@/lib/mode';
import { LegalLinks } from '@/components/LegalLinks';
import { api } from '@/lib/api';
import { useScrollReveal } from '@/lib/motion';

export function Brand() {
  return <Link href="/" className="brand" data-testid="link-brand-home"><img src={`${import.meta.env.BASE_URL}assets/hustla-mark.png`} alt="" /> HUSTLA</Link>;
}

export const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: Home },
  { href: '/explore', label: 'Explore tasks', icon: Compass },
  { href: '/campaigns', label: 'Campaigns', icon: Megaphone },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/how-it-works', label: 'How it works', icon: Zap },
  { href: '/pricing', label: 'Pricing', icon: CreditCard },
  { href: '/help', label: 'Help', icon: CircleHelp },
  { href: '/account', label: 'Account', icon: User },
];

export function NotificationBell() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    const load = () => { api<{ unread: number }>('/notifications').then((d) => { if (active) setCount(d.unread); }).catch(() => undefined); };
    load();
    const timer = window.setInterval(load, 60000);
    window.addEventListener('hustla-notifications', load);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('hustla-notifications', load); };
  }, []);
  return (
    <Link href="/notifications" className="bell" aria-label={count ? `Notifications, ${count} unread` : 'Notifications'} data-testid="link-notifications">
      <Bell size={18} aria-hidden="true" />
      {count > 0 && <span className="bell-badge" data-testid="bell-count">{count > 9 ? '9+' : count}</span>}
    </Link>
  );
}

export function ModeSwitch() {
  const { mode, setMode } = useMode();
  return (
    <div className="mode-switch" role="group" aria-label="Switch between Worker and Publisher">
      <button type="button" className={`worker${mode === 'worker' ? ' on' : ''}`} aria-pressed={mode === 'worker'} data-testid="button-mode-worker" onClick={() => setMode('worker')}><Briefcase size={15} aria-hidden="true" /> Worker</button>
      <button type="button" className={`publisher${mode === 'publisher' ? ' on' : ''}`} aria-pressed={mode === 'publisher'} data-testid="button-mode-publisher" onClick={() => setMode('publisher')}><Megaphone size={15} aria-hidden="true" /> Publisher</button>
    </div>
  );
}

function ModeBand() {
  const { mode } = useMode();
  return (
    <div className={`mode-band ${mode}`} data-testid="mode-band" role="status">
      {mode === 'worker' ? <Briefcase size={16} aria-hidden="true" /> : <Megaphone size={16} aria-hidden="true" />}
      <span><strong>You’re in {mode === 'worker' ? 'Worker' : 'Publisher'} mode.</strong> <span className="mode-band-copy">{mode === 'worker' ? 'Find tasks, apply and get paid for finished work.' : 'Post campaigns and get work done by real people.'}</span></span>
    </div>
  );
}

export function AppShell({ children, title, showMode = true }: { children: ReactNode; title: string; showMode?: boolean }) {
  useScrollReveal();
  const [location] = useLocation();
  const { user, signOut } = useAuth();
  const items = user?.isAdmin ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : navItems;
  showMode = showMode && !user?.isAdmin;
  const [menuOpen, setMenuOpen] = useState(false);
  const name = user?.name || 'HUSTLA member';
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => { setMenuOpen(false); }, [location]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="shell">
      {menuOpen && <div className="drawer-backdrop" data-testid="drawer-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside id="app-drawer" className={`sidebar ${menuOpen ? 'open' : ''}`} aria-label="Main menu">
        <div className="drawer-head">
          <Brand />
          <button className="icon-btn" aria-label="Close menu" data-testid="button-close-menu" onClick={() => setMenuOpen(false)}><X /></button>
        </div>
        <p className="side-kicker">Your workspace</p>
        <nav aria-label="Workspace navigation">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMenuOpen(false)} className={`side-link ${location === href ? 'active' : ''}`} aria-current={location === href ? 'page' : undefined} data-testid={`link-nav-${href.slice(1)}`}>
              <Icon /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-profile"><div className="avatar">{initials}</div><div className="profile-copy">{name}<small>{user?.isAdmin ? 'HUSTLA admin' : 'HUSTLA member'}</small></div></div>
          <button className="btn btn-small drawer-signout" data-testid="button-sign-out" onClick={() => signOut()}><LogOut size={14} /> Sign out</button>
        </div>
      </aside>
      <div className="main-area">
        <header className="app-topbar">
          <div className="topbar-left">
            <button className="menu-btn" aria-label="Open menu" aria-expanded={menuOpen} aria-controls="app-drawer" data-testid="button-menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button>
            <span className="crumb">Workspace <span aria-hidden="true">/</span> {title}</span>
          </div>
          <div className="top-actions">
            <span className="welcome">Good work starts here, {name.split(' ')[0]}.</span>
            {showMode && <ModeSwitch />}
            <NotificationBell />
            <div className="avatar top-avatar" aria-hidden="true">{initials}</div>
          </div>
        </header>
        {showMode && <ModeBand />}
        <main className="content page-in" key={location}>{children}<LegalLinks className="app-legal" /></main>
      </div>
    </div>
  );
}

export function Header({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-head"><div><span className="section-label">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
