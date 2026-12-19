import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  IndianRupee,
  Award,
  Target,
  AlertCircle,
  Calendar,
  Truck,
  ShieldAlert,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { adminApi, finesApi } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/helpers';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

export default function AdminDashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: adminApi.getDashboard,
  });

  const { data: fines = [] } = useQuery({
    queryKey: ['fines'],
    queryFn: finesApi.getAll,
  });
  const pendingFines = fines.filter((f) => f.status === 'pending');

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading admin dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-center">
        <p className="text-danger-600 font-medium">
          Failed to load dashboard: {error.message}
        </p>
      </div>
    );
  }

  const {
    summary,
    income,
    vehicleCosts,
    dues,
    upcomingTests,
    expiringLicences,
    vehicleAlerts,
  } = data;

  const soonCutoff = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            Business intelligence, dues, licence alerts, and fleet status
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning" dot>
            Pending Dues: {formatCurrency(summary.pending_dues)}
          </Badge>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
          >
            Full Charts <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard
          title="Active Learners"
          value={summary.total_learners}
          icon={Users}
          iconBg="bg-primary-100 text-primary-600"
          change={12}
          trend="up"
        />
        <StatCard
          title="Total Revenue"
          value={summary.total_revenue}
          format="currency"
          icon={IndianRupee}
          iconBg="bg-success-100 text-success-600"
          change={8}
          trend="up"
        />
        <StatCard
          title="Pass Rate"
          value={summary.pass_rate}
          format="percent"
          icon={Award}
          iconBg="bg-purple-100 text-purple-600"
          change={3}
          trend="up"
        />
        <StatCard
          title="Conversion Rate"
          value={summary.conversion_rate}
          format="percent"
          icon={Target}
          iconBg="bg-warning-100 text-warning-600"
          change={-2}
          trend="down"
        />
      </div>

      {/* Revenue & Fleet Costs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-primary-600" /> Income by Course
          </h3>
          <div className="space-y-3">
            {income.map((item) => (
              <div
                key={item.course_name}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div>
                  <p className="font-medium text-slate-900 text-sm">{item.course_name}</p>
                  <p className="text-xs text-slate-500">
                    {item.lesson_count} completed {item.lesson_count === 1 ? 'lesson' : 'lessons'}
                  </p>
                </div>
                <span className="font-bold text-slate-900">{formatCurrency(item.revenue)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Truck className="w-5 h-5 text-warning-600" /> Vehicle Running Costs
          </h3>
          <div className="space-y-3">
            {vehicleCosts.map((v) => (
              <div
                key={v.vehicle_number}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{v.vehicle_number}</p>
                  <p className="text-xs text-slate-500 capitalize">
                    {v.vehicle_type} • Service {formatCurrency(v.service_cost)} • Fuel{' '}
                    {formatCurrency(v.fuel_cost)}
                  </p>
                </div>
                <span className="font-bold text-slate-900">{formatCurrency(v.total_cost)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Operational Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-danger-600" /> Pending Dues
          </h3>
          {dues.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No pending dues</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {dues.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between text-sm p-3 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <div>
                    <p className="font-medium text-slate-900">{d.full_name}</p>
                    <p className="text-xs text-slate-500">{d.course_name}</p>
                  </div>
                  <span className="font-bold text-danger-600">
                    {formatCurrency(d.amount_due)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-600" /> Upcoming RTO Tests (7d)
          </h3>
          {upcomingTests.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No RTO tests this week</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {upcomingTests.map((t) => (
                <div
                  key={`${t.id}-${t.event_date}`}
                  className="flex items-center justify-between text-sm p-3 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <div>
                    <p className="font-medium text-slate-900">{t.full_name}</p>
                    <p className="text-xs text-slate-500">{t.notes || t.phone}</p>
                  </div>
                  <Badge variant="primary" size="sm">
                    {formatDate(t.event_date, { year: undefined })}
                  </Badge>
                </div>
              ))}
            </div>
          )}
          {expiringLicences.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-danger-600 flex items-center gap-1 mb-2">
                <ShieldAlert className="w-3.5 h-3.5" /> Licences Expiring Soon (30d)
              </p>
              {expiringLicences.map((l) => (
                <div key={l.id} className="flex justify-between text-xs text-slate-700 py-1">
                  <span>{l.full_name}</span>
                  <span className="font-semibold text-danger-600">
                    {formatDate(l.learners_licence_expiry_date, { year: undefined })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Truck className="w-5 h-5 text-warning-600" /> Vehicle Alerts
          </h3>
          {vehicleAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">All vehicles healthy</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {vehicleAlerts.map((v) => {
                const isInsurance = v.insurance_expiry_date && v.insurance_expiry_date <= soonCutoff;
                const badgeText =
                  v.status === 'broken_down'
                    ? 'Broken down'
                    : v.status === 'maintenance'
                    ? 'Maintenance'
                    : isInsurance
                    ? 'Insurance'
                    : 'Service due';
                const badgeVariant = v.status === 'broken_down' ? 'danger' : 'warning';
                return (
                  <div
                    key={v.id}
                    className="flex items-center justify-between text-sm p-3 bg-slate-50 rounded-xl border border-slate-100"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{v.vehicle_number}</p>
                      <p className="text-xs text-slate-500 capitalize">{v.vehicle_type}</p>
                    </div>
                    <Badge variant={badgeVariant} size="sm">
                      {badgeText}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Traffic Fines Alert Card */}
      <Card variant="solid" className="p-6 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning-600" /> Traffic Fine Alerts
          </h3>
          <Link
            to="/admin/fines"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
          >
            Manage Fines <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {pendingFines.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No pending traffic fines</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingFines.slice(0, 6).map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between p-3 bg-warning-50/70 rounded-xl border border-warning-200 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{f.vehicle_number}</p>
                  <p className="text-xs text-slate-600">
                    {f.learner_name || 'Unattributed'} • {f.fine_reason}
                  </p>
                </div>
                <span className="font-bold text-danger-600">{formatCurrency(f.fine_amount)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
