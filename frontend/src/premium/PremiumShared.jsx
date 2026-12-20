import { useEffect, useState } from 'react';
import { translateCategory, useLanguage } from './i18n.jsx';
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
  const { lang, t } = useLanguage();
  const media = projectMedia(project);
  const tech = projectTechnologies(project);
  const category = projectCategory(project);
  const displayCategory = translateCategory(category, lang);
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
              alt={t.projects.previewAlt(project.title || t.projects.untitled)}
              className="project-card-img"
              loading="lazy"
              decoding="async"
            />
            <div className="project-card-img-overlay" aria-hidden="true" />
          </>
        )}
        <div className="project-card-badges">
          <span className="project-badge-cat">{displayCategory}</span>
          {project.featured && <span className="project-badge-featured">{t.projects.featured}</span>}
        </div>
        <div className="project-card-title">{project.title || t.projects.untitled}</div>
      </div>

      <div className="project-card-content">
        <p className="project-card-desc">
          {project.description || t.projects.defaultDesc}
        </p>
        <div className="project-card-techs">
          {tech.slice(0, 6).map((item) => (
            <span key={item} className="tech-pill">{item}</span>
          ))}
        </div>
        <div className="project-card-footer">
          <span>{t.projects.viewCaseStudy}</span>
          <span aria-hidden="true">↗</span>
        </div>
      </div>
    </article>
  );
}

export function ProjectModal({ project, onClose }) {
  const { lang, t } = useLanguage();
  const [activeSlide, setActiveSlide] = useState(0);
  const media = project ? projectMedia(project) : [];

  useEffect(() => {
    setActiveSlide(0);
  }, [project?.id]);

  // Lock parent/body scroll while modal is open
  useEffect(() => {
    if (!project) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [project]);

  // Keyboard navigation: Escape closes, Left/Right cycles screenshots
  useEffect(() => {
    if (!project) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (media.length > 1 && event.key === 'ArrowRight') {
        setActiveSlide((prev) => (prev + 1) % media.length);
      } else if (media.length > 1 && event.key === 'ArrowLeft') {
        setActiveSlide((prev) => (prev - 1 + media.length) % media.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose, media.length]);

  if (!project) return null;

  const category = translateCategory(projectCategory(project), lang);
  const tech = projectTechnologies(project);
  const liveUrl = safeExternalUrl(project.live_url || project.live);
  const githubUrl = safeExternalUrl(project.github_url || project.github);
  const currentMedia = media[activeSlide] || media[0];
  const prevSlide = () => setActiveSlide((prev) => (prev - 1 + media.length) % media.length);
  const nextSlide = () => setActiveSlide((prev) => (prev + 1) % media.length);
  const liveLabel = lang === 'en' ? 'Visit live site' : 'Voir le site';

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
          aria-label={t.projects.close}
          className="project-modal-close"
          onClick={onClose}
        >
          ✕
        </button>

        <p className="modal-eyebrow">{t.projects.modalEyebrow(category)}</p>
        <h2 id="modal-project-title" className="modal-title">{project.title}</h2>
        <p className="modal-desc">{project.description}</p>

        {media.length > 0 && (
          <div className="modal-gallery">
            <div className="modal-media-wrap">
              <img
                src={currentMedia}
                alt={`${t.projects.previewAlt(project.title)} (${activeSlide + 1}/${media.length})`}
                className="modal-media-img"
              />
              {media.length > 1 && (
                <>
                  <button
                    type="button"
                    className="modal-gallery-btn modal-gallery-btn--prev"
                    aria-label={lang === 'en' ? 'Previous screenshot' : 'Capture précédente'}
                    onClick={prevSlide}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="modal-gallery-btn modal-gallery-btn--next"
                    aria-label={lang === 'en' ? 'Next screenshot' : 'Capture suivante'}
                    onClick={nextSlide}
                  >
                    ›
                  </button>
                  <span className="modal-gallery-counter" aria-live="polite">
                    {activeSlide + 1} / {media.length}
                  </span>
                </>
              )}
            </div>

            {media.length > 1 && (
              <div className="modal-gallery-thumbs" role="tablist" aria-label={lang === 'en' ? 'Project screenshots' : 'Captures du projet'}>
                {media.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeSlide}
                    aria-label={`${lang === 'en' ? 'Screenshot' : 'Capture'} ${idx + 1}`}
                    className={`modal-gallery-thumb${idx === activeSlide ? ' is-active' : ''}`}
                    onClick={() => setActiveSlide(idx)}
                  >
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="modal-blocks">
          {project.challenge && (
            <div className="modal-block">
              <div className="modal-block-label modal-block-label--cyan">{t.projects.challenge}</div>
              <p className="modal-block-text">{project.challenge}</p>
            </div>
          )}
          {project.approach && (
            <div className="modal-block">
              <div className="modal-block-label modal-block-label--indigo">{t.projects.approach}</div>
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

        {(liveUrl || githubUrl) && (
          <div className="modal-actions">
            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-live-btn"
              >
                <span>{liveLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={liveUrl ? 'modal-github-btn modal-github-btn--secondary' : 'modal-github-btn'}
              >
                <span>{t.projects.viewGithub}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectCollection({ projects, loading, error, retry, onSelect, emptyText }) {
  const { t } = useLanguage();
  const empty = emptyText || t.projects.empty;

  if (loading) {
    return (
      <div className="premium-project-grid" aria-label={t.projects.loadingAria}>
        {[1, 2, 3].map((number) => (
          <div key={number} className="project-skeleton" aria-hidden="true"><div /><span /><span /></div>
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="premium-state">
        <p>{t.projects.loadError}</p>
        <button type="button" className="premium-secondary" onClick={retry}>{t.projects.retry}</button>
      </div>
    );
  }
  if (!projects.length) {
    return <div className="premium-empty-dashed">{empty}</div>;
  }
  return (
    <div className="premium-project-grid">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} onSelect={onSelect} />
      ))}
    </div>
  );
}
