import { Link, useLocation } from 'react-router-dom';
import {
  Car,
  Users,
  Calendar,
  LayoutDashboard,
  UserPlus,
  Home,
  LogOut,
  Gauge,
  HelpCircle,
} from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const sidebarItems = [
  { path: '/', label: 'Overview', icon: Home },
  { path: '/enrolment', label: 'Enrolment', icon: UserPlus },
  { path: '/bookings', label: 'Bookings', icon: Calendar },
  { path: '/learners', label: 'Learners', icon: Users },
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

const upcomingItems = [
  { label: 'DriveSense AI', icon: Gauge },
  { label: 'Fleet & Vehicles', icon: Car },
  { label: 'Road Sign Quiz', icon: HelpCircle },
];

export default function Sidebar() {
  const location = useLocation();
  const { addToast } = useToast();

  return (
    <aside className="fixed left-0 top-16 bottom-0 w-64 bg-slate-900 border-r border-slate-800 z-30 hidden lg:flex flex-col">
      <div className="p-4 flex-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Core Modules
        </p>
        <nav className="space-y-1">
          {sidebarItems.map((item) => {
            const active = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  active
                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="px-3 mt-8 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Coming Next
        </p>
        <div className="space-y-1">
          {upcomingItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() =>
                  addToast(`${item.label} will be added in the next milestone.`, 'info')
                }
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-slate-200 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  {item.label}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  Soon
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-800">
        <div className="mb-3 px-3 py-2.5 rounded-xl bg-slate-800/70 border border-slate-700/60">
          <p className="text-xs font-semibold text-white">Pune Branch • Active</p>
          <p className="text-[11px] text-slate-400 mt-0.5">12 cars • 6 scooters • 10 instructors</p>
        </div>
        <button
          type="button"
          onClick={() => addToast('Demo mode — no sign-in required.', 'info')}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
