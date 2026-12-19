import { useState } from 'react';
import { submitContact } from '../services/api.js';
import { useLanguage } from './i18n.jsx';
import { SectionIntro } from './PremiumShared.jsx';
import SeoHead from './SeoHead.jsx';
import { buildContactPayload } from './contactUtils.js';

export function ContactPage() {
  const { t } = useLanguage();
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
      setError(code === 503 ? t.contact.error503 : t.contact.errorGeneric);
    }
  }

  return (
    <div className="page-view active">
      <div className="premium-container premium-page">
        <SeoHead title={t.contact.seoTitle} description={t.contact.seoDesc} />
        <div className="contact-intro-wrap">
          <SectionIntro
            label={t.contact.eyebrow}
            title={t.contact.title}
            description={t.contact.desc}
          />
        </div>

        <div className="premium-contact-layout">
          <div className="contact-aside">
            <div className="contact-aside-number">DEV · DEPLOY · OPERATE</div>
            <h2>{t.contact.asideTitle}</h2>
            <p>{t.contact.asideText}</p>
            <div className="contact-aside-list">
              {t.contact.asideList.map((item) => (
                <div key={item}>{item}</div>
              ))}
            </div>
          </div>

          <form id="contact-form" className="glass-card premium-contact" onSubmit={handleSubmit}>
            <div className="contact-two-cols">
              <label>
                <span>{t.contact.firstName} <span className="text-cyan">*</span></span>
                <input name="first_name" required maxLength={100} autoComplete="given-name" placeholder={t.contact.firstNamePlaceholder} />
              </label>
              <label>
                <span>{t.contact.lastName} <span className="text-cyan">*</span></span>
                <input name="last_name" required maxLength={100} autoComplete="family-name" placeholder={t.contact.lastNamePlaceholder} />
              </label>
            </div>

            <div className="contact-two-cols">
              <label>
                <span>{t.contact.email} <span className="text-cyan">*</span></span>
                <input name="email" type="email" required autoComplete="email" placeholder={t.contact.emailPlaceholder} />
              </label>
              <label>
                <span>{t.contact.phone}</span>
                <input name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="+223 …" />
              </label>
            </div>

            <label>
              <span>{t.contact.topic} <span className="text-cyan">*</span></span>
              <select name="topic" required defaultValue="">
                <option value="" disabled>{t.contact.topicPlaceholder}</option>
                {t.contact.topics.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>

            <label>
              <span>{t.contact.message} <span className="text-cyan">*</span></span>
              <textarea name="message" required rows={5} minLength={10} maxLength={5000} placeholder={t.contact.messagePlaceholder} />
            </label>

            <div className="contact-submit-row">
              <button type="submit" className="premium-primary" disabled={status === 'sending'}>
                <span>{status === 'sending' ? t.contact.sending : t.contact.send}</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                </svg>
              </button>
              {status === 'success' && <span className="contact-success" role="status">{t.contact.success}</span>}
              {status === 'error' && <span className="contact-error" role="alert">{error}</span>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
