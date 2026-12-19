import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import { ToastContainer } from './components/ui/Toast';
import { ToastProvider } from './hooks/useToast';
import { AppProvider } from './context/AppContext';

export default function Layout() {
  const location = useLocation();
  const isFullScreen = location.pathname === '/' || location.pathname === '/login';

  // Smoothly scroll to hash anchors (e.g. /learner/me#drivesense)
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
    return () => clearTimeout(timer);
  }, [location.pathname, location.hash]);

  return (
    <AppProvider>
      <ToastProvider>
        <Navbar />
        {isFullScreen ? (
          <main className="min-h-screen">
            <Outlet />
          </main>
        ) : (
          <div className="min-h-screen bg-slate-50 pt-16 lg:pl-64">
            <Sidebar />
            <main className="min-h-[calc(100vh-4rem)]">
              <Outlet />
            </main>
          </div>
        )}
        <ToastContainer />
      </ToastProvider>
    </AppProvider>
  );
}
