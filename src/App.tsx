import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider, useToast } from './components/ui/Toast';
import { useAppearanceEffect } from './lib/hooks';
import { PublicLayout } from './components/public/PublicLayout';
import { AdminLayout } from './components/admin/AdminLayout';
import { HomePage } from './pages/HomePage';
import { JobsPage } from './pages/JobsPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { CompanyDetailPage } from './pages/CompanyDetailPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { SavedPage } from './pages/SavedPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { DashboardPage } from './pages/admin/DashboardPage';
import { AdminJobsPage } from './pages/admin/AdminJobsPage';
import { JobEditorPage } from './pages/admin/JobEditorPage';
import { AdminCompaniesPage } from './pages/admin/AdminCompaniesPage';
import { AdminArticlesPage } from './pages/admin/AdminArticlesPage';
import { ArticleEditorPage } from './pages/admin/ArticleEditorPage';
import { AdminApplicationsPage } from './pages/admin/AdminApplicationsPage';
import { CustomFieldsPage } from './pages/admin/CustomFieldsPage';
import { AppearancePage } from './pages/admin/AppearancePage';
import { NavigationPage } from './pages/admin/NavigationPage';
import { DataPage } from './pages/admin/DataPage';

/** Scrolls to the top of the page whenever the route (or its query string) changes. */
function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

/** Shows a thin progress bar at the top of the viewport while the route changes. */
function RouteProgress() {
  const { pathname } = useLocation();
  const [run, setRun] = useState(0);
  useEffect(() => {
    setRun((n) => n + 1);
  }, [pathname]);
  if (run === 0) return null;
  return (
    <div className="route-progress" key={run} aria-hidden="true">
      <span />
    </div>
  );
}

/** Shows a friendly toast if the browser refuses to persist data to localStorage. */
function StorageErrorListener() {
  const toast = useToast();
  useEffect(() => {
    const onStorageError = (event: Event) => {
      const detail = event instanceof CustomEvent && typeof event.detail === 'string' ? event.detail : '';
      toast.error(
        'Changes could not be saved',
        `Your browser’s local storage seems to be unavailable or full${detail ? ` (${detail})` : ''}. Free up space or leave private browsing, then try again.`,
      );
    };
    window.addEventListener('karira:storage-error', onStorageError);
    return () => window.removeEventListener('karira:storage-error', onStorageError);
  }, [toast]);
  return null;
}

function AppShell() {
  useAppearanceEffect();

  // Drop the first-paint boot splash once React has painted.
  useEffect(() => {
    document.getElementById('boot-splash')?.remove();
  }, []);

  return (
    <>
      <StorageErrorListener />
      <ScrollToTop />
      <RouteProgress />
      <Routes>
        {/* Public site */}
        <Route path="/" element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="jobs/:slug" element={<JobDetailPage />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="companies/:slug" element={<CompanyDetailPage />} />
          <Route path="articles" element={<ArticlesPage />} />
          <Route path="articles/:slug" element={<ArticleDetailPage />} />
          <Route path="saved" element={<SavedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Employer studio (admin) */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="jobs" element={<AdminJobsPage />} />
          <Route path="jobs/new" element={<JobEditorPage />} />
          <Route path="jobs/:id/edit" element={<JobEditorPage />} />
          <Route path="companies" element={<AdminCompaniesPage />} />
          <Route path="articles" element={<AdminArticlesPage />} />
          <Route path="articles/new" element={<ArticleEditorPage />} />
          <Route path="articles/:id/edit" element={<ArticleEditorPage />} />
          <Route path="applications" element={<AdminApplicationsPage />} />
          <Route path="custom-fields" element={<CustomFieldsPage />} />
          <Route path="appearance" element={<AppearancePage />} />
          <Route path="navigation" element={<NavigationPage />} />
          <Route path="data" element={<DataPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
