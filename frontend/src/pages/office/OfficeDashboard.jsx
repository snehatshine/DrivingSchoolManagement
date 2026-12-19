import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle, Calendar, UserPlus } from 'lucide-react';
import { officeApi, bookingApi } from '../../services/api';
import { formatTime, getStatusColor } from '../../utils/helpers';
import { useToast } from '../../hooks/useToast';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loader from '../../components/ui/Loader';

export default function OfficeDashboard() {
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['officeToday'],
    queryFn: officeApi.getToday,
  });

  const completeBooking = useMutation({
    mutationFn: (id) => bookingApi.update(id, { status: 'completed' }),
    onSuccess: () => {
      addToast('Lesson marked as completed', 'success');
      queryClient.invalidateQueries({ queryKey: ['officeToday'] });
      queryClient.invalidateQueries({ queryKey: ['instructorToday'] });
      queryClient.invalidateQueries({ queryKey: ['adminDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['learnerMe'] });
      queryClient.invalidateQueries({ queryKey: ['parentChild'] });
    },
    onError: (err) => {
      addToast(err.message || 'Failed to update booking', 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading today&apos;s schedule...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-center text-danger-600 font-medium">
        Failed to load schedule: {error.message}
      </div>
    );
  }

  const { stats, bookings } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Today&apos;s Schedule</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            Coordinate instructors, vehicles, and daily lessons
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/bookings">
            <Button variant="outline" size="sm">
              <Calendar className="w-4 h-4" /> Full Calendar
            </Button>
          </Link>
          <Link to="/enrolment">
            <Button size="sm">
              <UserPlus className="w-4 h-4" /> New Enrolment
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card variant="solid" className="p-5 text-center">
          <p className="text-3xl font-bold text-slate-900">{stats.total_today}</p>
          <p className="text-slate-500 text-sm mt-1">Total Lessons</p>
        </Card>
        <Card variant="solid" className="p-5 text-center">
          <p className="text-3xl font-bold text-success-600">{stats.completed}</p>
          <p className="text-slate-500 text-sm mt-1">Completed</p>
        </Card>
        <Card variant="solid" className="p-5 text-center">
          <p className="text-3xl font-bold text-primary-600">{stats.pending}</p>
          <p className="text-slate-500 text-sm mt-1">Scheduled</p>
        </Card>
        <Card variant="solid" className="p-5 text-center">
          <p className="text-3xl font-bold text-purple-600">{stats.instructors_on_duty}</p>
          <p className="text-slate-500 text-sm mt-1">Instructors On Duty</p>
        </Card>
      </div>

      {/* Bookings Table */}
      <Card variant="solid" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Time', 'Learner', 'Course', 'Instructor', 'Vehicle', 'Status', 'Actions'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    No lessons scheduled for today.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4 text-sm font-medium whitespace-nowrap text-slate-900">
                      {formatTime(b.scheduled_start_time)} – {formatTime(b.scheduled_end_time)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{b.learner_name}</div>
                      <div className="text-xs text-slate-500">{b.learner_phone}</div>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant="primary">{b.course_name}</Badge>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-700">{b.instructor_name}</td>
                    <td className="px-5 py-4">
                      <Badge variant="default">
                        {b.vehicle_number} ({b.vehicle_type})
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge className={getStatusColor(b.status, 'booking')}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {b.status === 'scheduled' && (
                          <Button
                            size="sm"
                            variant="success"
                            loading={completeBooking.isPending && completeBooking.variables === b.id}
                            onClick={() => completeBooking.mutate(b.id)}
                          >
                            <CheckCircle className="w-4 h-4" /> Complete
                          </Button>
                        )}
                        <Link to="/bookings">
                          <Button size="sm" variant="ghost">
                            Manage
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
