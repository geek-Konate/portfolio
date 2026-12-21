import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LanguageProvider, useLanguage } from './i18n.jsx';
import { useLabs } from './useLabs.js';
import { useProfile } from './useProfile.js';
import RecruiterAssistant from './RecruiterAssistant.jsx';
import './premium.css';

function PremiumLayoutInner() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef(null);
  const previousPath = useRef(location.pathname);
  const profile = useProfile();
  const labState = useLabs();
  const { lang, setLang, t } = useLanguage();
  const displayName = profile?.display_name || 'Mamadou Konaté';

  const navigation = [
    ['/', t.nav.home],
    ['/projects', t.nav.projects],
    ['/lab', t.nav.lab],
    ['/articles', t.nav.articles],
    ['/cv', t.nav.cv],
    ['/about', t.nav.about],
    ['/contact', t.nav.contact],
  ];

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
      <a className="skip-link" href="#main-content">{t.skipToContent}</a>

      <header className="premium-header">
        <div className="premium-container premium-header-inner">
          <Link className="premium-brand" to="/" aria-label={t.brandAria} onClick={closeMenu}>
            <span className="premium-brand-icon">M<span>.</span></span>
            <span className="premium-brand-type">
              <span className="premium-brand-name">{displayName.toUpperCase()}</span>
              <small>DEV · DEPLOY · OPERATE</small>
            </span>
          </Link>

          <nav id="premium-navigation" className="premium-nav" aria-label={t.mainNavAria}>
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
            <div className="header-lang-switch" role="group" aria-label={t.langSwitchAria}>
              <button
                type="button"
                className={`header-lang-btn${lang === 'fr' ? ' is-active' : ''}`}
                aria-pressed={lang === 'fr'}
                onClick={() => setLang('fr')}
              >
                FR
              </button>
              <button
                type="button"
                className={`header-lang-btn${lang === 'en' ? ' is-active' : ''}`}
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
            <Link className="premium-header-cta" to="/contact" onClick={closeMenu}>
              <span>{t.nav.cta}</span>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
              </svg>
            </Link>
            <button
              className="premium-menu-toggle"
              type="button"
              aria-label={menuOpen ? t.closeMenu : t.openMenu}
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
            <div className="mobile-lang-row">
              <div className="header-lang-switch" role="group" aria-label={t.langSwitchAria}>
                <button
                  type="button"
                  className={`header-lang-btn${lang === 'fr' ? ' is-active' : ''}`}
                  aria-pressed={lang === 'fr'}
                  onClick={() => setLang('fr')}
                >
                  FR
                </button>
                <button
                  type="button"
                  className={`header-lang-btn${lang === 'en' ? ' is-active' : ''}`}
                  aria-pressed={lang === 'en'}
                  onClick={() => setLang('en')}
                >
                  EN
                </button>
              </div>
            </div>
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
            <p className="footer-tagline">{t.footer.tagline}</p>
          </div>
          <div className="footer-links">
            <Link to="/projects">{t.nav.projects}</Link>
            <Link to="/lab">{t.nav.lab}</Link>
            <Link to="/articles">{t.nav.articles}</Link>
            <Link to="/cv">{t.nav.cv}</Link>
            <Link to="/about">{t.nav.about}</Link>
            <Link to="/contact">{t.nav.contact}</Link>
          </div>
        </div>
      </footer>

      <RecruiterAssistant />
    </div>
  );
}

export default function PremiumLayout() {
  return (
    <LanguageProvider>
      <PremiumLayoutInner />
    </LanguageProvider>
  );
}
