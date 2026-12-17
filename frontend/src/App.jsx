import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import StudentDashboardPage from './pages/StudentDashboardPage';
import WorkshopsPage from './pages/WorkshopsPage';
import WorkshopDetailsPage from './pages/WorkshopDetailsPage';
import RegistrationStatusPage from './pages/RegistrationStatusPage';
import QRCheckInPage from './pages/QRCheckInPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import WorkshopManagementPage from './pages/WorkshopManagementPage';
import StudentApprovalPage from './pages/StudentApprovalPage';
import LiveAttendancePage from './pages/LiveAttendancePage';
import ReportsPage from './pages/ReportsPage';
import MentorDashboardPage from './pages/MentorDashboardPage';

const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <ToastContainer />
            <Routes>
              {/* Public Pages */}
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/workshops" element={<WorkshopsPage />} />
              <Route path="/workshops/:id" element={<WorkshopDetailsPage />} />

              {/* Student Pages */}
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/registrations"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <RegistrationStatusPage />
                  </ProtectedRoute>
                }
              />

              {/* Shared QR Check-in Page (Admin Scanner + Student Pass/Self Check-in) */}
              <Route
                path="/checkin"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'student']}>
                    <QRCheckInPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin / Organizer Pages */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/workshops"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <WorkshopManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/approvals"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <StudentApprovalPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/live-attendance"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'mentor']}>
                    <LiveAttendancePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'mentor']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />

              {/* Mentor Pages */}
              <Route
                path="/mentor/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['mentor', 'admin']}>
                    <MentorDashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
