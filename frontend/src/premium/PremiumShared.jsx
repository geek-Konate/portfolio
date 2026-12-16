import { useEffect } from 'react';
import { projectCategory, projectMedia, projectTechnologies, safeExternalUrl } from './projectUtils.js';

export function SectionIntro({ label, title, description, heading = 'h1' }) {
  const Heading = heading;
  return (
    <div className="premium-intro">
      <p className="premium-eyebrow">{label}</p>
      <Heading>{title}</Heading>
      {description && <p className="premium-lede">{description}</p>}
    </div>
  );
}

export function ProjectCard({ project, onSelect }) {
  const media = projectMedia(project);
  const tech = projectTechnologies(project);
  const category = projectCategory(project);
  const variant = category === 'Sécurité' ? 'security' : category === 'Infrastructure' ? 'infra' : 'software';

  return (
    <article
      className="glass-card project-card-exact"
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(project)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect?.(project);
        }
      }}
    >
      <div className={`project-card-banner project-card-banner--${variant}${media.length ? ' has-media' : ''}`}>
        {media.length > 0 && (
          <>
            <img
              src={media[0]}
              alt={`Aperçu du projet ${project.title || 'sans titre'}`}
              className="project-card-img"
              loading="lazy"
              decoding="async"
            />
            <div className="project-card-img-overlay" aria-hidden="true" />
          </>
        )}
        <div className="project-card-badges">
          <span className="project-badge-cat">{category}</span>
          {project.featured && <span className="project-badge-featured">À LA UNE</span>}
        </div>
        <div className="project-card-title">{project.title || 'Projet sans titre'}</div>
      </div>

      <div className="project-card-content">
        <p className="project-card-desc">
          {project.description || 'Découvrir les objectifs, le fonctionnement et les choix techniques de ce projet.'}
        </p>
        <div className="project-card-techs">
          {tech.slice(0, 6).map((item) => (
            <span key={item} className="tech-pill">{item}</span>
          ))}
        </div>
        <div className="project-card-footer">
          <span>Voir l’étude de cas</span>
          <span aria-hidden="true">↗</span>
        </div>
      </div>
    </article>
  );
}

export function ProjectModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const category = projectCategory(project);
  const media = projectMedia(project);
  const tech = projectTechnologies(project);
  const githubUrl = safeExternalUrl(project.github_url || project.github) || 'https://github.com/geek-Konate';

  return (
    <div
      id="project-modal"
      className="project-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="project-modal-dialog">
        <button
          id="close-modal-btn"
          type="button"
          aria-label="Fermer"
          className="project-modal-close"
          onClick={onClose}
        >
          ✕
        </button>

        <p className="modal-eyebrow">Étude de cas · {category}</p>
        <h2 id="modal-project-title" className="modal-title">{project.title}</h2>
        <p className="modal-desc">{project.description}</p>

        {media.length > 0 && (
          <div className="modal-media-wrap">
            <img src={media[0]} alt={`Aperçu du projet ${project.title}`} className="modal-media-img" />
          </div>
        )}

        <div className="modal-blocks">
          {project.challenge && (
            <div className="modal-block">
              <div className="modal-block-label modal-block-label--cyan">Problématique</div>
              <p className="modal-block-text">{project.challenge}</p>
            </div>
          )}
          {project.approach && (
            <div className="modal-block">
              <div className="modal-block-label modal-block-label--indigo">Approche technique</div>
              <p className="modal-block-text">{project.approach}</p>
            </div>
          )}
        </div>

        {tech.length > 0 && (
          <div className="modal-techs">
            {tech.map((item) => (
              <span key={item} className="modal-tech-pill">{item}</span>
            ))}
          </div>
        )}

        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="modal-github-btn"
        >
          <span>Voir sur GitHub</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  );
}

export function ProjectCollection({ projects, loading, error, retry, onSelect, emptyText = 'Aucun projet ne correspond à cette recherche.' }) {
  if (loading) {
    return (
      <div className="premium-project-grid" aria-label="Chargement des projets">
        {[1, 2, 3].map((number) => (
          <div key={number} className="project-skeleton" aria-hidden="true"><div /><span /><span /></div>
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="premium-state">
        <p>Impossible de charger les projets depuis FastAPI.</p>
        <button type="button" className="premium-secondary" onClick={retry}>Réessayer</button>
      </div>
    );
  }
  if (!projects.length) {
    return <div className="premium-empty-dashed">{emptyText}</div>;
  }
  return (
    <div className="premium-project-grid">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} onSelect={onSelect} />
      ))}
    </div>
  );
}
