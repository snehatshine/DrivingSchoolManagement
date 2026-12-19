import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  IndianRupee,
  Car,
  Award,
  Target,
  UserPlus,
  Calendar,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { dashboardApi, paymentApi } from '../services/api';
import { formatCurrency, getStatusColor } from '../utils/helpers';
import StatCard from '../components/common/StatCard';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Loader from '../components/ui/Loader';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [income, setIncome] = useState([]);
  const [vehicleCosts, setVehicleCosts] = useState([]);
  const [dues, setDues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [s, i, v, d] = await Promise.all([
          dashboardApi.getSummary(),
          dashboardApi.getIncome(),
          dashboardApi.getVehicleCosts(),
          paymentApi.getDues(),
        ]);
        setStats(s);
        setIncome(i);
        setVehicleCosts(v);
        setDues(d);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader size="lg" />
        <span className="ml-3 text-slate-600 font-medium">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Owner Dashboard</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            Real-time business intelligence for FirstGear Drive
          </p>
        </div>
        <Badge variant="warning" dot>
          Pending Dues: {formatCurrency(stats?.pending_dues || 0)}
        </Badge>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard
          title="Enrolled Learners"
          value={stats?.total_learners || 0}
          icon={Users}
          iconBg="bg-primary-100 text-primary-600"
          change={12}
          trend="up"
        />
        <StatCard
          title="Total Revenue"
          value={stats?.total_revenue || 0}
          format="currency"
          icon={IndianRupee}
          iconBg="bg-success-100 text-success-600"
          change={8}
          trend="up"
        />
        <StatCard
          title="Pass Rate"
          value={stats?.pass_rate || 0}
          format="percent"
          icon={Award}
          iconBg="bg-purple-100 text-purple-600"
          change={3}
          trend="up"
        />
        <StatCard
          title="Conversion Rate"
          value={stats?.conversion_rate || 0}
          format="percent"
          icon={Target}
          iconBg="bg-warning-100 text-warning-600"
          change={-2}
          trend="down"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Income by Course (Recharts BarChart) */}
        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-5">Income by Course</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={income} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="course_name"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px rgba(15,23,42,0.08)',
                  }}
                />
                <Bar dataKey="revenue" fill="#2563eb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
            {income.map((item) => (
              <div key={item.course_name} className="flex items-center justify-between text-xs">
                <span className="text-slate-600">{item.course_name}</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(item.revenue)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Vehicle Running Costs */}
        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-5">Vehicle Running Costs</h3>
          <div className="space-y-3.5">
            {vehicleCosts.map((v) => (
              <div
                key={v.vehicle_number}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning-100 flex items-center justify-center">
                    <Car className="w-5 h-5 text-warning-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {v.vehicle_number}
                    </p>
                    <p className="text-xs text-slate-500">
                      Service: {formatCurrency(v.service_cost)} • Fuel:{' '}
                      {formatCurrency(v.fuel_cost)}
                    </p>
                  </div>
                </div>
                <p className="text-base font-bold text-slate-900">
                  {formatCurrency(v.total_cost)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick Actions & Pending Dues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h3>
          <div className="space-y-2.5">
            {[
              { to: '/enrolment', label: 'New Enrolment', icon: UserPlus, color: 'text-primary-600 bg-primary-50' },
              { to: '/bookings', label: 'Book Lesson', icon: Calendar, color: 'text-success-600 bg-success-50' },
              { to: '/learners', label: 'View Learners', icon: Users, color: 'text-purple-600 bg-purple-50' },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors group"
                >
                  <span className="flex items-center gap-3">
                    <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${action.color}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-800">{action.label}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
                </Link>
              );
            })}
          </div>
        </Card>

        <Card variant="solid" className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-warning-600" /> Pending Dues
            </h3>
            <span className="text-xs font-medium text-slate-500">
              {dues.length} partial / pending
            </span>
          </div>
          {dues.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">All payments settled!</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {dues.map((p) => (
                <div
                  key={p.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {p.learner?.full_name || 'Learner'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.course?.name || 'Course'} • Paid {formatCurrency(p.amount_paid)} of{' '}
                      {formatCurrency(p.total_amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={getStatusColor(p.status, 'payment')}>
                      {p.status}
                    </Badge>
                    <span className="text-sm font-bold text-danger-600">
                      {formatCurrency(p.amount_due)} due
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
