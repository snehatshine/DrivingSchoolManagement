import { createBrowserRouter } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import Layout from './Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Enrolment from './pages/Enrolment';
import Bookings from './pages/Bookings';
import Learners from './pages/Learners';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import FinesPage from './pages/admin/FinesPage';
import OfficeDashboard from './pages/office/OfficeDashboard';
import InstructorDashboard from './pages/instructor/InstructorDashboard';
import DriveSensePage from './pages/instructor/DriveSensePage';
import LearnerDashboard from './pages/learner/LearnerDashboard';
import QuizPage from './pages/learner/QuizPage';
import ParentDashboard from './pages/parent/ParentDashboard';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      // Core operational pages (protected)
      {
        path: 'enrolment',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'office']}>
            <Enrolment />
          </ProtectedRoute>
        ),
      },
      {
        path: 'bookings',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'office']}>
            <Bookings />
          </ProtectedRoute>
        ),
      },
      {
        path: 'learners',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'office']}>
            <Learners />
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            <Dashboard />
          </ProtectedRoute>
        ),
      },
      // Role-specific dashboards
      {
        path: 'admin/dashboard',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/fines',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'office']}>
            <FinesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'office/bookings',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'office']}>
            <OfficeDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'instructor/today',
        element: (
          <ProtectedRoute allowedRoles={['instructor', 'admin']}>
            <InstructorDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'instructor/drivesense/:bookingId',
        element: (
          <ProtectedRoute allowedRoles={['instructor', 'admin']}>
            <DriveSensePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'learner/me',
        element: (
          <ProtectedRoute allowedRoles={['learner', 'instructor', 'admin']}>
            <LearnerDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'learner/quiz',
        element: (
          <ProtectedRoute allowedRoles={['learner']}>
            <QuizPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'parent/:learnerId',
        element: (
          <ProtectedRoute allowedRoles={['parent', 'admin']}>
            <ParentDashboard />
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
