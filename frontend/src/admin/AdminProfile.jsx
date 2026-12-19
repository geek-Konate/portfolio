import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfile, updateProfile } from '../services/api.js';
import { MediaPicker } from './AdminMedia.jsx';
import { PageHeader, Notice } from './AdminShared.jsx';
import { apiError } from './adminUtils.js';

const EMPTY = {
  display_name: '',
  headline: '',
  bio: '',
  photo_url: '',
  github_url: '',
  linkedin_url: '',
  location: '',
  nationality: '',
  role_label: '',
  phone: '',
  email: '',
  degree: '',
  certifications: '',
  availability: '',
};

export default function AdminProfile() {
  const [profile, setProfile] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    getProfile()
      .then((data) => { if (active) setProfile({ ...EMPTY, ...data }); })
      .catch((err) => { if (active) setError(apiError(err, 'Impossible de charger le profil.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const change = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setNotice('');
  };

  async function save(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const updated = await updateProfile(profile);
      setProfile({ ...EMPTY, ...updated });
      setNotice('Profil enregistré. Recharge la page À propos pour voir les modifications.');
    } catch (err) {
      setError(apiError(err, 'Enregistrement impossible.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="IDENTITÉ / PORTFOLIO"
        title="Mon profil"
        description="Gère ta photo, ta biographie, tes liens et les cartes d'informations affichées sur la page À propos."
      />
      <Notice>{error}</Notice>
      <Notice type="success">{notice}</Notice>
      {loading ? (
        <p className="admin-muted" role="status">Chargement du profil…</p>
      ) : (
        <form className="admin-panel admin-form admin-profile-editor" onSubmit={save}>
          <div className="admin-profile-photo">
            {profile.photo_url ? (
              <img src={profile.photo_url} alt="Aperçu de ma photo de profil" />
            ) : (
              <div className="admin-profile-photo-empty">Aucune photo sélectionnée</div>
            )}
            <div>
              <h2>Photo de profil</h2>
              <p className="admin-muted">Importe d'abord une photo dans la médiathèque ou sélectionne une image existante. JPEG, PNG ou WebP, 5 Mio maximum.</p>
              <div className="admin-profile-actions">
                <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setPickerOpen(true)}>
                  Choisir une photo
                </button>
                {profile.photo_url && (
                  <button type="button" className="admin-btn admin-btn-danger" onClick={() => change('photo_url', '')}>
                    Retirer la photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="admin-form-grid">
            <label className="admin-field">
              Nom affiché
              <input value={profile.display_name} maxLength={120} onChange={(e) => change('display_name', e.target.value)} placeholder="Mamadou Konaté" />
            </label>
            <label className="admin-field">
              Titre professionnel
              <input value={profile.headline} maxLength={180} onChange={(e) => change('headline', e.target.value)} placeholder="Développeur Full-Stack & Ingénieur DevOps" />
            </label>
            <label className="admin-field admin-span-2">
              Biographie
              <textarea value={profile.bio} maxLength={3000} rows={5} onChange={(e) => change('bio', e.target.value)} placeholder="Décris ton parcours et ton approche en quelques phrases." />
            </label>
            <label className="admin-field">
              GitHub
              <input type="url" value={profile.github_url} maxLength={300} onChange={(e) => change('github_url', e.target.value)} placeholder="https://github.com/..." />
            </label>
            <label className="admin-field">
              LinkedIn
              <input type="url" value={profile.linkedin_url} maxLength={300} onChange={(e) => change('linkedin_url', e.target.value)} placeholder="https://www.linkedin.com/in/..." />
            </label>
          </div>

          <div style={{ marginTop: 28, paddingTop: 22, borderTop: '1px solid rgba(148,163,184,0.18)' }}>
            <h2 style={{ marginBottom: 6 }}>Cartes d'informations (page À propos)</h2>
            <p className="admin-muted" style={{ marginBottom: 18 }}>
              Chaque champ rempli s'affiche en carte sur la page À propos. Laisse un champ vide pour masquer la carte correspondante.
            </p>
            <div className="admin-form-grid">
              <label className="admin-field">
                Localisation
                <input value={profile.location} maxLength={140} onChange={(e) => change('location', e.target.value)} placeholder="Bamako, Mali" />
              </label>
              <label className="admin-field">
                Nationalité
                <input value={profile.nationality} maxLength={100} onChange={(e) => change('nationality', e.target.value)} placeholder="Malienne" />
              </label>
              <label className="admin-field">
                Poste
                <input value={profile.role_label} maxLength={160} onChange={(e) => change('role_label', e.target.value)} placeholder="Développeur Full-Stack & DevOps" />
              </label>
              <label className="admin-field">
                Téléphone
                <input value={profile.phone} maxLength={60} onChange={(e) => change('phone', e.target.value)} placeholder="+223 ..." />
              </label>
              <label className="admin-field">
                E-mail public
                <input type="email" value={profile.email} maxLength={180} onChange={(e) => change('email', e.target.value)} placeholder="contact@mamadoukonate.dev" />
              </label>
              <label className="admin-field">
                Diplôme
                <input value={profile.degree} maxLength={180} onChange={(e) => change('degree', e.target.value)} placeholder="Licence 3 Génie Logiciel" />
              </label>
              <label className="admin-field">
                Certifications
                <input value={profile.certifications} maxLength={260} onChange={(e) => change('certifications', e.target.value)} placeholder="Certificat NG SYSTEM · Kubernetes K3s" />
              </label>
              <label className="admin-field">
                Disponibilité
                <input value={profile.availability} maxLength={140} onChange={(e) => change('availability', e.target.value)} placeholder="Ouvert aux opportunités" />
              </label>
            </div>
          </div>

          <div className="admin-form-actions">
            <Link to="/about" className="admin-btn admin-btn-ghost" target="_blank" rel="noopener noreferrer">
              Voir le résultat ↗
            </Link>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
              {busy ? 'Enregistrement…' : 'Enregistrer mon profil'}
            </button>
          </div>
        </form>
      )}
      {pickerOpen && (
        <MediaPicker
          title="Choisir ma photo de profil"
          onSelect={(asset) => change('photo_url', asset.url)}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </>
  );
}
