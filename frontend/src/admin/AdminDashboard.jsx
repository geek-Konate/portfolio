import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminOverview } from '../services/api.js';
import { Notice, PageHeader, StatCard } from './AdminShared.jsx';

export default function AdminDashboard() {
  const [state, setState] = useState({ loading: true, overview: null, error: '' });
  useEffect(() => {
    let active = true;
    getAdminOverview().then((overview) => {
      if (active) setState({ loading: false, overview, error: '' });
    }).catch(() => { if (active) setState((previous) => ({ ...previous, loading: false, error: 'Certaines statistiques ne sont pas disponibles. Vérifie la table lab_entries et le backend.' })); });
    return () => { active = false; };
  }, []);
  const overview = state.overview;
  return <><PageHeader eyebrow="DASHBOARD / CONTENT MANAGEMENT" title="Vue d’ensemble" description="Ton espace de gestion des projets et des expérimentations techniques."/>
    <Notice>{state.error}</Notice>
    {state.loading ? <p role="status">Chargement des statistiques…</p> : overview ? <div className="admin-stats"><StatCard label="Projets enregistrés" value={overview.projects}/><StatCard label="Projets publiés" value={overview.published_projects}/><StatCard label="Projets en brouillon" value={overview.draft_projects}/><StatCard label="Articles publiés" value={overview.published_articles}/><StatCard label="Projets à la une" value={overview.featured_projects}/><StatCard label="Fiches Lab" value={overview.labs}/><StatCard label="Labs publiés" value={overview.published_labs}/></div> : null}
    <div className="admin-quick-grid"><section className="admin-panel"><span className="admin-eyebrow">PROJECT MANAGEMENT</span><h2>Gérer les réalisations</h2><p>Modifier les technologies, ressources, captures et projets mis en avant.</p><Link className="admin-btn admin-btn-primary" to="/admin/projects">Ouvrir les projets ↗</Link></section><section className="admin-panel"><span className="admin-eyebrow">ENGINEERING LAB</span><h2>Documenter et publier</h2><p>Créer un brouillon, documenter une architecture, puis publier la fiche lorsque son contenu est prêt.</p><Link className="admin-btn admin-btn-primary" to="/admin/labs">Ouvrir le Lab ↗</Link></section></div>
    <section className="admin-panel"><span className="admin-eyebrow">BLOG / PUBLICATION</span><h2>Rédiger des articles techniques</h2><p>Préparer des brouillons et publier des retours d'expérience depuis l'administration.</p><Link className="admin-btn admin-btn-primary" to="/admin/articles">Gérer les articles ↗</Link></section>
    <section className="admin-panel" style={{marginTop:18}}><span className="admin-eyebrow">ASSETS / MEDIA</span><h2>Médiathèque réutilisable</h2><p>Importer et optimiser des images, puis les utiliser dans les projets et articles.</p><Link className="admin-btn admin-btn-ghost" to="/admin/media">Gérer les médias ↗</Link></section>
    <p className="admin-muted admin-footnote">Les chiffres proviennent de ton API locale. Aucun indicateur n’est simulé.</p>
  </>;
}
