import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteArticle, getAdminArticles, updateArticle } from '../services/api.js';
import { apiError } from './adminUtils.js';
import { ConfirmDialog, Notice, PageHeader, StatCard } from './AdminShared.jsx';

export default function AdminArticles() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { const data = await getAdminArticles(); setArticles(Array.isArray(data) ? data : []); }
    catch (err) { setError(apiError(err, 'Impossible de récupérer les articles.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const filtered = useMemo(() => articles.filter((article) => {
    const matches = `${article.title} ${article.slug} ${article.content}`.toLowerCase().includes(search.toLowerCase());
    return matches && (filter === 'all' || (filter === 'published' ? article.published : !article.published));
  }), [articles, search, filter]);

  async function toggle(article) {
    setUpdating(article.id); setError('');
    try {
      const updated = await updateArticle(article.id, { published: !article.published });
      setArticles((previous) => previous.map((item) => item.id === article.id ? updated : item));
    } catch (err) { setError(apiError(err, 'Modification de publication impossible.')); }
    finally { setUpdating(null); }
  }
  async function remove() {
    if (!pending) return;
    setDeleting(true); setError('');
    try { await deleteArticle(pending.id); setArticles((previous) => previous.filter((item) => item.id !== pending.id)); setPending(null); }
    catch (err) { setError(apiError(err, 'Suppression impossible.')); setPending(null); }
    finally { setDeleting(false); }
  }

  return <><PageHeader eyebrow="CONTENT / ARTICLES" title="Articles techniques" description="Rédige et relis tes articles en brouillon avant de les rendre publics." action="Nouvel article" href="/admin/articles/new" />
    <Notice>{error}</Notice>
    <div className="admin-stats"><StatCard label="Articles" value={articles.length}/><StatCard label="Publiés" value={articles.filter((item) => item.published).length}/><StatCard label="Brouillons" value={articles.filter((item) => !item.published).length}/></div>
    <div className="admin-panel"><div className="admin-table-toolbar"><label>Rechercher<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Titre, slug, contenu"/></label><label>Publication<select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Tous les articles</option><option value="published">Publiés</option><option value="draft">Brouillons</option></select></label><button className="admin-btn admin-btn-ghost" type="button" onClick={refresh}>Actualiser</button></div>
      {loading ? <p role="status">Chargement…</p> : filtered.length === 0 ? <p className="admin-empty">Aucun article correspondant à cette sélection.</p> :
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Article</th><th>Date</th><th>Visibilité</th><th>Actions</th></tr></thead><tbody>{filtered.map((article) => <tr key={article.id}>
          <td><strong>{article.title}</strong><span className="admin-table-sub">/articles/{article.slug}</span></td>
          <td>{new Date(article.created_at).toLocaleDateString('fr-FR')}</td>
          <td><button type="button" disabled={updating === article.id} className={`admin-status ${article.published ? 'is-published' : ''}`} aria-label={`${article.published ? 'Dépublier' : 'Publier'} ${article.title}`} onClick={() => toggle(article)}>{updating === article.id ? 'Modification…' : article.published ? '● Publié' : '○ Brouillon'}</button></td>
          <td><div className="admin-row-actions"><Link to={`/admin/articles/${article.id}/edit`}>Modifier</Link>{article.published && <Link target="_blank" rel="noopener noreferrer" to={`/articles/${article.slug}`}>Voir</Link>}<button type="button" onClick={() => setPending(article)}>Supprimer</button></div></td>
        </tr>)}</tbody></table></div>}
    </div>
    {pending && <ConfirmDialog title="Supprimer cet article ?" description={`« ${pending.title} » sera supprimé définitivement.`} busy={deleting} onCancel={() => setPending(null)} onConfirm={remove}/>}</>;
}
