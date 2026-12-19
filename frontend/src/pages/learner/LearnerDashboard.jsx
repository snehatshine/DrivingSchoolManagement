import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Calendar,
  IndianRupee,
  Zap,
  BookOpen,
  Shield,
  MapPin,
  Star,
  AlertTriangle,
} from 'lucide-react';
import { learnerApi, finesApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import { formatDate, formatCurrency, formatTime, getStatusColor } from '../../utils/helpers';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

export default function LearnerDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ['learnerMe'],
    queryFn: learnerApi.getMe,
  });

  const finesQuery = useQuery({
    queryKey: ['learnerFines'],
    queryFn: finesApi.getAll,
  });

  const payFine = useMutation({
    mutationFn: finesApi.pay,
    onSuccess: () => {
      addToast('Fine paid successfully', 'success');
      queryClient.invalidateQueries({ queryKey: ['learnerFines'] });
      queryClient.invalidateQueries({ queryKey: ['fines'] });
    },
    onError: (err) => {
      addToast(err.message || 'Failed to pay fine', 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading your dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 text-center text-danger-600 font-medium">
        Failed to load learner data: {error.message}
      </div>
    );
  }

  const {
    learner,
    nextLesson,
    completedLessons,
    progressPercent,
    course,
    payments,
    progress,
    drivesense,
    quizzes,
  } = data;

  const avgQuiz =
    quizzes.length > 0
      ? Math.round(quizzes.reduce((sum, q) => sum + q.score_percentage, 0) / quizzes.length)
      : 0;
  const quizReady = quizzes.length >= 3 && avgQuiz >= 75;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <Card variant="solid" className="p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{learner.full_name}</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {course?.name || 'Not enrolled'} • {completedLessons} of {course?.lessons || 0}{' '}
              lessons completed
            </p>
          </div>
          <div className="sm:text-right">
            <div className="text-3xl font-bold text-primary-600">{progressPercent}%</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">Course Progress</div>
          </div>
        </div>
        <div className="mt-4 h-3 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-purple-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </Card>

      {/* Next Lesson */}
      {nextLesson && (
        <Card variant="solid" className="p-6 mb-6 border-l-4 border-l-primary-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <Calendar className="w-7 h-7 text-primary-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Next Lesson</h2>
                <p className="text-slate-700 font-medium">
                  {formatDate(nextLesson.scheduled_date)} at{' '}
                  {formatTime(nextLesson.scheduled_start_time)}
                </p>
                <p className="text-sm text-slate-500">
                  {nextLesson.instructor_name} • {nextLesson.vehicle_number} (
                  {nextLesson.vehicle_type})
                </p>
                {nextLesson.home_pickup && nextLesson.pickup_address && (
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5" /> Home pick-up: {nextLesson.pickup_address}
                  </p>
                )}
              </div>
            </div>
            <Badge variant="primary" size="lg">
              Lesson #{nextLesson.lesson_number}
            </Badge>
          </div>
        </Card>
      )}

      {/* DriveSense, Quizzes, Licence */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card id="drivesense" variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-warning-600" /> DriveSense Scores
          </h3>
          {drivesense.length > 0 ? (
            <div className="space-y-3">
              {drivesense.slice(0, 2).map((ds) => (
                <div key={ds.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-baseline mb-3">
                    <span className="text-sm text-slate-600">Overall Score</span>
                    <span className="text-2xl font-bold text-slate-900">
                      {ds.overall_score}/100
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    {[
                      { label: 'Clutch', value: ds.clutch_score },
                      { label: 'Brake', value: ds.braking_score },
                      { label: 'Steer', value: ds.steering_score },
                      { label: 'Speed', value: ds.speed_score },
                    ].map((s) => (
                      <div key={s.label} className="text-center p-2 bg-white rounded-lg border border-slate-100">
                        <div className="font-bold text-slate-900">{s.value}</div>
                        <div className="text-slate-500">{s.label}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">{formatDate(ds.score_date)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              Complete a lesson to see DriveSense scores.
            </p>
          )}
        </Card>

        <Card id="quizzes" variant="solid" className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" /> Quiz Practice
            </h3>
            {quizReady && (
              <Badge variant="success" size="sm">
                Test Ready
              </Badge>
            )}
          </div>
          {quizzes.length > 0 ? (
            <div className="space-y-3">
              {quizzes.slice(0, 4).map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <div>
                    <p className="font-medium text-sm text-slate-900">
                      {q.questions_correct}/{q.total_questions} correct
                    </p>
                    <p className="text-xs text-slate-500">{formatDate(q.quiz_date)}</p>
                  </div>
                  <Badge variant={q.score_percentage >= 75 ? 'success' : 'warning'}>
                    {q.score_percentage}%
                  </Badge>
                </div>
              ))}
              <p className="text-xs text-slate-500 text-center pt-1">
                Average: <span className="font-semibold text-slate-800">{avgQuiz}%</span> (need
                ≥75% across 3 quizzes)
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              Take road sign quizzes to check your test readiness.
            </p>
          )}
          {user?.role === 'learner' && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link to="/learner/quiz">
                <Button variant="outline" size="sm" className="w-full">
                  <BookOpen className="w-4 h-4" /> Take Road Sign Quiz
                </Button>
              </Link>
            </div>
          )}
        </Card>

        <Card id="licence" variant="solid" className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-success-600" /> Licence Status
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Learner&apos;s Licence</span>
              <Badge variant={learner.has_learners_licence ? 'success' : 'warning'}>
                {learner.has_learners_licence
                  ? learner.learners_licence_number || 'Obtained'
                  : 'Pending'}
              </Badge>
            </div>
            {learner.has_learners_licence ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-600">Issued</span>
                  <span className="font-medium text-slate-900">
                    {formatDate(learner.learners_licence_issue_date)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Expires</span>
                  <Badge
                    variant={
                      learner.learners_licence_expiry_date &&
                      new Date(learner.learners_licence_expiry_date) <
                        new Date(Date.now() + 30 * 86400000)
                        ? 'danger'
                        : 'primary'
                    }
                  >
                    {formatDate(learner.learners_licence_expiry_date)}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Eligible for RTO</span>
                  <span className="font-medium text-slate-900">
                    {learner.learners_licence_issue_date
                      ? formatDate(
                          new Date(
                            new Date(learner.learners_licence_issue_date).getTime() + 30 * 86400000
                          )
                        )
                      : '—'}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                Complete road sign quizzes and apply for your Learner&apos;s Licence at Pune RTO.
                Once issued, the mandatory 30-day test wait period starts automatically.
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Instructor Feedback */}
      {progress.length > 0 && (
        <Card variant="solid" className="p-6 mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-warning-500" /> Instructor Notes
          </h3>
          <div className="space-y-3">
            {progress.slice(0, 3).map((pl) => (
              <div key={pl.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-primary-600">
                    Lesson #{pl.lesson_number}
                  </span>
                  <span className="text-xs text-slate-400">{formatDate(pl.log_date || pl.scheduled_date)}</span>
                </div>
                <p className="text-sm text-slate-800">{pl.instructor_notes || 'No notes added.'}</p>
                {pl.skills_practised?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {pl.skills_practised.map((s) => (
                      <Badge key={s} variant="default" size="sm">
                        {s.replace(/_/g, ' ')}
                        {pl.skill_ratings?.[s] ? ` (${pl.skill_ratings[s]}/5)` : ''}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Payments */}
      <Card id="payments" variant="solid" className="p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-primary-600" /> Payments
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Date', 'Course', 'School Fee', 'Govt Fee', 'GST', 'Total', 'Paid', 'Due', 'Status'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-sm whitespace-nowrap">
                    {formatDate(p.payment_date || p.created_at)}
                  </td>
                  <td className="px-4 py-3 text-sm">{course?.name || '—'}</td>
                  <td className="px-4 py-3 text-sm">{formatCurrency(p.amount_school_fee)}</td>
                  <td className="px-4 py-3 text-sm">{formatCurrency(p.amount_govt_fee || 0)}</td>
                  <td className="px-4 py-3 text-sm">{formatCurrency(p.gst_amount)}</td>
                  <td className="px-4 py-3 text-sm font-semibold">{formatCurrency(p.total_amount)}</td>
                  <td className="px-4 py-3 text-sm text-success-600">{formatCurrency(p.amount_paid)}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-danger-600">
                    {formatCurrency(p.amount_due)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={getStatusColor(p.status, 'payment')}>{p.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Traffic Fines */}
      <Card id="fines" variant="solid" className="p-6 mt-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warning-500" /> Traffic Fines
        </h3>
        {finesQuery.data?.length ? (
          <div className="space-y-3">
            {finesQuery.data.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="font-semibold text-sm text-slate-900">{f.fine_reason}</p>
                  <p className="text-xs text-slate-500">{formatDate(f.fine_date)} at {formatTime(f.fine_time)} • {f.vehicle_number}</p>
                </div>
                <div className="text-right flex flex-col items-end gap-1.5">
                  <span className="font-bold text-warning-600">{formatCurrency(f.fine_amount)}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={f.status === 'paid' ? 'success' : 'warning'} size="sm">{f.status}</Badge>
                    {f.status === 'pending' && user?.role === 'learner' && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={payFine.isPending && payFine.variables === f.id}
                        onClick={() => payFine.mutate(f.id)}
                      >
                        Pay
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4">No traffic fines recorded.</p>
        )}
      </Card>
    </div>
  );
}
