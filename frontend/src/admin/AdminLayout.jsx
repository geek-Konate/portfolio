import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { getAdminSession, logoutAdmin } from '../services/api.js';
import './admin.css';
import SeoHead from '../premium/SeoHead.jsx';

const menu = [
  { path: '/admin', label: 'Vue d’ensemble', end: true, glyph: '◫' },
  { path: '/admin/projects', label: 'Projets', glyph: '▤' },
  { path: '/admin/labs', label: 'Engineering Lab', glyph: '◇' },
  { path: '/admin/articles', label: 'Articles', glyph: '▣' },
  { path: '/admin/cv', label: 'Constructeur CV', glyph: '◧' },
  { path: '/admin/media', label: 'Médiathèque', glyph: '▧' },
  { path: '/admin/profile', label: 'Mon profil', glyph: '◉' },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [state, setState] = useState('loading');
  const [logoutError, setLogoutError] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    getAdminSession().then(() => { if (active) setState('authenticated'); })
      .catch(() => { if (active) setState('unauthenticated'); });
    return () => { active = false; };
  }, []);

  async function handleLogout() {
    setLogoutError('');
    try { await logoutAdmin(); navigate('/admin/login', { replace: true }); }
    catch { setLogoutError('Déconnexion impossible. Recharge la page ou réessaie.'); }
  }

  if (state === 'loading') return <><SeoHead title="Administration" noIndex /><div className="admin-loading" role="status">Vérification de la session administrateur…</div></>;
  if (state === 'unauthenticated') return <Navigate to="/admin/login" replace />;

  return <div className="admin-shell"><SeoHead title="Administration" description="Espace privé du portfolio." noIndex />
    <aside className={`admin-sidebar ${open ? 'is-open' : ''}`} aria-label="Navigation administration">
      <Link className="admin-brand" to="/admin" onClick={() => setOpen(false)}><span className="admin-brand-logo">M.</span><span>ENGINEERING<small>CONTROL CENTER</small></span></Link>
      <div className="admin-side-section">GESTION DE CONTENU</div>
      <nav className="admin-side-nav">{menu.map((item) => <NavLink key={item.path} to={item.path} end={item.end} className={({ isActive }) => isActive ? 'is-current' : ''} onClick={() => setOpen(false)}><span aria-hidden="true">{item.glyph}</span>{item.label}</NavLink>)}</nav>
      <div className="admin-side-bottom"><span className="admin-session-indicator">● Session administrateur</span><Link to="/" target="_blank" rel="noopener noreferrer">Voir le portfolio ↗</Link><button type="button" onClick={handleLogout}>Se déconnecter</button></div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar"><button type="button" className="admin-menu-button" aria-label="Ouvrir ou fermer le menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>☰</button><span>Portfolio / Administration</span><span className="admin-topbar-right">{/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) ? "LOCAL DEVELOPMENT" : "PRODUCTION"} <span aria-hidden="true">●</span></span></header>
      {logoutError && <p role="alert" className="admin-notice admin-notice-error">{logoutError}</p>}
      <main className="admin-content"><Outlet /></main>
    </div>
  </div>;
}
