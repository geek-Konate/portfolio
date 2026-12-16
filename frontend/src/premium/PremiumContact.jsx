import { useState } from 'react';
import { submitContact } from '../services/api.js';
import { SectionIntro } from './PremiumShared.jsx';
import SeoHead from './SeoHead.jsx';
import { buildContactPayload } from './contactUtils.js';

export function ContactPage() {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === 'sending') return;
    const form = event.currentTarget;
    const payload = {
      ...buildContactPayload(new FormData(form)),
      agree_terms: true,
    };
    setStatus('sending');
    setError('');
    try {
      await submitContact(payload);
      form.reset();
      setStatus('success');
    } catch (err) {
      setStatus('error');
      const code = err?.response?.status;
      setError(
        code === 503
          ? "Le service de contact n'est pas encore configuré sur ce serveur."
          : "L'envoi du message a échoué. Veuillez réessayer.",
      );
    }
  }

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead title="Contact" description="Contactez-moi pour un projet de développement, de déploiement ou d'infrastructure." />
        <div className="contact-intro-wrap">
          <SectionIntro
            label="Contact / Collaboration"
            title="Parlons de votre projet."
            description="Une opportunité DevOps, un projet SaaS ou une architecture à fiabiliser ? Décrivez votre besoin ci-dessous."
          />
        </div>

        <div className="premium-contact-layout">
          <div className="contact-aside">
            <div className="contact-aside-number">DEV · DEPLOY · OPERATE</div>
            <h2>Du besoin à la mise en production.</h2>
            <p>Précisez votre objectif, votre pile technique actuelle et vos contraintes de délai pour un premier échange efficace.</p>
            <div className="contact-aside-list">
              <div>→ Développement Web &amp; API</div>
              <div>→ Conteneurisation &amp; Kubernetes</div>
              <div>→ Audit &amp; Sécurité CI/CD</div>
            </div>
          </div>

          <form id="contact-form" className="glass-card premium-contact" onSubmit={handleSubmit}>
            <div className="contact-two-cols">
              <label>
                <span>Prénom <span className="text-cyan">*</span></span>
                <input name="first_name" required maxLength={100} autoComplete="given-name" placeholder="Votre prénom" />
              </label>
              <label>
                <span>Nom <span className="text-cyan">*</span></span>
                <input name="last_name" required maxLength={100} autoComplete="family-name" placeholder="Votre nom" />
              </label>
            </div>

            <div className="contact-two-cols">
              <label>
                <span>Adresse e-mail <span className="text-cyan">*</span></span>
                <input name="email" type="email" required autoComplete="email" placeholder="vous@exemple.com" />
              </label>
              <label>
                <span>Téléphone (facultatif)</span>
                <input name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="+223 …" />
              </label>
            </div>

            <label>
              <span>Sujet <span className="text-cyan">*</span></span>
              <select name="topic" required defaultValue="">
                <option value="" disabled>Sélectionner un sujet</option>
                <option value="Collaboration">Collaboration</option>
                <option value="Développement d'application">Développement d'application</option>
                <option value="Infrastructure ou sécurité">Infrastructure ou sécurité</option>
                <option value="Opportunité professionnelle">Opportunité professionnelle</option>
              </select>
            </label>

            <label>
              <span>Message <span className="text-cyan">*</span></span>
              <textarea name="message" required rows={5} minLength={10} maxLength={5000} placeholder="Décrivez votre projet en quelques phrases…" />
            </label>

            <div className="contact-submit-row">
              <button type="submit" className="premium-primary" disabled={status === 'sending'}>
                <span>{status === 'sending' ? 'Envoi en cours…' : 'Envoyer le message'}</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </button>
              {status === 'success' && <span className="contact-success" role="status">Votre message a bien été envoyé.</span>}
              {status === 'error' && <span className="contact-error" role="alert">{error}</span>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
