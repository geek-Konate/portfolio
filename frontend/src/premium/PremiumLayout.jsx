import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLabs } from './useLabs.js';
import { useProfile } from './useProfile.js';
import './premium.css';

const navigation = [
  ['/', 'Accueil'],
  ['/projects', 'Projets'],
  ['/lab', 'Engineering Lab'],
  ['/articles', 'Articles'],
  ['/cv', 'CV'],
  ['/about', 'À propos'],
  ['/contact', 'Contact'],
];

export default function PremiumLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef(null);
  const previousPath = useRef(location.pathname);
  const profile = useProfile();
  const labState = useLabs();
  const displayName = profile?.display_name || 'Mamadou Konaté';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (previousPath.current !== location.pathname) {
      mainRef.current?.focus({ preventScroll: true });
    }
    previousPath.current = location.pathname;
  }, [location.pathname]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="premium-shell" onKeyDown={(event) => { if (event.key === 'Escape') closeMenu(); }}>
      <div className="bg-grid-pattern" aria-hidden="true" />
      <a className="skip-link" href="#main-content">Aller au contenu</a>

      <header className="premium-header">
        <div className="premium-container premium-header-inner">
          <Link className="premium-brand" to="/" aria-label="Portfolio, retour à l'accueil" onClick={closeMenu}>
            <span className="premium-brand-icon">M<span>.</span></span>
            <span className="premium-brand-type">
              <span className="premium-brand-name">{displayName.toUpperCase()}</span>
              <small>DEV · DEPLOY · OPERATE</small>
            </span>
          </Link>

          <nav id="premium-navigation" className="premium-nav" aria-label="Navigation principale">
            {navigation.map(([url, label]) => (
              <NavLink
                key={url}
                end={url === '/'}
                to={url}
                onClick={closeMenu}
                className={({ isActive }) => `nav-link-pill${isActive ? ' active' : ''}`}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="premium-header-actions">
            <Link className="premium-header-cta" to="/contact" onClick={closeMenu}>
              <span>Travaillons ensemble</span>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
              </svg>
            </Link>
            <button
              className="premium-menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={menuOpen}
              aria-controls="premium-mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="premium-mobile-menu" className="premium-mobile-menu">
            {navigation.map(([url, label]) => (
              <NavLink
                key={url}
                end={url === '/'}
                to={url}
                onClick={closeMenu}
                className={({ isActive }) => `premium-mobile-link${url === '/contact' ? ' is-contact' : ''}${isActive ? ' is-active' : ''}`}
              >
                {url === '/contact' ? `${label} ↗` : label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main id="main-content" className="premium-main" ref={mainRef} tabIndex={-1}>
        <Outlet context={{ profile, labState }} />
      </main>

      <footer className="premium-footer">
        <div className="premium-container premium-footer-inner">
          <div>
            <Link className="footer-brand" to="/">{displayName}<span>.</span></Link>
            <p className="footer-tagline">Développement Full-Stack, Infrastructure Kubernetes &amp; Sécurité.</p>
          </div>
          <div className="footer-links">
            <Link to="/projects">Projets</Link>
            <Link to="/lab">Engineering Lab</Link>
            <Link to="/articles">Articles</Link>
            <Link to="/cv">CV</Link>
            <Link to="/about">À propos</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
