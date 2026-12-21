import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { aiTailorCv, aiTranslateCv, getAdminProjects, getCv, updateCv } from '../services/api.js';
import { Notice, PageHeader } from './AdminShared.jsx';
import SeoHead from '../premium/SeoHead.jsx';

const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function moveItem(list, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  return copy;
}

const EMPTY_LANG = {
  headline: '',
  location: '',
  summary: '',
  skills: [],
  experiences: [],
  projects: [],
  education: [],
  certifications: [],
  languages: [],
  custom_sections: [],
};

function normalizeLangBlock(raw = {}) {
  return {
    headline: raw.headline || '',
    location: raw.location || '',
    summary: raw.summary || '',
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    experiences: Array.isArray(raw.experiences) ? raw.experiences : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    education: Array.isArray(raw.education) ? raw.education : [],
    certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
    languages: Array.isArray(raw.languages) ? raw.languages : [],
    custom_sections: Array.isArray(raw.custom_sections) ? raw.custom_sections : [],
  };
}

export default function AdminCvBuilder() {
  const [cv, setCv] = useState(null);
  const [activeLang, setActiveLang] = useState('fr');
  const [portfolioProjects, setPortfolioProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [skillInputs, setSkillInputs] = useState({});
  const [highlightInputs, setHighlightInputs] = useState({});
  const [translating, setTranslating] = useState(false);
  const [tailorOpen, setTailorOpen] = useState(false);
  const [jobText, setJobText] = useState('');
  const [tailorLang, setTailorLang] = useState('fr');
  const [tailorBusy, setTailorBusy] = useState(false);
  const [tailorResult, setTailorResult] = useState('');

  async function handleAiTranslate() {
    if (!cv || translating) return;
    setTranslating(true);
    setNotice({ type: '', text: '' });
    try {
      const frBlock = normalizeLangBlock(cv);
      const { en_data } = await aiTranslateCv(frBlock);
      setCv((prev) => ({ ...prev, en_data: normalizeLangBlock(en_data) }));
      setActiveLang('en');
      setNotice({
        type: 'success',
        text: 'CV traduit en anglais avec Gemini ! Relis la version EN puis clique sur « Enregistrer le CV ».',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err?.response?.data?.detail || 'Traduction IA impossible pour le moment.',
      });
    } finally {
      setTranslating(false);
    }
  }

  async function handleTailor(event) {
    event?.preventDefault();
    if (jobText.trim().length < 20 || tailorBusy) return;
    setTailorBusy(true);
    setTailorResult('');
    setNotice({ type: '', text: '' });
    try {
      const { result } = await aiTailorCv(jobText.trim(), tailorLang);
      setTailorResult(result);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err?.response?.data?.detail || "Impossible d'adapter le CV à cette offre.",
      });
    } finally {
      setTailorBusy(false);
    }
  }

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [cvData, projectsData] = await Promise.all([
        getCv(),
        getAdminProjects().catch(() => []),
      ]);
      setCv({
        full_name: cvData.full_name || '',
        email: cvData.email || '',
        phone: cvData.phone || '',
        website: cvData.website || '',
        github_url: cvData.github_url || '',
        linkedin_url: cvData.linkedin_url || '',
        ...normalizeLangBlock(cvData),
        en_data: normalizeLangBlock(cvData.en_data || EMPTY_LANG),
      });
      setPortfolioProjects(Array.isArray(projectsData) ? projectsData : []);
    } catch {
      setError('Impossible de charger le constructeur de CV.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function handleSave(event) {
    event?.preventDefault();
    if (!cv || saving) return;
    setSaving(true);
    setNotice({ type: '', text: '' });
    try {
      const saved = await updateCv(cv);
      setCv({
        full_name: saved.full_name || '',
        email: saved.email || '',
        phone: saved.phone || '',
        website: saved.website || '',
        github_url: saved.github_url || '',
        linkedin_url: saved.linkedin_url || '',
        ...normalizeLangBlock(saved),
        en_data: normalizeLangBlock(saved.en_data || EMPTY_LANG),
      });
      setNotice({ type: 'success', text: 'CV (FR & EN) enregistré et publié sur /cv.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err?.response?.data?.detail || 'Erreur lors de l’enregistrement du CV.',
      });
    } finally {
      setSaving(false);
    }
  }

  // Active language view (fr edits root fields, en edits cv.en_data)
  const activeData = cv ? (activeLang === 'fr' ? cv : cv.en_data) : null;

  function updateIdentityField(key, value) {
    setCv((prev) => ({ ...prev, [key]: value }));
  }

  function updateLangField(key, value) {
    if (activeLang === 'fr') {
      setCv((prev) => ({ ...prev, [key]: value }));
    } else {
      setCv((prev) => ({ ...prev, en_data: { ...prev.en_data, [key]: value } }));
    }
  }

  function updateListItem(listKey, index, patch) {
    const nextList = activeData[listKey].map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    updateLangField(listKey, nextList);
  }

  function removeListItem(listKey, index) {
    updateLangField(listKey, activeData[listKey].filter((_, idx) => idx !== index));
  }

  function reorderListItem(listKey, index, delta) {
    updateLangField(listKey, moveItem(activeData[listKey], index, delta));
  }

  function addSkillTag(groupIndex) {
    const raw = (skillInputs[groupIndex] || '').trim();
    if (!raw) return;
    const group = activeData.skills[groupIndex];
    if (!group.items.includes(raw)) {
      updateListItem('skills', groupIndex, { items: [...group.items, raw] });
    }
    setSkillInputs((prev) => ({ ...prev, [groupIndex]: '' }));
  }

  function addHighlight(expIndex) {
    const raw = (highlightInputs[expIndex] || '').trim();
    if (!raw) return;
    const exp = activeData.experiences[expIndex];
    updateListItem('experiences', expIndex, { highlights: [...(exp.highlights || []), raw] });
    setHighlightInputs((prev) => ({ ...prev, [expIndex]: '' }));
  }

  function importPortfolioProject(projectId) {
    if (!projectId) return;
    const found = portfolioProjects.find((p) => String(p.id) === String(projectId));
    if (!found) return;
    const stack = Array.isArray(found.technologies) ? found.technologies.join(', ') : '';
    updateLangField('projects', [
      ...activeData.projects,
      {
        id: uid('proj'),
        title: found.title || '',
        stack,
        period: '',
        url: found.github_url || found.live_url || '',
        description: found.description || '',
      },
    ]);
  }

  function copyFrToEn() {
    setCv((prev) => ({
      ...prev,
      en_data: normalizeLangBlock(JSON.parse(JSON.stringify(prev))),
    }));
    setNotice({ type: 'success', text: 'Contenu FR copié vers la version EN. Tu peux maintenant le traduire et enregistrer.' });
  }

  if (loading) return <div className="admin-loading" role="status">Chargement du constructeur de CV…</div>;
  if (error || !cv) {
    return (
      <div className="admin-page">
        <Notice type="error">{error || 'CV indisponible.'}</Notice>
        <button type="button" className="admin-btn admin-btn-ghost" onClick={loadAll}>Réessayer</button>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <SeoHead title="Constructeur CV" noIndex />
      <PageHeader
        eyebrow="ADMINISTRATION / CV DYNAMIQUE (FR & EN)"
        title="Constructeur de CV"
        description="Construis ton CV au format ATS en Français et en Anglais : identité, résumé, expériences, formations, compétences, projets, certifications et langues."
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`admin-btn ${activeLang === 'fr' ? 'admin-btn-primary' : 'admin-btn-ghost'}`}
            onClick={() => { setActiveLang('fr'); setSkillInputs({}); setHighlightInputs({}); }}
          >
            Français (FR)
          </button>
          <button
            type="button"
            className={`admin-btn ${activeLang === 'en' ? 'admin-btn-primary' : 'admin-btn-ghost'}`}
            onClick={() => { setActiveLang('en'); setSkillInputs({}); setHighlightInputs({}); }}
          >
            English (EN)
          </button>
          {activeLang === 'en' && (
            <button type="button" className="admin-btn admin-btn-ghost" onClick={copyFrToEn}>
              Copier FR → EN
            </button>
          )}
          <button
            type="button"
            className="admin-btn admin-btn-ghost"
            style={{ borderColor: 'rgba(34,211,238,0.45)', color: '#22d3ee' }}
            onClick={handleAiTranslate}
            disabled={translating}
          >
            {translating ? 'Traduction IA…' : '✦ Traduire FR → EN (IA)'}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-ghost"
            onClick={() => setTailorOpen((v) => !v)}
          >
            {tailorOpen ? 'Masquer l’outil offre' : '✦ Adapter à une offre (IA)'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="admin-btn admin-btn-ghost" to="/cv" target="_blank" rel="noopener noreferrer">
            Voir le CV public ↗
          </Link>
          <button type="button" className="admin-btn admin-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer le CV'}
          </button>
        </div>
      </div>

      <Notice type={notice.type || 'info'}>{notice.text}</Notice>

      {tailorOpen && (
        <section className="admin-panel" style={{ padding: 20, marginBottom: 18, borderColor: 'rgba(34,211,238,0.35)' }}>
          <h2 style={{ marginTop: 0, marginBottom: 6 }}>✦ Adapter mon CV à une offre d’emploi</h2>
          <p className="admin-muted" style={{ marginBottom: 12 }}>
            Colle le texte d’une annonce LinkedIn ou offre de stage : Gemini génère un résumé adapté, le top 3 des projets à mettre en avant et un brouillon de mail prêt à envoyer.
          </p>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <button type="button" className={`admin-btn ${tailorLang === 'fr' ? 'admin-btn-primary' : 'admin-btn-ghost'}`} onClick={() => setTailorLang('fr')}>Sortie FR</button>
            <button type="button" className={`admin-btn ${tailorLang === 'en' ? 'admin-btn-primary' : 'admin-btn-ghost'}`} onClick={() => setTailorLang('en')}>Sortie EN</button>
          </div>
          <textarea
            rows={5}
            value={jobText}
            onChange={(e) => setJobText(e.target.value)}
            placeholder="Colle ici la description de l’offre d’emploi / stage…"
            style={{ width: '100%', marginBottom: 10, padding: '10px 12px', borderRadius: 10, background: 'rgba(6,9,15,0.85)', color: '#f8fafc', border: '1px solid rgba(148,163,184,0.22)' }}
          />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="admin-btn admin-btn-primary" disabled={tailorBusy || jobText.trim().length < 20} onClick={handleTailor}>
              {tailorBusy ? 'Analyse en cours…' : 'Générer l’adaptation'}
            </button>
            {tailorResult && (
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() => navigator.clipboard?.writeText(tailorResult)}
              >
                Copier le résultat
              </button>
            )}
          </div>
          {tailorResult && (
            <pre style={{ marginTop: 14, padding: 14, borderRadius: 10, background: 'rgba(2,6,23,0.9)', border: '1px solid rgba(148,163,184,0.2)', color: '#e2e8f0', whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.88rem', lineHeight: 1.55 }}>
              {tailorResult}
            </pre>
          )}
        </section>
      )}

      <form className="admin-form admin-cv-form" onSubmit={handleSave} style={{ display: 'grid', gap: 20 }}>
        {/* 1. Identité & Coordonnées */}
        <section className="admin-panel" style={{ padding: 20 }}>
          <h2 style={{ marginTop: 0, marginBottom: 14 }}>1. Identité &amp; Coordonnées ({activeLang.toUpperCase()})</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <label className="admin-field">Nom complet<input value={cv.full_name} onChange={(e) => updateIdentityField('full_name', e.target.value)} required /></label>
            <label className="admin-field">Titre / Poste ({activeLang.toUpperCase()})<input value={activeData.headline} onChange={(e) => updateLangField('headline', e.target.value)} placeholder="Full-Stack Developer | DevOps Engineer" /></label>
            <label className="admin-field">Localisation ({activeLang.toUpperCase()})<input value={activeData.location} onChange={(e) => updateLangField('location', e.target.value)} placeholder="Bamako, Mali" /></label>
            <label className="admin-field">E-mail<input type="email" value={cv.email} onChange={(e) => updateIdentityField('email', e.target.value)} placeholder="contact@exemple.com" /></label>
            <label className="admin-field">Téléphone<input value={cv.phone} onChange={(e) => updateIdentityField('phone', e.target.value)} placeholder="+223 …" /></label>
            <label className="admin-field">GitHub<input value={cv.github_url} onChange={(e) => updateIdentityField('github_url', e.target.value)} placeholder="https://github.com/..." /></label>
            <label className="admin-field">LinkedIn<input value={cv.linkedin_url} onChange={(e) => updateIdentityField('linkedin_url', e.target.value)} placeholder="https://linkedin.com/in/..." /></label>
            <label className="admin-field">Site web / Portfolio<input value={cv.website} onChange={(e) => updateIdentityField('website', e.target.value)} placeholder="https://..." /></label>
          </div>
          <label className="admin-field" style={{ marginTop: 12 }}>
            Résumé professionnel ({activeLang.toUpperCase()})
            <textarea rows={3} value={activeData.summary} onChange={(e) => updateLangField('summary', e.target.value)} />
          </label>
        </section>

        {/* 2. Expériences */}
        <section className="admin-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>2. Expériences professionnelles ({activeLang.toUpperCase()})</h2>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => updateLangField('experiences', [...activeData.experiences, { id: uid('exp'), title: '', organization: '', period: '', location: '', description: '', highlights: [] }])}
            >
              + Ajouter une expérience
            </button>
          </div>
          {activeData.experiences.map((exp, idx) => (
            <div key={exp.id || idx} style={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 10 }}>
                <label className="admin-field">Poste / Rôle<input value={exp.title} onChange={(e) => updateListItem('experiences', idx, { title: e.target.value })} required /></label>
                <label className="admin-field">Organisation / Entreprise<input value={exp.organization} onChange={(e) => updateListItem('experiences', idx, { organization: e.target.value })} /></label>
                <label className="admin-field">Période<input value={exp.period} onChange={(e) => updateListItem('experiences', idx, { period: e.target.value })} placeholder="Ex: 2025 – Present" /></label>
                <label className="admin-field">Lieu<input value={exp.location} onChange={(e) => updateListItem('experiences', idx, { location: e.target.value })} /></label>
              </div>
              <label className="admin-field">Description<textarea rows={2} value={exp.description} onChange={(e) => updateListItem('experiences', idx, { description: e.target.value })} /></label>
              <div style={{ marginTop: 10 }}>
                <small style={{ display: 'block', marginBottom: 6, opacity: 0.8 }}>Points clés</small>
                {(exp.highlights || []).map((h, hIdx) => (
                  <div key={hIdx} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ flex: 1, fontSize: 13 }}>• {h}</span>
                    <button type="button" className="admin-btn admin-btn-danger" onClick={() => updateListItem('experiences', idx, { highlights: exp.highlights.filter((_, i) => i !== hIdx) })}>Retirer</button>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={highlightInputs[idx] || ''}
                    onChange={(e) => setHighlightInputs((prev) => ({ ...prev, [idx]: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHighlight(idx); } }}
                    placeholder="Ajouter un point clé…"
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="admin-btn admin-btn-ghost" onClick={() => addHighlight(idx)}>+ Point</button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('experiences', idx, -1)} disabled={idx === 0}>↑</button>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('experiences', idx, 1)} disabled={idx === activeData.experiences.length - 1}>↓</button>
                <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('experiences', idx)}>Supprimer</button>
              </div>
            </div>
          ))}
        </section>

        {/* 3. Formations */}
        <section className="admin-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>3. Formations ({activeLang.toUpperCase()})</h2>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => updateLangField('education', [...activeData.education, { id: uid('edu'), degree: '', school: '', period: '', location: '', details: '' }])}
            >
              + Ajouter une formation
            </button>
          </div>
          {activeData.education.map((edu, idx) => (
            <div key={edu.id || idx} style={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 10 }}>
                <label className="admin-field">Diplôme / Formation<input value={edu.degree} onChange={(e) => updateListItem('education', idx, { degree: e.target.value })} required /></label>
                <label className="admin-field">Établissement<input value={edu.school} onChange={(e) => updateListItem('education', idx, { school: e.target.value })} /></label>
                <label className="admin-field">Période<input value={edu.period} onChange={(e) => updateListItem('education', idx, { period: e.target.value })} placeholder="Ex: 2023 – 2026" /></label>
                <label className="admin-field">Lieu<input value={edu.location} onChange={(e) => updateListItem('education', idx, { location: e.target.value })} /></label>
              </div>
              <label className="admin-field">Détails / Spécialisation<textarea rows={2} value={edu.details} onChange={(e) => updateListItem('education', idx, { details: e.target.value })} /></label>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('education', idx, -1)} disabled={idx === 0}>↑</button>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('education', idx, 1)} disabled={idx === activeData.education.length - 1}>↓</button>
                <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('education', idx)}>Supprimer</button>
              </div>
            </div>
          ))}
        </section>

        {/* 4. Compétences */}
        <section className="admin-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>4. Compétences ({activeLang.toUpperCase()})</h2>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => updateLangField('skills', [...activeData.skills, { id: uid('skill'), category: 'Nouvelle catégorie', items: [] }])}
            >
              + Ajouter une catégorie
            </button>
          </div>
          {activeData.skills.map((group, idx) => (
            <div key={group.id || idx} style={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
                <input
                  value={group.category}
                  onChange={(e) => updateListItem('skills', idx, { category: e.target.value })}
                  placeholder="Nom de la catégorie"
                  style={{ flex: 1, minWidth: 180 }}
                />
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('skills', idx, -1)} disabled={idx === 0}>↑</button>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('skills', idx, 1)} disabled={idx === activeData.skills.length - 1}>↓</button>
                <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('skills', idx)}>Supprimer</button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {(group.items || []).map((skill, sIdx) => (
                  <span key={`${skill}-${sIdx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 6, background: 'rgba(34,211,238,0.12)', border: '1px solid rgba(34,211,238,0.3)', fontSize: 12 }}>
                    {skill}
                    <button
                      type="button"
                      aria-label={`Retirer ${skill}`}
                      onClick={() => updateListItem('skills', idx, { items: group.items.filter((_, i) => i !== sIdx) })}
                      style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={skillInputs[idx] || ''}
                  onChange={(e) => setSkillInputs((prev) => ({ ...prev, [idx]: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkillTag(idx); } }}
                  placeholder="Nouvelle compétence (ex: Kubernetes, Terraform…)"
                  style={{ flex: 1 }}
                />
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => addSkillTag(idx)}>+ Ajouter</button>
              </div>
            </div>
          ))}
        </section>

        {/* 5. Projets sur CV */}
        <section className="admin-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>5. Projets sur le CV ({activeLang.toUpperCase()})</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {portfolioProjects.length > 0 && (
                <select defaultValue="" onChange={(e) => { importPortfolioProject(e.target.value); e.target.value = ''; }}>
                  <option value="" disabled>Importer un projet existant…</option>
                  {portfolioProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() => updateLangField('projects', [...activeData.projects, { id: uid('proj'), title: '', stack: '', period: '', url: '', description: '' }])}
              >
                + Ajouter un projet
              </button>
            </div>
          </div>
          {activeData.projects.map((proj, idx) => (
            <div key={proj.id || idx} style={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 10 }}>
                <label className="admin-field">Titre du projet<input value={proj.title} onChange={(e) => updateListItem('projects', idx, { title: e.target.value })} required /></label>
                <label className="admin-field">Technologies / Stack<input value={proj.stack} onChange={(e) => updateListItem('projects', idx, { stack: e.target.value })} placeholder="FastAPI, React, Docker" /></label>
                <label className="admin-field">Période / Année<input value={proj.period} onChange={(e) => updateListItem('projects', idx, { period: e.target.value })} placeholder="2026" /></label>
                <label className="admin-field">Lien (GitHub / Démo)<input value={proj.url} onChange={(e) => updateListItem('projects', idx, { url: e.target.value })} /></label>
              </div>
              <label className="admin-field">Description<textarea rows={2} value={proj.description} onChange={(e) => updateListItem('projects', idx, { description: e.target.value })} /></label>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('projects', idx, -1)} disabled={idx === 0}>↑</button>
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => reorderListItem('projects', idx, 1)} disabled={idx === activeData.projects.length - 1}>↓</button>
                <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('projects', idx)}>Supprimer</button>
              </div>
            </div>
          ))}
        </section>

        {/* 6. Certifications & Langues */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          <section className="admin-panel" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>6. Certifications ({activeLang.toUpperCase()})</h2>
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() => updateLangField('certifications', [...activeData.certifications, { id: uid('cert'), name: '', issuer: '', year: '' }])}
              >
                + Ajouter
              </button>
            </div>
            {activeData.certifications.map((cert, idx) => (
              <div key={cert.id || idx} style={{ display: 'grid', gap: 8, border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 12, marginBottom: 10 }}>
                <input value={cert.name} onChange={(e) => updateListItem('certifications', idx, { name: e.target.value })} placeholder="Nom de la certification" required />
                <div style={{ display: 'flex', gap: 8 }}>
                  <input value={cert.issuer} onChange={(e) => updateListItem('certifications', idx, { issuer: e.target.value })} placeholder="Organisme" style={{ flex: 1 }} />
                  <input value={cert.year} onChange={(e) => updateListItem('certifications', idx, { year: e.target.value })} placeholder="Année" style={{ width: 90 }} />
                  <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('certifications', idx)}>×</button>
                </div>
              </div>
            ))}
          </section>

          <section className="admin-panel" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0 }}>7. Langues ({activeLang.toUpperCase()})</h2>
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() => updateLangField('languages', [...activeData.languages, { id: uid('lang'), name: '', level: '' }])}
              >
                + Ajouter
              </button>
            </div>
            {activeData.languages.map((lang, idx) => (
              <div key={lang.id || idx} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <input value={lang.name} onChange={(e) => updateListItem('languages', idx, { name: e.target.value })} placeholder="Langue" required style={{ flex: 1 }} />
                <input value={lang.level} onChange={(e) => updateListItem('languages', idx, { level: e.target.value })} placeholder="Niveau" style={{ flex: 1 }} />
                <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('languages', idx)}>×</button>
              </div>
            ))}
          </section>
        </div>

        {/* 8. Sections personnalisées */}
        <section className="admin-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>8. Sections personnalisées ({activeLang.toUpperCase()})</h2>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => updateLangField('custom_sections', [...activeData.custom_sections, { id: uid('sec'), title: 'Nouvelle section', items: [] }])}
            >
              + Ajouter une section
            </button>
          </div>
          {activeData.custom_sections.map((sec, sIdx) => (
            <div key={sec.id || sIdx} style={{ border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                <input
                  value={sec.title}
                  onChange={(e) => updateListItem('custom_sections', sIdx, { title: e.target.value })}
                  placeholder="Titre de la section"
                  required
                  style={{ flex: 1, minWidth: 180 }}
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost"
                  onClick={() => updateListItem('custom_sections', sIdx, {
                    items: [...(sec.items || []), { id: uid('item'), title: '', subtitle: '', period: '', description: '' }],
                  })}
                >
                  + Élément
                </button>
                <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeListItem('custom_sections', sIdx)}>Supprimer section</button>
              </div>
              {(sec.items || []).map((item, iIdx) => (
                <div key={item.id || iIdx} style={{ display: 'grid', gap: 8, padding: 10, background: 'rgba(15,23,42,0.4)', borderRadius: 8, marginBottom: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                    <input
                      value={item.title}
                      onChange={(e) => {
                        const next = sec.items.map((it, i) => (i === iIdx ? { ...it, title: e.target.value } : it));
                        updateListItem('custom_sections', sIdx, { items: next });
                      }}
                      placeholder="Titre"
                      required
                    />
                    <input
                      value={item.subtitle}
                      onChange={(e) => {
                        const next = sec.items.map((it, i) => (i === iIdx ? { ...it, subtitle: e.target.value } : it));
                        updateListItem('custom_sections', sIdx, { items: next });
                      }}
                      placeholder="Sous-titre"
                    />
                    <input
                      value={item.period}
                      onChange={(e) => {
                        const next = sec.items.map((it, i) => (i === iIdx ? { ...it, period: e.target.value } : it));
                        updateListItem('custom_sections', sIdx, { items: next });
                      }}
                      placeholder="Période"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={item.description}
                      onChange={(e) => {
                        const next = sec.items.map((it, i) => (i === iIdx ? { ...it, description: e.target.value } : it));
                        updateListItem('custom_sections', sIdx, { items: next });
                      }}
                      placeholder="Description"
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      onClick={() => updateListItem('custom_sections', sIdx, { items: sec.items.filter((_, i) => i !== iIdx) })}
                    >
                      Retirer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </section>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer le CV'}
          </button>
        </div>
      </form>
    </div>
  );
}
