import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginAdmin } from '../services/api';
import SeoHead from '../premium/SeoHead.jsx';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginAdmin(username, password);
      navigate('/admin/projects', { replace: true });
    } catch (err) {
      setError(err.response?.status === 503
        ? 'Administration non configurée sur le serveur.'
        : err.response?.status === 429
          ? 'Trop de tentatives de connexion. Réessaie plus tard.'
          : 'Identifiants invalides ou connexion impossible.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B0F19] text-white flex items-center justify-center px-4">
      <SeoHead title="Connexion administrateur" description="Accès privé à la gestion du portfolio." noIndex />
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-8 space-y-5" autoComplete="on">
        <p className="text-xs uppercase tracking-[.2em] text-cyan-400">Portfolio · Administration</p>
        <h1 className="text-3xl font-semibold">Connexion sécurisée</h1>
        <p className="text-sm text-slate-400">Espace privé réservé à l'administrateur.</p>
        <div>
          <label htmlFor="admin-user" className="block mb-2 text-sm">Identifiant</label>
          <input id="admin-user" name="username" autoComplete="username" required maxLength={120} value={username} onChange={(event) => setUsername(event.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-4 py-3 focus:outline-none focus:border-cyan-400" />
        </div>
        <div>
          <label htmlFor="admin-password" className="block mb-2 text-sm">Mot de passe</label>
          <input id="admin-password" name="password" autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-4 py-3 focus:outline-none focus:border-cyan-400" />
        </div>
        {error && <p role="alert" className="text-red-300 text-sm">{error}</p>}
        <button type="submit" disabled={submitting} className="w-full rounded-lg bg-cyan-400 text-slate-950 font-semibold py-3 disabled:opacity-50">{submitting ? 'Connexion...' : 'Se connecter'}</button>
        <Link to="/" className="block text-center text-slate-400 text-sm hover:text-white">Retour au portfolio</Link>
      </form>
    </main>
  );
}
