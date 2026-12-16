import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function PageHeader({ eyebrow, title, description, action, href }) {
  return <div className="admin-page-header"><div><span className="admin-eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>{action && href && <Link to={href} className="admin-btn admin-btn-primary">{action} <span aria-hidden="true">↗</span></Link>}</div>;
}

export function Notice({ type = 'error', children }) {
  if (!children) return null;
  return <p className={`admin-notice admin-notice-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</p>;
}

export function ConfirmDialog({ title, description, busy, onCancel, onConfirm }) {
  useEffect(() => {
    function keydown(event) { if (event.key === 'Escape' && !busy) onCancel(); }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [busy, onCancel]);
  return <div className="admin-modal-backdrop"><div className="admin-modal" role="alertdialog" aria-modal="true" aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-description"><h2 id="admin-confirm-title">{title}</h2><p id="admin-confirm-description">{description}</p><div className="admin-form-actions"><button type="button" className="admin-btn admin-btn-ghost" disabled={busy} onClick={onCancel} autoFocus>Annuler</button><button type="button" className="admin-btn admin-btn-danger" disabled={busy} onClick={onConfirm}>{busy ? 'Suppression…' : 'Supprimer définitivement'}</button></div></div></div>;
}

export function StatCard({ label, value, suffix }) {
  return <div className="admin-stat"><span>{label}</span><strong>{value}</strong>{suffix && <small>{suffix}</small>}</div>;
}
