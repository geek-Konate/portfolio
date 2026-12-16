import { useEffect, useState } from 'react';

const fallbackPhoto = '/img/devops-hero-y.png';

/** Use the owner's selected portrait, with the local Dev/Ops visual as a fallback. */
export default function Portrait({ profile, variant = 'hero' }) {
  const [photo, setPhoto] = useState(fallbackPhoto);
  useEffect(() => {
    if (!profile?.photo_url?.startsWith('/uploads/media/')) return;
    const preview = new Image();
    preview.onload = () => setPhoto(profile.photo_url);
    preview.src = profile.photo_url;
    return () => { preview.onload = null; };
  }, [profile?.photo_url]);
  return <figure className={`premium-portrait premium-portrait--${variant}`}>
    <img src={photo} alt={profile?.display_name ? `Portrait de ${profile.display_name}` : 'Mamadou Konaté — Développement et Opérations'} decoding="async" loading="eager" onError={(event) => { if (!event.currentTarget.src.endsWith(fallbackPhoto)) event.currentTarget.src = fallbackPhoto; }}/>
    <figcaption>
      <span className="premium-portrait-kicker">FOCUS TECHNIQUE</span>
      <strong>Architecture Backend · DevSecOps · SaaS</strong>
      <small>{profile?.location || 'Basé au Mali · Ouvert aux opportunités & collaborations'}</small>
    </figcaption>
  </figure>;
}
