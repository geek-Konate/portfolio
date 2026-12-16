import ArticleBody from './ArticleBody.jsx';
import SeoHead from './SeoHead.jsx';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { getCv, getProject, getLab } from '../services/api.js';
import { ProjectCollection, ProjectModal, SectionIntro } from './PremiumShared.jsx';
import { useProjects } from './useProjects.js';
import { filterProjects, projectFilters, projectMedia, projectTechnologies, safeExternalUrl } from './projectUtils.js';

const terminalCommands = [
  'kubectl get pods -n production',
  'docker buildx build --platform linux/amd64 .',
  'trivy image --severity HIGH,CRITICAL app:latest',
  'ansible-playbook k3s-cluster.yml --check',
];

const expertise = [
  {
    number: '01 / DEV',
    type: 'software',
    name: 'Développement Full-Stack',
    text: 'Interfaces réactives, APIs REST structurées, modélisation relationnelle et architectures multi-tenant maintenables.',
    tags: ['React', 'FastAPI', 'PostgreSQL'],
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    number: '02 / OPS',
    type: 'infra',
    name: 'Infrastructure & Conteneurs',
    text: 'Conteneurisation multi-services, orchestration Kubernetes/K3s, provisionnement Vagrant/Ansible et automatisation CI/CD.',
    tags: ['Docker', 'K3s', 'Ansible'],
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
      </svg>
    ),
  },
  {
    number: '03 / SEC',
    type: 'security',
    name: 'Sécurité & DevSecOps',
    text: 'RBAC dynamique, signature cryptographique RSA-PSS, contrôle d’intégrité SHA-256 et scan d’images dans les pipelines.',
    tags: ['RSA-PSS', 'RBAC', 'Trivy'],
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
];

