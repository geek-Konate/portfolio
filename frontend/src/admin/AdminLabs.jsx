import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteLab, getAdminLabs, updateLab } from '../services/api.js';
import { apiError, STATUS_LABELS } from './adminUtils.js';
import { ConfirmDialog, Notice, PageHeader, StatCard } from './AdminShared.jsx';

export default function AdminLabs() {
  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [pending, setPending] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { const response = await getAdminLabs(); setLabs(Array.isArray(response) ? response : []); }
    catch (err) { setError(apiError(err, 'Impossible de charger les fiches Lab. Vérifie la création de la table lab_entries.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const filtered = useMemo(() => labs.filter((lab) => {
    const found = `${lab.title} ${lab.category} ${lab.description} ${(lab.stack || []).join(' ')}`.toLowerCase().includes(search.toLowerCase());
    return found && (filter === 'all' || (filter === 'published' ? lab.published : !lab.published));
  }), [labs, search, filter]);

  async function toggle(lab) {
    setUpdating(lab.id); setError('');
    try { const updated = await updateLab(lab.id, { published: !lab.published }); setLabs((previous) => previous.map((item) => item.id === lab.id ? updated : item)); }
    catch (err) { setError(apiError(err, 'Modification de publication impossible.')); }
    finally { setUpdating(null); }
  }
  async function remove() {
    if (!pending) return;
    setDeleting(true); setError('');
    try { await deleteLab(pending.id); setLabs((previous) => previous.filter((item) => item.id !== pending.id)); setPending(null); }
    catch (err) { setError(apiError(err, 'Suppression impossible.')); setPending(null); }
    finally { setDeleting(false); }
  }

  return <><PageHeader eyebrow="CONTENT / ENGINEERING LAB" title="Engineering Lab" description="Gère les expérimentations et décide explicitement quelles fiches seront publiques." action="Nouvelle fiche" href="/admin/labs/new"/>
    <Notice>{error}</Notice>
    <div className="admin-stats"><StatCard label="Fiches" value={labs.length}/><StatCard label="Publiées" value={labs.filter((lab) => lab.published).length}/><StatCard label="Brouillons" value={labs.filter((lab) => !lab.published).length}/></div>
    <div className="admin-panel"><div className="admin-table-toolbar"><label>Rechercher<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Titre, catégorie, technologie" /></label><label>Publication<select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Toutes les fiches</option><option value="published">Publiées</option><option value="draft">Non publiées</option></select></label><button className="admin-btn admin-btn-ghost" type="button" onClick={refresh}>Actualiser</button></div>
      {loading ? <p role="status">Chargement des fiches…</p> : filtered.length === 0 ? <p className="admin-empty">{search || filter !== 'all' ? 'Aucune fiche correspondant aux filtres.' : 'Aucune fiche Lab. Crée un brouillon pour commencer.'}</p> : <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Fiche</th><th>Catégorie</th><th>Travail</th><th>Publication</th><th>Actions</th></tr></thead><tbody>{filtered.map((lab) => <tr key={lab.id}><td><strong>{lab.title}</strong><span className="admin-table-sub">/lab/{lab.slug}</span></td><td>{lab.category}</td><td><span className="admin-pill">{STATUS_LABELS[lab.status] || lab.status}</span></td><td><button type="button" disabled={updating === lab.id} className={`admin-status ${lab.published ? 'is-published' : ''}`} onClick={() => toggle(lab)} aria-label={`${lab.published ? 'Retirer de la publication' : 'Publier'} ${lab.title}`}>{updating === lab.id ? 'Mise à jour…' : lab.published ? '● Publié' : '○ Brouillon'}</button></td><td><div className="admin-row-actions"><Link to={`/admin/labs/${lab.id}/edit`}>Modifier</Link>{lab.published && <Link to={`/lab/${lab.slug}`} target="_blank" rel="noopener noreferrer">Voir</Link>}<button type="button" onClick={() => setPending(lab)}>Supprimer</button></div></td></tr>)}</tbody></table></div>}
    </div>
    {pending && <ConfirmDialog title="Supprimer cette fiche Lab ?" description={`« ${pending.title} » sera supprimée définitivement de l'administration et du site public.`} busy={deleting} onCancel={() => setPending(null)} onConfirm={remove}/>}
  </>;
}
