import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { AppLayout } from './components/layout/AppLayout';
import { initMobileApp } from './utils/mobile';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';

// Citizen Pages
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { ReportComplaint } from './pages/citizen/ReportComplaint';
import { MyComplaints } from './pages/citizen/MyComplaints';
import { NearbyIssues } from './pages/citizen/NearbyIssues';
import { ComplaintDetails } from './pages/citizen/ComplaintDetails';
import { DepartmentsPage } from './pages/citizen/DepartmentsPage';
import { CitizenProfile } from './pages/citizen/CitizenProfile';
import { NotificationsPage } from './pages/citizen/NotificationsPage';

// Officer Pages
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { AssignedComplaints } from './pages/officer/AssignedComplaints';
import { UpdateProgress } from './pages/officer/UpdateProgress';
import { ResolutionSubmission } from './pages/officer/ResolutionSubmission';

// Department Head Pages
import { DeptHeadDashboard } from './pages/dept_head/DeptHeadDashboard';
import { DepartmentComplaints } from './pages/dept_head/DepartmentComplaints';
import { ResolutionVerification } from './pages/dept_head/ResolutionVerification';
import { MasterIssuesReview } from './pages/dept_head/MasterIssuesReview';
import { OfficerWorkloads } from './pages/dept_head/OfficerWorkloads';
import { DepartmentReports } from './pages/dept_head/DepartmentReports';

// Super Admin Pages
import { SuperAdminDashboard } from './pages/admin/SuperAdminDashboard';
import { AllComplaints } from './pages/admin/AllComplaints';
import { DepartmentManagement } from './pages/admin/DepartmentManagement';
import { UserManagement } from './pages/admin/UserManagement';
import { SystemAnalytics } from './pages/admin/SystemAnalytics';
import { AdminSettings } from './pages/admin/AdminSettings';

// Protected Route Guard
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-500 font-semibold text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-ping" />
          <span>Validating Nagar360 Session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const roleRedirects = {
      citizen: '/citizen/dashboard',
      officer: '/officer/dashboard',
      dept_head: '/dept-head/dashboard',
      admin: '/admin/dashboard',
    };
    return <Navigate to={roleRedirects[role] || '/citizen/dashboard'} replace />;
  }

  return children;
};

export default function App() {
  useEffect(() => {
    initMobileApp((canGoBack) => {
      if (canGoBack) {
        window.history.back();
      }
    });
  }, []);

  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated Application Layout */}
            <Route element={<AppLayout />}>
              {/* Citizen Routes - Strictly Citizen Access */}
              <Route
                path="/citizen/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <CitizenDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/report"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <ReportComplaint />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/my-complaints"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <MyComplaints />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/nearby"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <NearbyIssues />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/complaints/:id"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <ComplaintDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/departments"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <DepartmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/profile"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <CitizenProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/citizen/notifications"
                element={
                  <ProtectedRoute allowedRoles={['citizen']}>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />

              {/* Municipal Officer Routes - Strictly Officer Access */}
              <Route
                path="/officer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['officer']}>
                    <OfficerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/officer/complaints"
                element={
                  <ProtectedRoute allowedRoles={['officer']}>
                    <AssignedComplaints />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/officer/progress"
                element={
                  <ProtectedRoute allowedRoles={['officer']}>
                    <UpdateProgress />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/officer/resolutions"
                element={
                  <ProtectedRoute allowedRoles={['officer']}>
                    <ResolutionSubmission />
                  </ProtectedRoute>
                }
              />

              {/* Department Head Routes */}
              <Route
                path="/dept-head/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <DeptHeadDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dept-head/complaints"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <DepartmentComplaints />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dept-head/verifications"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <ResolutionVerification />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dept-head/master-issues"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <MasterIssuesReview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dept-head/officers"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <OfficerWorkloads />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dept-head/reports"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <DepartmentReports />
                  </ProtectedRoute>
                }
              />

              {/* Super Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/complaints"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AllComplaints />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/departments"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DepartmentManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UserManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute allowedRoles={['dept_head', 'admin']}>
                    <SystemAnalytics />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminSettings />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
