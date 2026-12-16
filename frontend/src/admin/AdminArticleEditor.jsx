import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createArticle, getAdminArticle, updateArticle } from '../services/api.js';
import { apiError } from './adminUtils.js';
import { Notice, PageHeader } from './AdminShared.jsx';
import { slugifyArticle } from '../premium/articleUtils.js';
import ArticleBody from '../premium/ArticleBody.jsx';
import { MediaPicker } from './AdminMedia.jsx';
import { mediaMarkdown } from './mediaUtils.js';

const INITIAL = { title: '', slug: '', content: '', published: false };

export default function AdminArticleEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);
  useEffect(() => {
    if (!editing) return;
    let live = true;
    getAdminArticle(id).then((data) => { if (live) setForm({ ...data, slug: data.slug || '' }); })
      .catch((err) => { if (live) setError(apiError(err, 'Impossible de charger cet article.')); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [id, editing]);

  function changeTitle(value) {
    setForm((previous) => ({ ...previous, title: value, slug: !editing && !slugEdited ? slugifyArticle(value) : previous.slug }));
  }
  function change(key, value) { setForm((previous) => ({ ...previous, [key]: value })); }
  async function submit(event) {
    event.preventDefault(); setError(''); setSaving(true);
    const payload = { title: form.title.trim(), slug: form.slug.trim(), content: form.content.trim(), published: Boolean(form.published) };
    if (payload.title.length < 3 || payload.slug.length < 3 || payload.content.length < 10) { setError('Titre (3), slug (3) et article (10 caractères minimum) requis.'); setSaving(false); return; }
    try {
      if (editing) await updateArticle(id, payload);
      else await createArticle(payload);
      navigate('/admin/articles', { replace: true });
    } catch (err) { setError(apiError(err, 'Enregistrement impossible. Le slug est peut-être déjà utilisé.')); }
    finally { setSaving(false); }
  }
  return <><PageHeader eyebrow="WRITING / EDITOR" title={editing ? 'Modifier l’article' : 'Nouvel article'} description="Rédige un brouillon et utilise l'aperçu pour relire avant publication."/>
    {loading ? <p role="status">Chargement de l’article…</p> : <form onSubmit={submit} className="admin-panel admin-form admin-article-editor"><Notice>{error}</Notice>
      <div className="admin-form-grid"><label className="admin-field admin-span-2">Titre *<input required maxLength={200} value={form.title} onChange={(e) => changeTitle(e.target.value)} /></label>
        <label className="admin-field admin-span-2">Slug URL *<input required minLength={3} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={200} value={form.slug} onChange={(e) => { setSlugEdited(true); change('slug', e.target.value); }}/></label></div>
      <div className="admin-editor-switch"><button className={`admin-btn ${!preview ? 'admin-btn-primary' : 'admin-btn-ghost'}`} type="button" onClick={() => setPreview(false)}>Rédaction</button><button className={`admin-btn ${preview ? 'admin-btn-primary' : 'admin-btn-ghost'}`} type="button" onClick={() => setPreview(true)}>Aperçu</button><button className="admin-btn admin-btn-ghost" type="button" onClick={() => setMediaOpen(true)}>Insérer une image</button></div>
      {preview ? <div className="admin-markdown-preview"><ArticleBody content={form.content}/></div> : <label className="admin-field">Contenu * <small>Markdown simple : # titre, ## sous-titre, listes, citations, blocs de code ```</small><textarea required minLength={10} maxLength={100000} className="admin-code-textarea" rows={20} value={form.content} onChange={(e) => change('content', e.target.value)} /></label>}
      <fieldset className="admin-publish-panel"><legend>Publication</legend><label className="admin-checkbox"><input type="checkbox" checked={Boolean(form.published)} onChange={(e) => change('published', e.target.checked)}/> Rendre cet article visible publiquement</label><p>Par défaut, l'article reste en brouillon. Un article dépublié disparaît immédiatement des pages publiques.</p></fieldset>
      <div className="admin-form-actions"><Link to="/admin/articles" className="admin-btn admin-btn-ghost">Annuler</Link><button disabled={saving} type="submit" className="admin-btn admin-btn-primary">{saving ? 'Enregistrement…' : editing ? 'Enregistrer' : 'Créer l’article'}</button></div>
    </form>}
    {mediaOpen && <MediaPicker title="Ajouter une image dans l'article" onSelect={(asset) => { const markdown = mediaMarkdown(asset); if (markdown) { setForm((prev) => ({...prev, content: `${prev.content.trimEnd()}\n\n${markdown}\n` })); setPreview(false); } }} onClose={() => setMediaOpen(false)}/>}
  </>;
}
