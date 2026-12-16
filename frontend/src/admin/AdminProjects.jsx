import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteProject, getAdminProjects, updateProject } from '../services/api.js';
import { apiError } from './adminUtils.js';
import { ConfirmDialog, Notice, PageHeader, StatCard } from './AdminShared.jsx';

export default function AdminProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [updating, setUpdating] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { const value = await getAdminProjects(); setProjects(Array.isArray(value) ? value : []); }
    catch (err) { setError(apiError(err, 'Impossible de récupérer les projets.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const filtered = useMemo(() => projects.filter((project) => {
    const matches = `${project.title} ${project.description} ${(project.technologies || []).join(' ')}`.toLowerCase().includes(search.toLowerCase());
    return matches && (filter === 'all' || (filter === 'published' ? project.published : !project.published));
  }), [projects, search, filter]);

  async function toggle(project) {
    setUpdating(project.id); setError('');
    try { const updated = await updateProject(project.id, { published: !project.published }); setProjects((previous) => previous.map((item) => item.id === project.id ? updated : item)); }
    catch (err) { setError(apiError(err, 'Impossible de modifier la publication.')); }
    finally { setUpdating(null); }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(true); setError('');
    try { await deleteProject(confirm.id); setProjects((previous) => previous.filter((project) => project.id !== confirm.id)); setConfirm(null); }
    catch (err) { setError(apiError(err, 'Suppression impossible.')); setConfirm(null); }
    finally { setBusy(false); }
  }

  return <><PageHeader eyebrow="CONTENT / PROJECTS" title="Projets" description="Gère les brouillons, les études de cas et la publication des réalisations." action="Nouveau projet" href="/admin/projects/new" />
    <Notice>{error}</Notice>
    <div className="admin-stats"><StatCard label="Projets" value={projects.length}/><StatCard label="Publiés" value={projects.filter((item) => item.published).length}/><StatCard label="Brouillons" value={projects.filter((item) => !item.published).length}/><StatCard label="À la une" value={projects.filter((item) => item.featured).length}/><StatCard label="Avec captures" value={projects.filter((item) => (item.screenshots || []).length > 0).length}/></div>
    <div className="admin-panel"><div className="admin-table-toolbar"><label>Rechercher<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, description, technologie" /></label><label>Publication<select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Tous</option><option value="published">Publiés</option><option value="draft">Brouillons</option></select></label><button className="admin-btn admin-btn-ghost" type="button" onClick={refresh}>Actualiser</button></div>
      {loading ? <p role="status">Chargement des projets…</p> : filtered.length === 0 ? <p className="admin-empty">{search ? 'Aucun projet ne correspond à cette recherche.' : 'Aucun projet enregistré. Commence par créer une réalisation.'}</p> :
      <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Projet</th><th>Technologies</th><th>Publication</th><th>Mise en avant</th><th>Captures</th><th>Actions</th></tr></thead><tbody>{filtered.map((project) => <tr key={project.id}><td><strong>{project.title}</strong><span className="admin-table-sub">#{project.id} · {(project.description || '').slice(0, 100)}</span></td><td>{(project.technologies || []).slice(0, 3).join(' · ') || '—'}</td><td><button type="button" className={`admin-status ${project.published ? 'is-published' : ''}`} disabled={updating === project.id} onClick={() => toggle(project)} aria-label={`${project.published ? 'Dépublier' : 'Publier'} ${project.title}`}>{updating === project.id ? 'Mise à jour…' : project.published ? '● Publié' : '○ Brouillon'}</button></td><td><span className="admin-pill">{project.featured ? 'À la une' : 'Standard'}</span></td><td>{(project.screenshots || []).length}</td><td><div className="admin-row-actions"><Link to={`/admin/projects/${project.id}/edit`}>Modifier</Link>{project.published && <Link to={`/projects/${project.id}`} target="_blank" rel="noopener noreferrer">Voir</Link>}<button type="button" onClick={() => setConfirm(project)}>Supprimer</button></div></td></tr>)}</tbody></table></div>}
    </div>
    {confirm && <ConfirmDialog title="Supprimer ce projet ?" description={`« ${confirm.title} » sera supprimé définitivement, ainsi que ses captures locales associées.`} busy={busy} onCancel={() => setConfirm(null)} onConfirm={remove}/>}
  </>;
}
