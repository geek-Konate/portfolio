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
  return <div className="route-fallback" role="status" aria-live="polite">Chargement de la page…</div>;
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
