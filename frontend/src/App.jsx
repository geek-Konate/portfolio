import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';

// Route-level splitting: visitors do not load administration bundles.
const PremiumLayout = lazy(() => import('./premium/PremiumLayout.jsx'));
const HomePage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.HomePage })));
const ProjectsPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.ProjectDetailPage })));
const LabPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.LabPage })));
const LabDetailPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.LabDetailPage })));
const AboutPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.AboutPage })));
const CvPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.CvPage })));
const PrivacyPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.PrivacyPage })));
const NotFoundPage = lazy(() => import('./premium/PremiumPages.jsx').then((m) => ({ default: m.NotFoundPage })));
const ArticlesPage = lazy(() => import('./premium/ArticlePages.jsx').then((m) => ({ default: m.ArticlesPage })));
const ArticleDetailPage = lazy(() => import('./premium/ArticlePages.jsx').then((m) => ({ default: m.ArticleDetailPage })));
const ContactPage = lazy(() => import('./premium/PremiumContact.jsx').then((m) => ({ default: m.ContactPage })));
const AdminLogin = lazy(() => import('./admin/AdminLogin.jsx'));
const AdminLayout = lazy(() => import('./admin/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./admin/AdminDashboard.jsx'));
const AdminProjects = lazy(() => import('./admin/AdminProjects.jsx'));
const AdminProjectEditor = lazy(() => import('./admin/AdminProjectEditor.jsx'));
const AdminLabs = lazy(() => import('./admin/AdminLabs.jsx'));
const AdminLabEditor = lazy(() => import('./admin/AdminLabEditor.jsx'));
const AdminArticles = lazy(() => import('./admin/AdminArticles.jsx'));
const AdminArticleEditor = lazy(() => import('./admin/AdminArticleEditor.jsx'));
const AdminCvBuilder = lazy(() => import('./admin/AdminCvBuilder.jsx'));
const AdminMedia = lazy(() => import('./admin/AdminMedia.jsx'));
const AdminProfile = lazy(() => import('./admin/AdminProfile.jsx'));

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Chargement"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        background: '#020617',
      }}
    >
      <style>{`
        @keyframes mkLoaderPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(34, 211, 238, 0.25), 0 0 24px rgba(34, 211, 238, 0.14); transform: scale(1); }
          50% { box-shadow: 0 0 0 10px rgba(34, 211, 238, 0), 0 0 36px rgba(129, 140, 248, 0.24); transform: scale(1.03); }
        }
        @keyframes mkLoaderBar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(250%); }
        }
      `}</style>
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          display: 'grid',
          placeItems: 'center',
          fontWeight: 800,
          fontSize: 20,
          letterSpacing: '-0.02em',
          color: '#f8fafc',
          background: 'rgba(15, 23, 42, 0.9)',
          border: '1px solid rgba(34, 211, 238, 0.35)',
          animation: 'mkLoaderPulse 1.8s ease-in-out infinite',
        }}
      >
        <span>M<span style={{ color: '#22d3ee' }}>.</span></span>
      </div>
      <div
        style={{
          width: 112,
          height: 2,
          borderRadius: 9999,
          overflow: 'hidden',
          background: 'rgba(148, 163, 184, 0.18)',
        }}
      >
        <div
          style={{
            width: '40%',
            height: '100%',
            borderRadius: 9999,
            background: 'linear-gradient(90deg, #22d3ee, #818cf8)',
            animation: 'mkLoaderBar 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite',
          }}
        />
      </div>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><Suspense fallback={<RouteFallback />}><Routes>
    <Route element={<PremiumLayout />}>
      <Route index element={<HomePage />} />
      <Route path="projects" element={<ProjectsPage />} />
      <Route path="projects/:id" element={<ProjectDetailPage />} />
      <Route path="lab" element={<LabPage />} />
      <Route path="lab/:slug" element={<LabDetailPage />} />
      <Route path="articles" element={<ArticlesPage />} />
      <Route path="articles/:slug" element={<ArticleDetailPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="cv" element={<CvPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="privacy" element={<PrivacyPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
    {/* Legacy success page promised nonexistent confirmation email; return to contact. */}
    <Route path="/contact/success" element={<Navigate to="/contact" replace />} />
    <Route path="/admin/login" element={<AdminLogin />} />
    <Route path="/admin" element={<AdminLayout />}>
      <Route index element={<AdminDashboard />} />
      <Route path="projects" element={<AdminProjects />} />
      <Route path="projects/new" element={<AdminProjectEditor />} />
      <Route path="projects/:id/edit" element={<AdminProjectEditor />} />
      <Route path="labs" element={<AdminLabs />} />
      <Route path="labs/new" element={<AdminLabEditor />} />
      <Route path="labs/:id/edit" element={<AdminLabEditor />} />
      <Route path="articles" element={<AdminArticles />} />
      <Route path="articles/new" element={<AdminArticleEditor />} />
      <Route path="articles/:id/edit" element={<AdminArticleEditor />} />
      <Route path="cv" element={<AdminCvBuilder />} />
      <Route path="media" element={<AdminMedia />} />
      <Route path="profile" element={<AdminProfile />} />
    </Route>
    <Route path="/projects_lists" element={<Navigate to="/admin/projects" replace />} />
    <Route path="/add_projects" element={<Navigate to="/admin/projects/new" replace />} />
  </Routes></Suspense></BrowserRouter>;
}
