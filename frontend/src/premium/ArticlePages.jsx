import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getArticle, getArticles } from '../services/api.js';
import { SectionIntro } from './PremiumShared.jsx';
import ArticleBody from './ArticleBody.jsx';
import SeoHead from './SeoHead.jsx';

export function ArticlesPage() {
  const [state, setState] = useState({ loading: true, data: [], error: false });
  useEffect(() => {
    let active = true;
    getArticles()
      .then((data) => { if (active) setState({ loading: false, data, error: false }); })
      .catch(() => { if (active) setState({ loading: false, data: [], error: true }); });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead
          title="Articles techniques"
          description="Articles sur le développement logiciel, l’architecture, l’infrastructure et la sécurité applicative."
        />
        <SectionIntro
          label="Notes / Engineering"
          title="Articles techniques."
          description="Retours d'expérience, analyses d'architecture et documentation : uniquement les articles effectivement publiés."
        />
        {state.loading ? (
          <p role="status" className="premium-state">Chargement des articles…</p>
        ) : state.error ? (
          <p role="alert" className="premium-state">Impossible de charger les articles. Vérifie la connexion FastAPI.</p>
        ) : state.data.length === 0 ? (
          <div className="glass-card article-empty-card">
            <h2>Pas encore d'article publié.</h2>
            <p>Les premières publications apparaîtront ici après validation dans l'administration.</p>
          </div>
        ) : (
          <div className="article-grid">
            {state.data.map((article) => (
              <Link className="glass-card article-card" key={article.id} to={`/articles/${article.slug}`}>
                <div>
                  <span className="premium-eyebrow">ARTICLE / {new Date(article.created_at).toLocaleDateString('fr-FR')}</span>
                  <h2>{article.title}</h2>
                  <p>{article.excerpt}</p>
                </div>
                <span className="article-card-link">Lire l'article ↗</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ArticleDetailPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true, article: null, error: false });
  useEffect(() => {
    let active = true;
    setState({ loading: true, article: null, error: false });
    getArticle(slug)
      .then((article) => { if (active) setState({ loading: false, article, error: false }); })
      .catch(() => { if (active) setState({ loading: false, article: null, error: true }); });
    return () => { active = false; };
  }, [slug]);

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead
          title={state.article?.title || 'Article'}
          description={state.article?.content?.slice(0, 160) || 'Article technique publié sur le portfolio.'}
          kind="article"
          publishedAt={state.article?.created_at}
          noIndex={!state.article || state.error}
        />
        <Link to="/articles" className="premium-back">← Tous les articles</Link>
        {state.loading ? (
          <p role="status" className="premium-state">Chargement de l'article…</p>
        ) : state.error || !state.article ? (
          <p role="alert" className="premium-state">Article introuvable ou non publié.</p>
        ) : (
          <article className="glass-card article-detail">
            <SectionIntro
              label="Engineering / Writing"
              title={state.article.title}
              description={`Publié le ${new Date(state.article.created_at).toLocaleDateString('fr-FR')}`}
            />
            <ArticleBody content={state.article.content} />
          </article>
        )}
      </div>
    </div>
  );
}
