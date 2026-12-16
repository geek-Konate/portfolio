import { useEffect, useMemo, useState } from 'react';
import { deleteMedia, getAdminMedia, updateMediaAlt, uploadMedia } from '../services/api.js';
import { apiError } from './adminUtils.js';
import { ConfirmDialog, Notice, PageHeader } from './AdminShared.jsx';
import { filterMedia, formatMediaSize, isManagedMediaUrl } from './mediaUtils.js';

const PAGE_SIZE = 48;

/** Shared content: full library page and reusable picker (same backend). */
export function MediaBrowser({ onSelect }) {
  const picking = Boolean(onSelect);
  const [items, setItems] = useState([]);
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState('');
  const [altText, setAltText] = useState('');
  const [file, setFile] = useState(null);
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const visible = useMemo(() => filterMedia(items, search), [items, search]);

  useEffect(() => {
    let active = true;
    getAdminMedia({ skip: offset, limit: PAGE_SIZE })
      .then((data) => { if (active) { setItems(data); setDraft(Object.fromEntries(data.map((item) => [item.id, item.alt_text || '']))); setError(''); } })
      .catch((err) => { if (active) setError(apiError(err, 'Impossible de charger la médiathèque.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [offset, reload]);

  async function handleUpload(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!file) { setError('Sélectionne une image.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const created = await uploadMedia(file, altText);
      setFile(null); setAltText('');
      formElement.reset();
      setNotice('Image ajoutée et optimisée en WebP.');
      if (picking) onSelect(created);
      else if (offset) setOffset(0);
      else setReload((value) => value + 1);
    } catch (err) { setError(apiError(err, 'Envoi impossible.')); }
    finally { setBusy(false); }
  }

  async function copy(url) {
    try { await navigator.clipboard.writeText(url); setNotice('URL relative copiée.'); }
    catch { setError('Copie impossible. Sélectionne l’URL dans la carte.'); }
  }

  async function saveAlt(asset) {
    setBusy(true); setError('');
    try { await updateMediaAlt(asset.id, draft[asset.id] ?? ''); setNotice('Texte alternatif enregistré.'); setReload((value) => value + 1); }
    catch (err) { setError(apiError(err, 'Modification impossible.')); }
    finally { setBusy(false); }
  }

  async function confirmDelete() {
    if (!deleteCandidate) return;
    setBusy(true); setError('');
    try {
      await deleteMedia(deleteCandidate.id);
      setNotice('Média supprimé.');
      if (items.length === 1 && offset) setOffset((value) => Math.max(0, value - PAGE_SIZE));
      else setReload((value) => value + 1);
    } catch (err) { setError(apiError(err, 'Suppression impossible : média probablement utilisé.')); }
    finally { setBusy(false); setDeleteCandidate(null); }
  }

  return <div className="admin-media-browser">
    <form className="admin-panel admin-media-upload" onSubmit={handleUpload}>
      <div><span className="admin-eyebrow">UPLOAD / OPTIMISATION</span><h2>Importer une image</h2><p className="admin-muted">JPEG, PNG ou WebP · 5 Mio maximum · conversion WebP, métadonnées supprimées.</p></div>
      <label className="admin-field">Image<input required type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setFile(event.target.files?.[0] || null)}/></label>
      <label className="admin-field">Description alternative<input value={altText} maxLength={240} onChange={(event) => setAltText(event.target.value)} placeholder="Ex. Diagramme du flux d'authentification"/></label>
      <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>{busy ? 'Importation…' : 'Ajouter à la médiathèque'}</button>
    </form>
    <Notice>{error}</Notice><Notice type="success">{notice}</Notice>
    <div className="admin-media-toolbar"><label className="admin-field">Rechercher dans cette page<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom du fichier ou description…"/></label><span className="admin-muted">{loading ? 'Chargement…' : `${visible.length} média(s) affiché(s)`}</span></div>
    {loading ? <p role="status" className="admin-muted">Chargement des images…</p> : !visible.length ? <p className="admin-panel admin-muted">Aucune image sur cette page. Ajoute une image ou modifie la recherche.</p> : <div className="admin-media-grid">
      {visible.map((asset) => <article className="admin-media-card" key={asset.id}>
        {isManagedMediaUrl(asset.url) && <img loading="lazy" src={asset.url} alt={asset.alt_text || asset.original_name || 'Image sans description'}/>}
        <div className="admin-media-meta"><strong title={asset.original_name}>{asset.original_name}</strong><small>{asset.width} × {asset.height} · {formatMediaSize(asset.size_bytes)}</small><code title={asset.url}>{asset.url}</code></div>
        {picking ? <button type="button" className="admin-btn admin-btn-primary" onClick={() => onSelect(asset)}>Utiliser cette image</button> : <>
          <label className="admin-field">Texte alternatif<input value={draft[asset.id] ?? ''} maxLength={240} onChange={(event) => setDraft((value) => ({ ...value, [asset.id]: event.target.value }))}/></label>
          <div className="admin-media-actions"><button type="button" className="admin-btn admin-btn-ghost" disabled={busy} onClick={() => saveAlt(asset)}>Enregistrer</button><button type="button" className="admin-btn admin-btn-ghost" onClick={() => copy(asset.url)}>Copier URL</button><button type="button" className="admin-btn admin-btn-danger" disabled={busy} onClick={() => setDeleteCandidate(asset)}>Supprimer</button></div>
        </>}
      </article>)}
    </div>}
    <div className="admin-media-pagination"><button type="button" className="admin-btn admin-btn-ghost" disabled={!offset || loading} onClick={() => {setLoading(true); setOffset((v) => Math.max(0, v - PAGE_SIZE));}}>Précédent</button><span className="admin-muted">Page {1 + offset / PAGE_SIZE}</span><button type="button" className="admin-btn admin-btn-ghost" disabled={items.length < PAGE_SIZE || loading} onClick={() => {setLoading(true); setOffset((v) => v + PAGE_SIZE);}}>Suivant</button></div>
    {deleteCandidate && <ConfirmDialog title="Supprimer ce média ?" description="La suppression est définitive. Si cette image est utilisée dans un projet, un article ou un Lab, l'API refusera l'opération." busy={busy} onCancel={() => setDeleteCandidate(null)} onConfirm={confirmDelete}/>} 
  </div>;
}

export function MediaPicker({ onSelect, onClose, title = 'Choisir une image' }) {
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  return <div className="admin-modal-backdrop"><div className="admin-media-dialog" role="dialog" aria-modal="true" aria-labelledby="media-picker-title">
    <div className="admin-media-dialog-head"><h2 id="media-picker-title">{title}</h2><button autoFocus type="button" className="admin-btn admin-btn-ghost" onClick={onClose}>Fermer ×</button></div>
    <MediaBrowser onSelect={(asset) => { onSelect(asset); onClose(); }}/>
  </div></div>;
}

export default function AdminMedia() {
  return <><PageHeader eyebrow="CONTENT / ASSETS" title="Médiathèque" description="Images réutilisables dans les projets, le blog et le Engineering Lab. Les fichiers réellement utilisés ne peuvent pas être supprimés."/><MediaBrowser/></>;
}
