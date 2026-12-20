import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Car,
  Eye,
  EyeOff,
  CheckCircle2,
  Crown,
  Briefcase,
  UserCheck,
  GraduationCap,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { getDashboardRoute } from '../utils/auth';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';

const DEMO_ROLES = [
  { role: 'admin', label: 'Admin / Owner', email: 'owner@firstgear.com', icon: Crown },
  { role: 'office', label: 'Office Staff', email: 'office@firstgear.com', icon: Briefcase },
  { role: 'instructor', label: 'Instructor', email: 'rajesh@firstgear.com', icon: UserCheck },
  { role: 'learner', label: 'Learner', email: 'aarav@example.com', icon: GraduationCap },
  { role: 'parent', label: 'Parent', email: 'parent@example.com', icon: Users },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [loadingRole, setLoadingRole] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { login, demoLogin } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrom = location.state?.from?.pathname;

  const resolveDestination = (user) => {
    if (requestedFrom && requestedFrom !== '/' && requestedFrom !== '/login') {
      return requestedFrom;
    }
    return getDashboardRoute(user.role, user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      addToast(`Welcome back, ${user.name}!`, 'success');
      navigate(resolveDestination(user), { replace: true });
    } catch (err) {
      addToast(err.message || 'Login failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role, roleEmail) => {
    setEmail(roleEmail);
    setLoadingRole(role);
    try {
      const user = await demoLogin(role);
      addToast(`Logged in as ${user.name} (${role})`, 'success');
      navigate(getDashboardRoute(user.role, user), { replace: true });
    } catch (err) {
      addToast(err.message || 'Demo login failed', 'error');
    } finally {
      setLoadingRole(null);
    }
  };

  const busy = submitting || loadingRole !== null;

  return (
    <div className="min-h-screen animated-gradient-bg flex items-center justify-center px-4 pt-24 pb-12 relative">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-primary-500/20 blur-3xl animate-pulse" />
        <div
          className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-purple-500/20 blur-3xl animate-pulse"
          style={{ animationDelay: '2s' }}
        />
      </div>

      <Card variant="glass-light" className="w-full max-w-md p-8 relative z-10 animate-fade-in">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <Car className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">FirstGear Drive</h1>
          <p className="text-slate-600 mt-1 text-sm">Sign in to your role-based dashboard</p>
        </div>

        {/* One-Click Demo Mode Buttons */}
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 text-center mb-3">
            Quick Demo Mode (No typing needed)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ROLES.map(({ role, label, email: roleEmail, icon: Icon }, idx) => (
              <Button
                key={role}
                variant="outline"
                size="sm"
                className={`h-10 text-xs justify-start ${idx === DEMO_ROLES.length - 1 ? 'col-span-2 justify-center' : ''}`}
                loading={loadingRole === role}
                disabled={busy}
                onClick={() => handleDemoLogin(role, roleEmail)}
              >
                <Icon className="w-4 h-4 text-primary-600 flex-shrink-0" />
                {label}
              </Button>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-xs text-slate-500 whitespace-nowrap">Or sign in manually</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        {/* Manual Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@firstgear.com"
            required
          />
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="demo123"
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <Button type="submit" className="w-full" size="lg" loading={submitting} disabled={busy}>
            <CheckCircle2 className="w-5 h-5" /> Sign In
          </Button>
        </form>

        <p className="text-xs text-center text-slate-500 mt-5">
          All demo accounts use password:{' '}
          <code className="bg-slate-200/80 px-1.5 py-0.5 rounded text-slate-700 font-semibold">
            demo123
          </code>
        </p>
      </Card>
    </div>
  );
}
