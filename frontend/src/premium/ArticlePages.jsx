import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getArticle, getArticles } from '../services/api.js';
import { useLanguage } from './i18n.jsx';
import { SectionIntro } from './PremiumShared.jsx';
import ArticleBody from './ArticleBody.jsx';
import SeoHead from './SeoHead.jsx';

export function ArticlesPage() {
  const { t } = useLanguage();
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
        <SeoHead title={t.articles.seoTitle} description={t.articles.seoDesc} />
        <SectionIntro label={t.articles.eyebrow} title={t.articles.title} description={t.articles.desc} />
        {state.loading ? (
          <p role="status" className="premium-state">{t.articles.loading}</p>
        ) : state.error ? (
          <p role="alert" className="premium-state">{t.articles.error}</p>
        ) : state.data.length === 0 ? (
          <div className="glass-card article-empty-card">
            <h2>{t.articles.emptyTitle}</h2>
            <p>{t.articles.emptyDesc}</p>
          </div>
        ) : (
          <div className="article-grid">
            {state.data.map((article) => (
              <Link className="glass-card article-card" key={article.id} to={`/articles/${article.slug}`}>
                <div>
                  <span className="premium-eyebrow">ARTICLE / {new Date(article.created_at).toLocaleDateString(t.articles.locale)}</span>
                  <h2>{article.title}</h2>
                  <p>{article.excerpt}</p>
                </div>
                <span className="article-card-link">{t.articles.readMore}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ArticleDetailPage() {
  const { t } = useLanguage();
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
          description={state.article?.content?.slice(0, 160) || t.articles.seoDesc}
          kind="article"
          publishedAt={state.article?.created_at}
          noIndex={!state.article || state.error}
        />
        <Link to="/articles" className="premium-back">{t.articles.backAll}</Link>
        {state.loading ? (
          <p role="status" className="premium-state">{t.articles.loadingOne}</p>
        ) : state.error || !state.article ? (
          <p role="alert" className="premium-state">{t.articles.notFound}</p>
        ) : (
          <article className="glass-card article-detail">
            <SectionIntro
              label="Engineering / Writing"
              title={state.article.title}
              description={t.articles.publishedOn(new Date(state.article.created_at).toLocaleDateString(t.articles.locale))}
            />
            <ArticleBody content={state.article.content} />
          </article>
        )}
      </div>
    </div>
  );
}
