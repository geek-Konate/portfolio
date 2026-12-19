import ArticleBody from './ArticleBody.jsx';
import SeoHead from './SeoHead.jsx';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { getCv, getProject, getLab } from '../services/api.js';
import { translateCategory, translateLabStatus, useLanguage } from './i18n.jsx';
import { ProjectCollection, ProjectModal, SectionIntro } from './PremiumShared.jsx';
import { useProjects } from './useProjects.js';
import { filterProjects, projectFilters, projectMedia, projectTechnologies, safeExternalUrl } from './projectUtils.js';

const terminalCommands = [
  'kubectl get pods -n production',
  'docker buildx build --platform linux/amd64 .',
  'trivy image --severity HIGH,CRITICAL app:latest',
  'ansible-playbook k3s-cluster.yml --check',
];

const expertiseIcons = {
  software: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  infra: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
    </svg>
  ),
  security: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
};

function LabCards({ limit, labs, loading, error, retry }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  if (loading) return <div role="status" className="premium-lab-state">{t.lab.loading}</div>;
  if (error) return <div role="alert" className="premium-lab-state">{t.lab.error} <button type="button" onClick={retry}>{t.projects.retry}</button></div>;
  if (!labs.length) return <div className="premium-lab-state">{t.lab.empty}</div>;

  return (
    <div className="premium-lab-grid">
      {labs.slice(0, limit).map((lab, index) => (
        <button
          key={lab.slug}
          type="button"
          className="glass-card premium-lab-card"
          onClick={() => navigate('/lab', { state: { selectedSlug: lab.slug } })}
        >
          <div>
            <div className="lab-card-top">
              <span>{String(index + 1).padStart(2, '0')} / LAB</span>
              <span className="lab-card-arrow" aria-hidden="true">↗</span>
            </div>
            <p className="lab-card-category">{lab.category}</p>
            <h3 className="lab-card-title">{lab.title}</h3>
            <p className="lab-card-desc">{lab.description}</p>
          </div>
          <div className="lab-card-tags">
            {(lab.stack || []).slice(0, 3).map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>
        </button>
      ))}
    </div>
  );
}

export function HomePage() {
  const { t } = useLanguage();
  const { labState } = useOutletContext();
  const { projects, loading, error, retry } = useProjects();
  const [cmdIndex, setCmdIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const highlights = projects.slice(0, 3);
  const showLab = labState.loading || (!labState.error && labState.labs.length > 0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCmdIndex((prev) => (prev + 1) % terminalCommands.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="page-view active">
      <SeoHead title={t.home.seoTitle} description={t.home.seoDesc} />

      {/* Hero */}
      <section className="premium-hero-wrap">
        <div className="premium-container premium-hero">
          <div className="premium-hero-content fade-up-enter">
            <div className="premium-status">
              <span className="status-pulse" />
              <span>{t.home.status}</span>
            </div>

            <h1>
              {t.home.heroTitlePrefix} <span>{t.home.heroTitleAccent}</span>
            </h1>

            <p className="premium-hero-description">{t.home.heroDesc}</p>

            <div className="premium-actions">
              <Link to="/projects" className="premium-primary">
                <span>{t.home.exploreProjects}</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </Link>
              <Link to="/lab" className="premium-secondary">
                <span>{t.home.labBtn}</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true" className="text-cyan">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>

            <div className="premium-hero-bottom">
              <span className="hero-stack-dot hero-stack-dot--cyan">React · FastAPI</span>
              <span className="hero-stack-dot hero-stack-dot--indigo">Docker · Kubernetes (K3s)</span>
              <span className="hero-stack-dot hero-stack-dot--emerald">GitHub Actions · Trivy</span>
            </div>
          </div>

          <div className="premium-hero-showcase fade-up-enter fade-up-delay">
            <div className="hero-visual-glow-wrap">
              <div className="hero-visual-glow" aria-hidden="true" />
              <figure className="premium-hero-visual">
                <img
                  src="/img/devops-hero-y.png"
                  alt={t.home.heroAlt}
                  width="1672"
                  height="941"
                  fetchPriority="high"
                  decoding="async"
                />
                <div className="hero-visual-overlay" aria-hidden="true" />
                <figcaption>
                  <span className="hero-cap-dev">01 / DEV · ARCHITECTURE</span>
                  <span className="hero-cap-ops">02 / OPS · PRODUCTION</span>
                </figcaption>
              </figure>
            </div>

            <div className="hero-terminal-bar" aria-live="polite">
              <div className="hero-terminal-line">
                <span className="terminal-prompt">➜</span>
                <span className="terminal-host">k3s-cluster</span>
                <span className="terminal-sep">/</span>
                <span className="terminal-cmd">{terminalCommands[cmdIndex]}</span>
                <span className="terminal-cursor" aria-hidden="true" />
              </div>
              <span className="terminal-badge">READY · 99.9%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Projects Bento */}
      <section className="band-surface" aria-labelledby="projects-title">
        <div className="premium-container premium-section">
          <div className="premium-section-head">
            <div>
              <p className="premium-eyebrow">{t.home.projectsEyebrow}</p>
              <h2 id="projects-title">{t.home.projectsTitle}</h2>
            </div>
            <div className="premium-section-aside">
              <p>{t.home.projectsAside}</p>
              <Link className="premium-text-link" to="/projects">
                <span>{t.home.viewAll}</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </Link>
            </div>
          </div>
          <ProjectCollection projects={highlights} loading={loading} error={error} retry={retry} onSelect={setSelectedProject} />
        </div>
      </section>

      {/* Capabilities Bento */}
      <section className="band-border" aria-labelledby="expertise-title">
        <div className="premium-container premium-section">
          <div className="premium-section-head-simple">
            <p className="premium-eyebrow">{t.home.expertiseEyebrow}</p>
            <h2 id="expertise-title">{t.home.expertiseTitle}</h2>
          </div>
          <div className="premium-expertise-grid">
            {t.home.expertise.map((item) => (
              <div className="glass-card premium-expertise-card" key={item.number}>
                <div>
                  <div className="expertise-card-top">
                    <span className={`expertise-icon-box expertise-icon-box--${item.type}`}>{expertiseIcons[item.type]}</span>
                    <span className="expertise-num">{item.number}</span>
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.text}</p>
                </div>
                <div className={`expertise-tags expertise-tags--${item.type}`}>
                  {item.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering Lab Preview */}
      {showLab && (
        <section className="band-surface" aria-labelledby="labs-title">
          <div className="premium-container premium-section">
            <div className="premium-section-head">
              <div>
                <p className="premium-eyebrow">{t.home.labsEyebrow}</p>
                <h2 id="labs-title">{t.home.labsTitle}</h2>
              </div>
              <Link className="premium-text-link" to="/lab">
                <span>{t.home.exploreLab}</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </Link>
            </div>
            <LabCards limit={3} {...labState} />
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="band-border">
        <div className="premium-container cta-section-pad">
          <div className="premium-callout">
            <div className="premium-callout-copy">
              <p className="premium-eyebrow">{showLab ? '04' : '03'} {t.home.ctaEyebrowSuffix}</p>
              <h2>{t.home.ctaTitle}</h2>
              <p>{t.home.ctaDesc}</p>
            </div>
            <Link className="premium-primary callout-cta" to="/contact">
              <span>{t.home.ctaBtn}</span>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </div>
  );
}

export function ProjectsPage() {
  const { lang, t } = useLanguage();
  const { projects, loading, error, retry } = useProjects();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tous');
  const [selectedProject, setSelectedProject] = useState(null);
  const filters = useMemo(() => projectFilters(projects), [projects]);
  const filtered = useMemo(() => filterProjects(projects, { search, category }), [projects, search, category]);

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead title={t.projects.seoTitle} description={t.projects.seoDesc} />
        <SectionIntro label={t.projects.eyebrow} title={t.projects.title} description={t.projects.desc} />

        <div className="premium-filter-bar">
          <div className="project-search-wrap">
            <svg className="project-search-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="project-search"
              type="search"
              aria-label={t.projects.searchAria}
              placeholder={t.projects.searchPlaceholder}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="project-filter-list" role="group" aria-label={t.projects.filterAria}>
            {filters.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setCategory(name)}
                aria-pressed={category === name}
                className={category === name ? 'is-selected' : ''}
              >
                {translateCategory(name, lang)}
              </button>
            ))}
          </div>
        </div>

        {!loading && !error && (
          <p className="premium-results" aria-live="polite">
            {t.projects.count(filtered.length)}
          </p>
        )}
        <ProjectCollection
          projects={filtered}
          loading={loading}
          error={error}
          retry={retry}
          onSelect={setSelectedProject}
          emptyText={t.projects.empty}
        />
      </div>
      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </div>
  );
}

export function ProjectDetailPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const [state, setState] = useState({ project: null, loading: true, error: false });
  useEffect(() => {
    let live = true;
    setState({ project: null, loading: true, error: false });
    getProject(id)
      .then((project) => { if (live) setState({ project, loading: false, error: false }); })
      .catch(() => { if (live) setState({ project: null, loading: false, error: true }); });
    return () => { live = false; };
  }, [id]);

  const project = state.project;
  const media = projectMedia(project);
  const technologies = projectTechnologies(project);
  const repo = safeExternalUrl(project?.github_url);
  const live = safeExternalUrl(project?.live_url);

  return (
    <div className="premium-container premium-page premium-project-detail page-view active">
      <SeoHead title={project?.title || t.projects.seoTitle} description={project?.description || t.projects.seoDesc} kind="project" image={media[0]} noIndex={!project || state.error} />
      <Link to="/projects" className="premium-back">{t.projects.backAll}</Link>
      {state.loading ? <p className="premium-state" role="status">{t.projects.loadingOne}</p> : state.error || !project ? (
        <div className="premium-state" role="alert"><p>{t.projects.notFound}</p><Link className="premium-secondary" to="/projects">{t.projects.backCatalog}</Link></div>
      ) : (
        <>
          <SectionIntro label={`PROJECT / CASE STUDY #${project.id}`} title={project.title || t.projects.untitled} description={project.description || t.projects.defaultDesc} />
          <div className="project-detail-actions">
            {repo && <a className="premium-secondary" href={repo} target="_blank" rel="noopener noreferrer">{t.projects.sourceCode}</a>}
            {live && <a className="premium-primary" href={live} target="_blank" rel="noopener noreferrer">{t.projects.liveDemo}</a>}
          </div>
          <div className="modal-blocks" style={{ marginTop: 24 }}>
            {project.challenge && <div className="modal-block"><div className="modal-block-label modal-block-label--cyan">{t.projects.challenge}</div><p className="modal-block-text">{project.challenge}</p></div>}
            {project.approach && <div className="modal-block"><div className="modal-block-label modal-block-label--indigo">{t.projects.approach}</div><p className="modal-block-text">{project.approach}</p></div>}
          </div>
          {technologies.length > 0 && <div className="modal-techs" style={{ marginTop: 20 }}>{technologies.map((item) => <span key={item} className="modal-tech-pill">{item}</span>)}</div>}
        </>
      )}
    </div>
  );
}

export function LabPage() {
  const { t } = useLanguage();
  const { labState } = useOutletContext();
  const location = useLocation();
  const labs = labState.labs || [];
  const [selectedSlug, setSelectedSlug] = useState(location.state?.selectedSlug || null);

  useEffect(() => {
    if (location.state?.selectedSlug) {
      setSelectedSlug(location.state.selectedSlug);
    }
  }, [location.state?.selectedSlug]);

  const current = useMemo(
    () => labs.find((l) => l.slug === selectedSlug) || labs[0] || null,
    [labs, selectedSlug],
  );

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead title={t.lab.seoTitle} description={t.lab.seoDesc} />
        <SectionIntro label={t.lab.eyebrow} title={t.lab.title} description={t.lab.desc} />

        {labState.loading ? (
          <div role="status" className="premium-lab-state">{t.lab.loading}</div>
        ) : labState.error ? (
          <div role="alert" className="premium-lab-state">{t.lab.error} <button type="button" onClick={labState.retry}>{t.projects.retry}</button></div>
        ) : !labs.length ? (
          <div className="premium-lab-state">{t.lab.empty}</div>
        ) : (
          <div className="lab-split-layout">
            <div className="lab-selector-list" role="tablist" aria-label={t.lab.tablistAria}>
              {labs.map((lab, idx) => {
                const isSelected = current?.slug === lab.slug;
                const statusText = translateLabStatus(lab.status, t);
                const num = String(idx + 1).padStart(2, '0');
                return (
                  <button
                    key={lab.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedSlug(lab.slug)}
                    className={`lab-selector-btn${isSelected ? ' is-selected' : ''}`}
                  >
                    <div className="lab-selector-top">
                      <span className={isSelected ? 'lab-sel-cat is-selected' : 'lab-sel-cat'}>{num} · {lab.category.toUpperCase()}</span>
                      <span className="lab-selector-pill">{statusText}</span>
                    </div>
                    <div className="lab-selector-title">{lab.title}</div>
                  </button>
                );
              })}
            </div>

            {current && (
              <div className="glass-card lab-detail-pane" role="tabpanel">
                <div className="lab-pane-head">
                  <span className="lab-pane-dossier">{t.lab.dossier} {String(labs.indexOf(current) + 1).padStart(2, '0')} · {current.category}</span>
                  <span className="lab-status-pill">{translateLabStatus(current.status, t)}</span>
                </div>
                <h2>{current.title}</h2>
                <p className="lab-pane-desc">{current.description}</p>

                {(current.diagram || []).length > 0 && (
                  <div className="lab-pane-block">
                    <div className="lab-pane-label">{t.lab.archFlow}</div>
                    <div className="lab-flow-grid">
                      {current.diagram.map((step, i) => (
                        <div key={`${step}-${i}`} className="lab-flow-step">
                          <span>0{i + 1}</span>
                          <strong>{step}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {current.goals?.length > 0 && (
                  <div className="lab-pane-block">
                    <div className="lab-pane-label">{t.lab.techGoals}</div>
                    <ul className="lab-goals-clean">
                      {current.goals.map((g, i) => (
                        <li key={`${g}-${i}`}>
                          <span className="lab-goal-arrow" aria-hidden="true">▸</span>
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="lab-pane-footer">
                  {(current.stack || []).map((tItem) => (
                    <span key={tItem} className="lab-stack-pill">{tItem}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function LabDetailPage() {
  const { t } = useLanguage();
  const { slug } = useParams();
  const [state, setState] = useState({ lab: null, loading: true, error: false });
  useEffect(() => {
    let active = true;
    setState({ lab: null, loading: true, error: false });
    getLab(slug)
      .then((lab) => { if (active) setState({ lab, loading: false, error: false }); })
      .catch(() => { if (active) setState({ lab: null, loading: false, error: true }); });
    return () => { active = false; };
  }, [slug]);
  const lab = state.lab;
  return (
    <div className="premium-container premium-page page-view active">
      <SeoHead title={lab?.title || t.lab.seoTitle} description={lab?.description || t.lab.seoDesc} kind="project" noIndex={!lab || state.error} />
      <Link className="premium-back" to="/lab">{t.lab.back}</Link>
      {state.loading ? <p role="status" className="premium-lab-state">{t.lab.loadingOne}</p> : !lab || state.error ? (
        <div role="alert" className="premium-lab-state">{t.lab.notFound} <Link to="/lab">{t.lab.backLabs}</Link></div>
      ) : (
        <div className="glass-card lab-detail-pane">
          <h2>{lab.title}</h2>
          <p className="lab-pane-desc">{lab.description}</p>
          {lab.details && <ArticleBody content={lab.details} />}
        </div>
      )}
    </div>
  );
}

const factIcons = {
  location: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s7-4.5 7-11a7 7 0 10-14 0c0 6.5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  ),
  nationality: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 21V4h11l-2 4 2 4H5" />
    </svg>
  ),
  role: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2" />
    </svg>
  ),
  phone: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.12.9.33 1.77.62 2.61a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.47-1.19a2 2 0 012.11-.45c.84.29 1.71.5 2.61.62A2 2 0 0122 16.92z" />
    </svg>
  ),
  email: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7l9 6 9-6" />
    </svg>
  ),
  degree: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 10l-10-5-10 5 10 5 10-5z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
    </svg>
  ),
  certifications: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="8" r="5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 13.5L7 21l5-3 5 3-1.5-7.5" />
    </svg>
  ),
  availability: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
    </svg>
  ),
};

export function AboutPage() {
  const { lang, t } = useLanguage();
  const { profile } = useOutletContext();
  const displayName = profile?.display_name || 'Mamadou Konaté';
  const factItems = [
    { key: 'location', label: t.about.facts.location, value: profile?.location },
    { key: 'nationality', label: t.about.facts.nationality, value: profile?.nationality },
    { key: 'role', label: t.about.facts.role, value: profile?.role_label },
    { key: 'phone', label: t.about.facts.phone, value: profile?.phone, href: profile?.phone ? `tel:${profile.phone.replace(/\s+/g, '')}` : '' },
    { key: 'email', label: t.about.facts.email, value: profile?.email, href: profile?.email ? `mailto:${profile.email}` : '' },
    { key: 'degree', label: t.about.facts.degree, value: profile?.degree },
    { key: 'certifications', label: t.about.facts.certifications, value: profile?.certifications },
    { key: 'availability', label: t.about.facts.availability, value: profile?.availability, accent: true },
  ].filter((item) => item.value && item.value.trim());

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead title={t.about.seoTitle} description={t.about.seoDesc} />
        <div className="about-hero-grid">
          <div className="about-copy-col">
            <p className="premium-eyebrow">{t.about.eyebrow}</p>
            <h1 className="about-title">{displayName}.</h1>
            <p className="about-subtitle">{t.about.headline}</p>
            <p className="about-body">
              {lang === 'fr' && profile?.bio ? profile.bio : t.about.defaultBio}
            </p>
            <p className="about-body-muted">{t.about.extraBio}</p>
            <div className="about-social-links">
              <a
                href={safeExternalUrl(profile?.github_url) || 'https://github.com/geek-Konate'}
                target="_blank"
                rel="noopener noreferrer"
                className="about-social-btn"
              >
                <span>GitHub (@geek-Konate)</span>
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </a>
              <a
                href="https://github.com/mamadoukonatedev-ops"
                target="_blank"
                rel="noopener noreferrer"
                className="about-social-btn"
              >
                <span>GitHub DevOps</span>
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </a>
            </div>
          </div>

          <div className="about-focus-col">
            <div className="about-focus-card">
              <img src={profile?.photo_url || '/img/devops-hero-y.png'} alt={displayName} />
              <div className="about-focus-body">
                <div className="about-focus-eyebrow">{t.about.focusEyebrow}</div>
                <div className="about-focus-title">{t.about.focusTitle}</div>
                <div className="about-focus-sub">{t.about.focusSub}</div>
              </div>
            </div>
          </div>
        </div>

        {factItems.length > 0 && (
          <div className="about-facts-grid">
            {factItems.map((item) => (
              <div key={item.key} className={`glass-card about-fact-card${item.accent ? ' is-accent' : ''}`}>
                <div className="about-fact-label">
                  <span className="about-fact-icon">{factIcons[item.key]}</span>
                  <span>{item.label}</span>
                </div>
                {item.href ? (
                  <a className="about-fact-value about-fact-link" href={item.href}>{item.value}</a>
                ) : (
                  <div className="about-fact-value">{item.value}</div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="about-pillars-grid">
          <div className="glass-card about-pillar-card">
            <p className="about-pillar-eyebrow about-pillar-eyebrow--cyan">{t.about.pillar1Eyebrow}</p>
            <h2>{t.about.pillar1Title}</h2>
            <p>{t.about.pillar1Text}</p>
          </div>
          <div className="glass-card about-pillar-card">
            <p className="about-pillar-eyebrow about-pillar-eyebrow--indigo">{t.about.pillar2Eyebrow}</p>
            <h2>{t.about.pillar2Title}</h2>
            <p>{t.about.pillar2Text}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CvPage() {
  const { profile } = useOutletContext();
  const { lang, setLang } = useLanguage();
  const [cv, setCv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getCv()
      .then((data) => { if (active) { setCv(data); setLoading(false); } })
      .catch(() => { if (active) { setError(true); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const isEn = lang === 'en';
  const en = cv?.en_data || {};
  const view = isEn && (en.summary || en.experiences?.length || en.skills?.length || en.projects?.length || en.education?.length)
    ? {
        headline: en.headline || cv?.headline,
        location: en.location || cv?.location,
        summary: en.summary || cv?.summary,
        skills: en.skills?.length ? en.skills : cv?.skills,
        experiences: en.experiences?.length ? en.experiences : cv?.experiences,
        projects: en.projects?.length ? en.projects : cv?.projects,
        education: en.education?.length ? en.education : cv?.education,
        certifications: en.certifications?.length ? en.certifications : cv?.certifications,
        languages: en.languages?.length ? en.languages : cv?.languages,
        custom_sections: en.custom_sections?.length ? en.custom_sections : cv?.custom_sections,
      }
    : cv;

  const displayName = cv?.full_name || profile?.display_name || 'Mamadou Konaté';
  const headline = view?.headline || (isEn ? 'Full-Stack Developer | DevOps Engineer' : 'Développeur Full-Stack | Ingénieur DevOps');

  const labels = isEn
    ? {
        back: '← Back to home',
        download: 'Download CV (PDF)',
        summary: 'PROFESSIONAL SUMMARY',
        experience: 'PROFESSIONAL EXPERIENCE & OPEN SOURCE',
        education: 'EDUCATION',
        skills: 'TECHNICAL SKILLS',
        projects: 'PROJECTS',
        certifications: 'CERTIFICATIONS & MILESTONES',
        languages: 'LANGUAGES',
        techPrefix: 'Technologies:',
        linkLabel: 'Link / Repo',
        loading: 'Loading resume…',
        error: 'Unable to load resume from the API.',
      }
    : {
        back: '← Retour à l’accueil',
        download: 'Télécharger le CV (PDF)',
        summary: 'PROFIL PROFESSIONNEL',
        experience: 'EXPÉRIENCES PROFESSIONNELLES',
        education: 'FORMATIONS',
        skills: 'COMPÉTENCES TECHNIQUES',
        projects: 'PROJETS',
        certifications: 'CERTIFICATIONS & DISTINCTIONS',
        languages: 'LANGUES',
        techPrefix: 'Technologies :',
        linkLabel: 'Voir le projet',
        loading: 'Chargement du CV…',
        error: "Impossible de charger le CV depuis l'API.",
      };

  const contactItems = [
    cv?.email && { text: cv.email, href: `mailto:${cv.email}` },
    cv?.phone && { text: cv.phone },
    view?.location && { text: view.location },
    cv?.website && { text: 'Portfolio', href: safeExternalUrl(cv.website) || cv.website },
    cv?.linkedin_url && { text: 'LinkedIn', href: safeExternalUrl(cv.linkedin_url) || cv.linkedin_url },
    cv?.github_url && { text: 'GitHub', href: safeExternalUrl(cv.github_url) || cv.github_url },
  ].filter(Boolean);

  return (
    <div className="premium-container premium-page cv-page page-view active">
      <SeoHead title="Curriculum Vitae" description={`CV de ${displayName} — ${headline}`} />
      <div className="cv-toolbar no-print">
        <Link to="/" className="premium-back" style={{ marginBottom: 0 }}>{labels.back}</Link>
        <div className="cv-toolbar-actions">
          <div className="cv-lang-switch" role="group" aria-label={isEn ? 'Resume language' : 'Langue du CV'}>
            <button
              type="button"
              className={`cv-lang-btn${lang === 'fr' ? ' is-active' : ''}`}
              onClick={() => setLang('fr')}
            >
              FR
            </button>
            <button
              type="button"
              className={`cv-lang-btn${lang === 'en' ? ' is-active' : ''}`}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
          <button type="button" className="premium-primary" onClick={() => window.print()}>
            <span>{labels.download}</span>
            <span aria-hidden="true">↓</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div role="status" className="premium-state">{labels.loading}</div>
      ) : error || !cv ? (
        <div role="alert" className="premium-state">{labels.error}</div>
      ) : (
        <article className="glass-card cv-ats-sheet">
          <header className="cv-ats-header">
            <h1>{displayName.toUpperCase()}</h1>
            <p className="cv-ats-headline">{headline}</p>
            {contactItems.length > 0 && (
              <div className="cv-ats-contacts">
                {contactItems.map((item, idx) => (
                  <span key={idx} className="cv-ats-contact-item">
                    {idx > 0 && <span className="cv-ats-sep" aria-hidden="true">|</span>}
                    {item.href ? (
                      <a href={item.href} target={item.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer">
                        {item.text}
                      </a>
                    ) : (
                      <span>{item.text}</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </header>

          {view?.summary && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.summary}</h2>
              <p className="cv-ats-summary">{view.summary}</p>
            </section>
          )}

          {view?.experiences?.length > 0 && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.experience}</h2>
              <div className="cv-ats-list">
                {view.experiences.map((exp, idx) => (
                  <div key={exp.id || idx} className="cv-ats-entry">
                    <div className="cv-ats-row">
                      <div className="cv-ats-title">
                        <strong>{exp.title}</strong>
                        {exp.organization && <span> | {exp.organization}</span>}
                      </div>
                      <span className="cv-ats-date">{[exp.period, exp.location].filter(Boolean).join(' · ')}</span>
                    </div>
                    <ul className="cv-ats-bullets">
                      {exp.description && <li>{exp.description}</li>}
                      {(exp.highlights || []).map((h, hIdx) => (
                        <li key={hIdx}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {view?.education?.length > 0 && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.education}</h2>
              <div className="cv-ats-list">
                {view.education.map((edu, idx) => (
                  <div key={edu.id || idx} className="cv-ats-entry">
                    <div className="cv-ats-row">
                      <div className="cv-ats-title">
                        <strong>{edu.degree}</strong>
                        {edu.school && <span> | {edu.school}</span>}
                        {edu.location && <span> | {edu.location}</span>}
                      </div>
                      <span className="cv-ats-date">{edu.period}</span>
                    </div>
                    {edu.details && <p className="cv-ats-subtext">{edu.details}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {view?.skills?.length > 0 && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.skills}</h2>
              <ul className="cv-ats-bullets cv-ats-skills">
                {view.skills.map((group, idx) => (
                  <li key={group.id || idx}>
                    <strong>{group.category} :</strong> {(group.items || []).join(', ')}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view?.projects?.length > 0 && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.projects}</h2>
              <div className="cv-ats-list">
                {view.projects.map((proj, idx) => (
                  <div key={proj.id || idx} className="cv-ats-entry">
                    <div className="cv-ats-row">
                      <div className="cv-ats-title">
                        <strong>{proj.title}</strong>
                        {proj.url && (
                          <span className="cv-ats-inline-link">
                            {' | '}
                            <a href={safeExternalUrl(proj.url) || proj.url} target="_blank" rel="noopener noreferrer">
                              {labels.linkLabel} ↗
                            </a>
                          </span>
                        )}
                      </div>
                      <span className="cv-ats-date">{proj.period}</span>
                    </div>
                    {proj.description && (
                      <ul className="cv-ats-bullets">
                        <li>{proj.description}</li>
                      </ul>
                    )}
                    {proj.stack && (
                      <p className="cv-ats-techline">
                        <em>{labels.techPrefix} {proj.stack}</em>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {view?.certifications?.length > 0 && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.certifications}</h2>
              <ul className="cv-ats-bullets">
                {view.certifications.map((cert, idx) => (
                  <li key={cert.id || idx}>
                    <strong>{cert.name}</strong>
                    {cert.issuer && `: ${cert.issuer}`}
                    {cert.year && ` (${cert.year})`}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view?.languages?.length > 0 && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.languages}</h2>
              <p className="cv-ats-languages">
                {view.languages.map((l, idx) => (
                  <span key={l.id || idx}>
                    {idx > 0 && <span className="cv-ats-sep"> | </span>}
                    <strong>{l.name}:</strong> {l.level}
                  </span>
                ))}
              </p>
            </section>
          )}

          {view?.custom_sections?.map((sec, sIdx) => (
            <section key={sec.id || sIdx} className="cv-ats-section">
              <h2 className="cv-ats-heading">{sec.title.toUpperCase()}</h2>
              <div className="cv-ats-list">
                {(sec.items || []).map((item, iIdx) => (
                  <div key={item.id || iIdx} className="cv-ats-entry">
                    <div className="cv-ats-row">
                      <div className="cv-ats-title">
                        <strong>{item.title}</strong>
                        {item.subtitle && <span> | {item.subtitle}</span>}
                      </div>
                      {item.period && <span className="cv-ats-date">{item.period}</span>}
                    </div>
                    {item.description && (
                      <ul className="cv-ats-bullets">
                        <li>{item.description}</li>
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </article>
      )}
    </div>
  );
}

export function PrivacyPage() {
  const { t } = useLanguage();
  return (
    <div className="premium-container premium-page privacy-page page-view active">
      <SeoHead title={t.privacy.seoTitle} description={t.privacy.seoDesc} noIndex />
      <SectionIntro label={t.privacy.eyebrow} title={t.privacy.title} description={t.privacy.desc} />
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <div className="premium-container premium-page page-view active">
      <SeoHead title={t.notFound.seoTitle} description={t.notFound.seoDesc} noIndex />
      <SectionIntro label={t.notFound.eyebrow} title={t.notFound.title} description={t.notFound.desc} />
      <Link className="premium-primary" to="/">{t.notFound.backHome}</Link>
    </div>
  );
}