function LabCards({ limit, labs, loading, error, retry }) {
  const navigate = useNavigate();
  if (loading) return <div role="status" className="premium-lab-state">Chargement du Engineering Lab…</div>;
  if (error) return <div role="alert" className="premium-lab-state">Impossible de charger les fiches Lab. <button type="button" onClick={retry}>Réessayer</button></div>;
  if (!labs.length) return <div className="premium-lab-state">Aucune expérience publiée pour le moment.</div>;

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
      <SeoHead
        title="Accueil"
        description="Portfolio DevOps : développement, déploiement et fiabilité des applications. Projets documentés et expérimentations Engineering Lab."
      />

      {/* Hero */}
      <section className="premium-hero-wrap">
        <div className="premium-container premium-hero">
          <div className="premium-hero-content fade-up-enter">
            <div className="premium-status">
              <span className="status-pulse" />
              <span>Disponible · Full-Stack &amp; DevOps</span>
            </div>

            <h1>
              Du code à <span>la production.</span>
            </h1>

            <p className="premium-hero-description">
              Je conçois des applications web robustes, j’automatise leur déploiement sur conteneurs et je veille à leur sécurité. Une même exigence, de l’architecture logicielle jusqu’aux opérations.
            </p>

            <div className="premium-actions">
              <Link to="/projects" className="premium-primary">
                <span>Explorer mes projets</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </Link>
              <Link to="/lab" className="premium-secondary">
                <span>Engineering Lab</span>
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
                  alt="Mamadou Konaté — Développement et Opérations"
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
              <p className="premium-eyebrow">01 / Réalisations clés</p>
              <h2 id="projects-title">Projets sélectionnés.</h2>
            </div>
            <div className="premium-section-aside">
              <p>Applications métier, plateformes SaaS et systèmes sécurisés pensés pour la production.</p>
              <Link className="premium-text-link" to="/projects">
                <span>Tout voir</span>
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
            <p className="premium-eyebrow">02 / Savoir-faire</p>
            <h2 id="expertise-title">Construire, déployer, sécuriser.</h2>
          </div>
          <div className="premium-expertise-grid">
            {expertise.map((item) => (
              <div className="glass-card premium-expertise-card" key={item.number}>
                <div>
                  <div className="expertise-card-top">
                    <span className={`expertise-icon-box expertise-icon-box--${item.type}`}>{item.icon}</span>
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
                <p className="premium-eyebrow">03 / Engineering Lab</p>
                <h2 id="labs-title">Expérimentations &amp; preuves techniques.</h2>
              </div>
              <Link className="premium-text-link" to="/lab">
                <span>Explorer le Lab</span>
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
              <p className="premium-eyebrow">{showLab ? '04' : '03'} / Collaboration</p>
              <h2>Un projet à concevoir ou à déployer proprement ?</h2>
              <p>Discutons de votre architecture, de vos besoins applicatifs ou de votre chaîne de livraison.</p>
            </div>
            <Link className="premium-primary callout-cta" to="/contact">
              <span>Me contacter</span>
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
  const { projects, loading, error, retry } = useProjects();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tous');
  const [selectedProject, setSelectedProject] = useState(null);
  const filters = useMemo(() => projectFilters(projects), [projects]);
  const filtered = useMemo(() => filterProjects(projects, { search, category }), [projects, search, category]);

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead
          title="Projets"
          description="Études de cas : développement full-stack, sécurité et infrastructure. Problématiques, décisions techniques et réalisations documentées."
        />
        <SectionIntro
          label="Catalogue / Études de cas"
          title="Projets & réalisations."
          description="Sélection de plateformes métier, solutions cryptographiques et outils d’infrastructure conçus et déployés."
        />

        <div className="premium-filter-bar">
          <div className="project-search-wrap">
            <svg className="project-search-icon" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="project-search"
              type="search"
              aria-label="Filtrer par nom ou stack"
              placeholder="Filtrer par nom, stack (FastAPI, K3s…)"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="project-filter-list" role="group" aria-label="Filtrer les projets">
            {filters.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setCategory(name)}
                aria-pressed={category === name}
                className={category === name ? 'is-selected' : ''}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {!loading && !error && (
          <p className="premium-results" aria-live="polite">
            {filtered.length} projet{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''}
          </p>
        )}
        <ProjectCollection
          projects={filtered}
          loading={loading}
          error={error}
          retry={retry}
          onSelect={setSelectedProject}
          emptyText="Aucun projet ne correspond à cette recherche."
        />
      </div>
      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </div>
  );
}

export function ProjectDetailPage() {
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
      <SeoHead title={project?.title || 'Projet'} description={project?.description || 'Étude de cas et architecture du projet.'} kind="project" image={media[0]} noIndex={!project || state.error} />
      <Link to="/projects" className="premium-back">← Tous les projets</Link>
      {state.loading ? <p className="premium-state" role="status">Chargement du projet…</p> : state.error || !project ? (
        <div className="premium-state" role="alert"><p>Projet introuvable ou API indisponible.</p><Link className="premium-secondary" to="/projects">Retour au catalogue</Link></div>
      ) : (
        <>
          <SectionIntro label={`PROJECT / CASE STUDY #${project.id}`} title={project.title || 'Projet'} description={project.description || 'Détails du projet.'} />
          <div className="project-detail-actions">
            {repo && <a className="premium-secondary" href={repo} target="_blank" rel="noopener noreferrer">Code source ↗</a>}
            {live && <a className="premium-primary" href={live} target="_blank" rel="noopener noreferrer">Voir la démo ↗</a>}
          </div>
          <div className="modal-blocks" style={{ marginTop: 24 }}>
            {project.challenge && <div className="modal-block"><div className="modal-block-label modal-block-label--cyan">Problématique</div><p className="modal-block-text">{project.challenge}</p></div>}
            {project.approach && <div className="modal-block"><div className="modal-block-label modal-block-label--indigo">Approche technique</div><p className="modal-block-text">{project.approach}</p></div>}
          </div>
          {technologies.length > 0 && <div className="modal-techs" style={{ marginTop: 20 }}>{technologies.map((item) => <span key={item} className="modal-tech-pill">{item}</span>)}</div>}
        </>
      )}
    </div>
  );
}

export function LabPage() {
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
        <SeoHead title="Engineering Lab" description="Laboratoire de développement, infrastructure, DevSecOps et sécurité : expérimentations et architectures documentées." />
        <SectionIntro
          label="Engineering / Expérimentations"
          title="Engineering Lab."
          description="Un espace dédié à l’architecture, à l’orchestration Kubernetes et à la sécurité applicative. Cliquez sur un dossier pour inspecter son flux technique."
        />

        {labState.loading ? (
          <div role="status" className="premium-lab-state">Chargement du Engineering Lab…</div>
        ) : labState.error ? (
          <div role="alert" className="premium-lab-state">Impossible de charger les fiches Lab. <button type="button" onClick={labState.retry}>Réessayer</button></div>
        ) : !labs.length ? (
          <div className="premium-lab-state">Aucune expérience publiée pour le moment.</div>
        ) : (
          <div className="lab-split-layout">
            <div className="lab-selector-list" role="tablist" aria-label="Dossiers Engineering Lab">
              {labs.map((lab, idx) => {
                const isSelected = current?.slug === lab.slug;
                const statusText = lab.status === 'documented' ? 'Documenté' : lab.status === 'in_progress' ? 'En cours' : 'Actif en laboratoire';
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
                  <span className="lab-pane-dossier">Dossier {String(labs.indexOf(current) + 1).padStart(2, '0')} · {current.category}</span>
                  <span className="lab-status-pill">
                    {current.status === 'documented' ? 'Documenté' : current.status === 'in_progress' ? 'En cours' : 'Actif en laboratoire'}
                  </span>
                </div>
                <h2>{current.title}</h2>
                <p className="lab-pane-desc">{current.description}</p>

                {(current.diagram || []).length > 0 && (
                  <div className="lab-pane-block">
                    <div className="lab-pane-label">Flux d’architecture</div>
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
                    <div className="lab-pane-label">Objectifs techniques</div>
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
                  {(current.stack || []).map((t) => (
                    <span key={t} className="lab-stack-pill">{t}</span>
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
      <SeoHead title={lab?.title || 'Engineering Lab'} description={lab?.description || 'Fiche d’expérimentation technique.'} kind="project" noIndex={!lab || state.error} />
      <Link className="premium-back" to="/lab">← Engineering Lab</Link>
      {state.loading ? <p role="status" className="premium-lab-state">Chargement de la fiche…</p> : !lab || state.error ? (
        <div role="alert" className="premium-lab-state">Fiche introuvable ou non publiée. <Link to="/lab">Retour aux Labs ↗</Link></div>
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

export function AboutPage() {
  const { profile } = useOutletContext();
  const displayName = profile?.display_name || 'Mamadou Konaté';
  const headline = 'Développeur Full-Stack & Ingénieur DevOps';

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead title="À propos" description="Parcours, développement logiciel, DevOps et infrastructure." />
        <div className="about-hero-grid">
          <div className="about-copy-col">
            <p className="premium-eyebrow">À propos / Parcours</p>
            <h1 className="about-title">{displayName}.</h1>
            <p className="about-subtitle">{headline}</p>
            <p className="about-body">
              {profile?.bio || 'Étudiant en Licence 3 Génie Logiciel et développeur indépendant, je relie la conception d’applications web (Python/FastAPI, React, PostgreSQL) à leur déploiement automatisé et sécurisé sur infrastructure conteneurisée (Docker, Kubernetes/K3s, Ansible, GitHub Actions).'}
            </p>
            <p className="about-body-muted">
              J’opère au quotidien un laboratoire multi-nœuds K3s sous VirtualBox/Vagrant afin de tester des pipelines DevSecOps réalistes, la haute disponibilité et le durcissement des services.
            </p>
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
                <div className="about-focus-eyebrow">Focus Technique</div>
                <div className="about-focus-title">Architecture Backend · DevSecOps · SaaS</div>
                <div className="about-focus-sub">Basé au Mali · Ouvert aux opportunités &amp; collaborations</div>
              </div>
            </div>
          </div>
        </div>

        <div className="about-pillars-grid">
          <div className="glass-card about-pillar-card">
            <p className="about-pillar-eyebrow about-pillar-eyebrow--cyan">Méthode</p>
            <h2>Concevoir avec rigueur.</h2>
            <p>Comprendre le besoin métier, isoler les responsabilités (RBAC dynamique, schémas stricts), documenter les choix et tester avant de livrer.</p>
          </div>
          <div className="glass-card about-pillar-card">
            <p className="about-pillar-eyebrow about-pillar-eyebrow--indigo">Exploitation</p>
            <h2>Penser production dès le jour 1.</h2>
            <p>Automatiser les builds, scanner les vulnérabilités, isoler les secrets et préparer la reprise sur incident sur Kubernetes et Docker.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CvPage() {
  const { profile } = useOutletContext();
  const [cv, setCv] = useState(null);
  const [lang, setLang] = useState('fr');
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
  const headline = view?.headline || 'Développeur Full-Stack | Ingénieur DevOps';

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
          <div className="cv-lang-switch" role="group" aria-label="Langue du CV">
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
        <div role="status" className="premium-state">Chargement du CV…</div>
      ) : error || !cv ? (
        <div role="alert" className="premium-state">Impossible de charger le CV depuis l'API.</div>
      ) : (
        <article className="glass-card cv-ats-sheet">
          {/* Centered ATS Header */}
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

          {/* 1. Summary */}
          {view?.summary && (
            <section className="cv-ats-section">
              <h2 className="cv-ats-heading">{labels.summary}</h2>
              <p className="cv-ats-summary">{view.summary}</p>
            </section>
          )}

          {/* 2. Experience */}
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

          {/* 3. Education */}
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

          {/* 4. Technical Skills (Single-column bulleted list) */}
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

          {/* 5. Projects */}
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

          {/* 6. Certifications */}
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

          {/* 7. Languages */}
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

          {/* 8. Custom Sections */}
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
  return (
    <div className="premium-container premium-page privacy-page page-view active">
      <SeoHead title="Confidentialité" description="Informations relatives au traitement des données du formulaire de contact." noIndex />
      <SectionIntro label="CONFIDENTIALITÉ / CONTACT" title="Confidentialité." description="Informations sur le formulaire de contact de ce site." />
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="premium-container premium-page page-view active">
      <SeoHead title="Page introuvable" description="Cette page n’existe pas sur le portfolio." noIndex />
      <SectionIntro label="ERROR / 404" title="Cette page n'existe pas." description="La ressource demandée n'a pas été trouvée." />
      <Link className="premium-primary" to="/">Retour à l'accueil ↗</Link>
    </div>
  );
}
