import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider, useToast } from './components/ui/Toast';
import { useAppearanceEffect } from './lib/hooks';
import { PublicLayout } from './components/public/PublicLayout';
import { AdminLayout } from './components/admin/AdminLayout';
import { RequireAdmin, RequireAuth, RequireStaff } from './components/auth/Guards';
import { SignInPage } from './pages/auth/SignInPage';
import { SignUpPage } from './pages/auth/SignUpPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProfilePage } from './pages/PublicProfilePage';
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
import { AdminUsersPage } from './pages/admin/AdminUsersPage';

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
        {/* Account */}
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />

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
          <Route
            path="profile"
            element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            }
          />
          <Route path="u/:id" element={<PublicProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Employer studio (admin) — requires an HRD or admin account */}
        <Route
          path="/admin"
          element={
            <RequireStaff>
              <AdminLayout />
            </RequireStaff>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="jobs" element={<AdminJobsPage />} />
          <Route path="jobs/new" element={<JobEditorPage />} />
          <Route path="jobs/:id/edit" element={<JobEditorPage />} />
          <Route path="applications" element={<AdminApplicationsPage />} />
          {/* Full-admin area */}
          <Route
            path="companies"
            element={
              <RequireAdmin>
                <AdminCompaniesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="articles"
            element={
              <RequireAdmin>
                <AdminArticlesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="articles/new"
            element={
              <RequireAdmin>
                <ArticleEditorPage />
              </RequireAdmin>
            }
          />
          <Route
            path="articles/:id/edit"
            element={
              <RequireAdmin>
                <ArticleEditorPage />
              </RequireAdmin>
            }
          />
          <Route
            path="custom-fields"
            element={
              <RequireAdmin>
                <CustomFieldsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="appearance"
            element={
              <RequireAdmin>
                <AppearancePage />
              </RequireAdmin>
            }
          />
          <Route
            path="navigation"
            element={
              <RequireAdmin>
                <NavigationPage />
              </RequireAdmin>
            }
          />
          <Route
            path="data"
            element={
              <RequireAdmin>
                <DataPage />
              </RequireAdmin>
            }
          />
          <Route
            path="users"
            element={
              <RequireAdmin>
                <AdminUsersPage />
              </RequireAdmin>
            }
          />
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
