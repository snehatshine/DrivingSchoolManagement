import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Car,
  Users,
  Calendar,
  LayoutDashboard,
  UserPlus,
  Home,
  LogIn,
  LogOut,
  Briefcase,
  UserCheck,
  GraduationCap,
  Users2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDashboardRoute } from '../../utils/auth';
import { useToast } from '../../hooks/useToast';

function getNavItems(user) {
  if (!user) {
    return [{ path: '/', label: 'Overview', icon: Home }];
  }
  switch (user.role) {
    case 'admin':
      return [
        { path: '/admin/dashboard', label: 'Admin', icon: LayoutDashboard },
        { path: '/enrolment', label: 'Enrolment', icon: UserPlus },
        { path: '/bookings', label: 'Bookings', icon: Calendar },
        { path: '/learners', label: 'Learners', icon: Users },
      ];
    case 'office':
      return [
        { path: '/office/bookings', label: 'Today', icon: Briefcase },
        { path: '/enrolment', label: 'Enrolment', icon: UserPlus },
        { path: '/bookings', label: 'Bookings', icon: Calendar },
        { path: '/learners', label: 'Learners', icon: Users },
      ];
    case 'instructor':
      return [
        { path: '/instructor/today', label: 'My Lessons', icon: UserCheck },
        { path: '/learner/me', label: 'Learner Preview', icon: GraduationCap },
      ];
    case 'learner':
      return [{ path: '/learner/me', label: 'My Dashboard', icon: GraduationCap }];
    case 'parent':
      return [
        {
          path: getDashboardRoute('parent'),
          label: "Child's Progress",
          icon: Users2,
        },
      ];
    default:
      return [{ path: '/', label: 'Overview', icon: Home }];
  }
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { addToast } = useToast();

  const isTransparent = location.pathname === '/' || location.pathname === '/login';
  const navItems = getNavItems(user);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    addToast('Signed out', 'info');
    navigate('/login');
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-40 border-b transition-colors duration-200 ${
        isTransparent
          ? 'bg-slate-950/30 backdrop-blur-xl border-white/15'
          : 'bg-slate-900/95 backdrop-blur-xl border-slate-800'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link
            to={user ? getDashboardRoute(user.role) : '/'}
            className="flex items-center gap-2.5 text-white group"
            aria-label="FirstGear Drive Home"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:scale-105 transition-transform">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-bold tracking-tight">FirstGear</span>
              <span className="text-lg font-semibold text-primary-300"> Drive</span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-white/20 text-white shadow-sm'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}

            {user ? (
              <div className="flex items-center gap-2 ml-3 pl-3 border-l border-white/15">
                <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-primary-500/25 text-primary-200 border border-primary-400/30">
                  {user.role}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-2 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-primary-600 text-white hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </Link>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-xl text-white/80 hover:bg-white/10 hover:text-white transition-colors"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden py-3 border-t border-white/10 animate-slide-up">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                );
              })}

              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors text-left"
                >
                  <LogOut className="w-5 h-5" />
                  Sign Out ({user.role})
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold bg-primary-600 text-white hover:bg-primary-700 transition-colors mt-1"
                >
                  <LogIn className="w-5 h-5" />
                  Sign In / Demo Mode
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
