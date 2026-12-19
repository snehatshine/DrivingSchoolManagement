import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  Calendar,
  LayoutDashboard,
  UserPlus,
  LogOut,
  Briefcase,
  UserCheck,
  GraduationCap,
  Award,
  Zap,
  BookOpen,
  IndianRupee,
  MapPin,
  Users2,
  BarChart3,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';

const roleNav = {
  admin: [
    { path: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { path: '/dashboard', label: 'Analytics Charts', icon: BarChart3 },
    { path: '/office/bookings', label: 'Office View', icon: Briefcase },
    { path: '/instructor/today', label: 'Instructor View', icon: UserCheck },
    { path: '/enrolment', label: 'Enrolment', icon: UserPlus },
    { path: '/bookings', label: 'All Bookings', icon: Calendar },
    { path: '/learners', label: 'Learners', icon: Users },
    { path: '/admin/fines', label: 'Fines', icon: AlertTriangle },
    { path: '/parent/L001', label: 'Parent Preview', icon: Users2 },
  ],
  office: [
    { path: '/office/bookings', label: "Today's Schedule", icon: Briefcase },
    { path: '/bookings', label: 'All Bookings', icon: Calendar },
    { path: '/learners', label: 'Learners', icon: Users },
    { path: '/admin/fines', label: 'Fines', icon: AlertTriangle },
    { path: '/enrolment', label: 'New Enrolment', icon: UserPlus },
  ],
  instructor: [
    { path: '/instructor/today', label: 'My Lessons', icon: UserCheck },
    { path: '/learner/me', label: 'Learner Preview', icon: GraduationCap },
  ],
  learner: [
    { path: '/learner/me', label: 'My Dashboard', icon: LayoutDashboard },
    { path: '/learner/me#drivesense', label: 'DriveSense', icon: Zap },
    { path: '/learner/quiz', label: 'Quiz Practice', icon: BookOpen },
    { path: '/learner/me#licence', label: 'Licence Status', icon: Award },
    { path: '/learner/me#payments', label: 'Payments', icon: IndianRupee },
  ],
  parent: [
    { path: '/parent/L001', label: "Child's Progress", icon: Users2 },
    { path: '/parent/L001#tracking', label: 'Live Tracking', icon: MapPin },
    { path: '/parent/L001#lessons', label: 'Lesson History', icon: Calendar },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const items = user
    ? roleNav[user.role] || []
    : [];

  const handleLogout = () => {
    logout();
    addToast('Signed out', 'info');
    navigate('/login');
  };

  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-slate-900 border-r border-slate-800 z-30 hidden lg:flex flex-col">
      <div className="p-4 flex-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {user ? `${user.role} Workspace` : 'Navigation'}
        </p>
        <nav className="space-y-1">
          {items.map((item) => {
            const basePath = item.path.split('#')[0];
            const hasHash = item.path.includes('#');
            const active = hasHash
              ? location.pathname === basePath && location.hash === `#${item.path.split('#')[1]}`
              : location.pathname === basePath && !location.hash;
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  active
                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800">
        {user ? (
          <>
            <div className="mb-3 px-3 py-2.5 rounded-xl bg-slate-800/70 border border-slate-700/60">
              <p className="text-[11px] text-slate-400">Signed in as</p>
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-primary-300 uppercase tracking-wider mt-0.5">
                {user.role}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </>
        ) : (
          <Link
            to="/login"
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-primary-600 text-white hover:bg-primary-700 transition-colors"
          >
            Sign In
          </Link>
        )}
      </div>
    </aside>
  );
}
