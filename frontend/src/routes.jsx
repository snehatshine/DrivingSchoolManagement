import { createBrowserRouter } from 'react-router-dom';
import Layout from './Layout';
import Home from './pages/Home';
import Enrolment from './pages/Enrolment';
import Bookings from './pages/Bookings';
import Learners from './pages/Learners';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'enrolment', element: <Enrolment /> },
      { path: 'bookings', element: <Bookings /> },
      { path: 'learners', element: <Learners /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
