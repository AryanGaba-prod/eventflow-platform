import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/useAuthStore';
import { OrgProtectedRoute, AdminProtectedRoute } from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import OrgRegisterPage from './pages/OrgRegisterPage';
import OrgLoginPage from './pages/OrgLoginPage';
import OrgDashboardPage from './pages/OrgDashboardPage';
import CreateEventPage from './pages/CreateEventPage';
import EventBuilderPage from './pages/EventBuilderPage';
import EventManagePage from './pages/EventManagePage';
import PublicEventPage from './pages/PublicEventPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  const fetchOrg = useAuthStore((s) => s.fetchOrg);
  const fetchAdmin = useAuthStore((s) => s.fetchAdmin);

  useEffect(() => {
    fetchOrg();
    fetchAdmin();
  }, [fetchOrg, fetchAdmin]);

  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<OrgRegisterPage />} />
        <Route path="/login" element={<OrgLoginPage />} />
        <Route path="/event/:slug" element={<PublicEventPage />} />

        {/* Protected Organization Routes */}
        <Route
          path="/dashboard"
          element={
            <OrgProtectedRoute>
              <OrgDashboardPage />
            </OrgProtectedRoute>
          }
        />
        <Route
          path="/dashboard/events/new"
          element={
            <OrgProtectedRoute>
              <CreateEventPage />
            </OrgProtectedRoute>
          }
        />
        <Route
          path="/dashboard/events/:id/builder"
          element={
            <OrgProtectedRoute>
              <EventBuilderPage />
            </OrgProtectedRoute>
          }
        />
        <Route
          path="/dashboard/events/:id/manage"
          element={
            <OrgProtectedRoute>
              <EventManagePage />
            </OrgProtectedRoute>
          }
        />

        {/* Platform Admin Routes */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminDashboardPage />
            </AdminProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}