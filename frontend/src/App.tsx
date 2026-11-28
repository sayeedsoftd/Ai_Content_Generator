import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/content/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { GeneratorPage } from './pages/GeneratorPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Admin Panel Components
import { AdminRoute } from './components/admin/AdminRoute';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminToolsPage } from './pages/admin/AdminToolsPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminPlansPage } from './pages/admin/AdminPlansPage';
import { AdminPaymentMethodsPage } from './pages/admin/AdminPaymentMethodsPage';
import { AdminCreditSettingsPage } from './pages/admin/AdminCreditSettingsPage';
import { GoogleOAuthProvider } from '@react-oauth/google';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'not-configured.apps.googleusercontent.com';

export const App: React.FC = () => {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
          <Routes>
            {/* Public Marketing and Authentication routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/pricing" element={<Navigate to="/app/subscription" replace />} />
            <Route path="/subscription" element={<Navigate to="/app/subscription" replace />} />

            {/* Protected SaaS App routes */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="generator" element={<GeneratorPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="subscription" element={<SubscriptionPage />} />
              <Route path="pricing" element={<SubscriptionPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Protected Admin Panel routes (Role-Based Access Control) */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminLayout />
                </AdminRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="plans" element={<AdminPlansPage />} />
              <Route path="payment-methods" element={<AdminPaymentMethodsPage />} />
              <Route path="credit-settings" element={<AdminCreditSettingsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="content" element={<AdminContentPage />} />
              <Route path="tools" element={<AdminToolsPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="logs" element={<AdminLogsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Catch-all 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </GoogleOAuthProvider>
  );
};

export default App;
