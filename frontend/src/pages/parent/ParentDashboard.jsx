import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Zap,
  Star,
  Shield,
  Navigation,
  BookOpen,
  Award,
} from 'lucide-react';
import { parentApi, quizApi } from '../../services/api';
import { formatDate, formatTime, getStatusColor } from '../../utils/helpers';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';

export default function ParentDashboard() {
  const { learnerId = 'L001' } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: ['parentChild', learnerId],
    queryFn: () => parentApi.getChild(learnerId),
  });

  const quizHistory = useQuery({
    queryKey: ['quizHistory', learnerId],
    queryFn: () => quizApi.getHistory(learnerId),
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading learner progress...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center text-danger-600 font-medium">
        Failed to load learner progress: {error.message}
      </div>
    );
  }

  const {
    learner,
    course,
    completedLessons,
    progressPercent,
    latestLesson,
    nextLesson,
    bookings,
    drivesense,
    progress,
    quizzes = [],
  } = data;

  const latestProgress = progress?.[0] || null;
  const latestScore = drivesense?.[0] || null;
  const quizRecords = quizHistory.data || quizzes;
  const avgQuiz =
    quizRecords.length > 0
      ? Math.round(
          quizRecords.reduce((sum, q) => sum + q.score_percentage, 0) / quizRecords.length
        )
      : 0;
  const quizReady = quizRecords.length >= 3 && avgQuiz >= 75;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
            Parent View (Read-Only)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {learner.full_name}&apos;s Progress
          </h1>
        </div>
        <Badge variant="primary" dot>
          {course?.name || 'Enrolled'}
        </Badge>
      </div>

      {/* Progress Summary */}
      <Card variant="solid" className="p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Course Completion</p>
            <p className="text-lg font-bold text-slate-900">
              {completedLessons} of {course?.lessons || 0} lessons completed
            </p>
          </div>
          <span className="text-3xl font-bold text-primary-600">{progressPercent}%</span>
        </div>
        <div className="mt-3 h-3 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-success-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </Card>

      {/* Live Tracking Mock + Latest Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card id="tracking" variant="solid" className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary-600" /> Live Lesson Tracking
            </h2>
            <Badge variant={nextLesson ? 'success' : 'default'} dot>
              {nextLesson ? 'Ready' : 'Demo Preview'}
            </Badge>
          </div>
          <div className="relative h-48 rounded-xl bg-gradient-to-br from-blue-50 via-slate-100 to-indigo-100 border border-slate-200 overflow-hidden flex items-center justify-center">
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:18px_18px]" />
            <div className="relative z-10 text-center px-4">
              <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-lg shadow-primary-600/30">
                <Navigation className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {nextLesson?.vehicle_number || latestLesson?.vehicle_number || 'MH-12-GH-3456'}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                FC Road, Shivajinagar, Pune (simulated GPS)
              </p>
            </div>
          </div>
        </Card>

        <Card variant="solid" className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-warning-500" /> Latest Lesson Summary
          </h2>
          {latestLesson ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-sm font-semibold text-slate-900">
                  Lesson #{latestLesson.lesson_number} • {formatDate(latestLesson.scheduled_date)}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Instructor: {latestLesson.instructor_name} • {latestLesson.vehicle_number}
                </p>
              </div>
              {latestProgress ? (
                <div className="p-3.5 rounded-xl bg-primary-50/60 border border-primary-100">
                  <p className="text-xs font-semibold text-primary-700 mb-1">Instructor Note</p>
                  <p className="text-sm text-slate-800">{latestProgress.instructor_notes}</p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Instructor notes not posted yet.</p>
              )}
              {latestScore && (
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-success-50/70 border border-success-100">
                  <span className="text-sm font-medium text-success-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-success-600" /> DriveSense Score
                  </span>
                  <span className="text-xl font-bold text-success-700">
                    {latestScore.overall_score}/100
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">
              No completed lessons yet.
            </p>
          )}
        </Card>
      </div>

      {/* DriveSense Evaluations */}
      <Card id="drivesense" variant="solid" className="p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-warning-500" /> DriveSense Driving Scores
        </h2>
        {drivesense?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {drivesense.slice(0, 3).map((ds) => (
              <div
                key={ds.id}
                className="p-4 bg-slate-50 rounded-xl border border-slate-100"
              >
                <div className="flex justify-between items-baseline mb-3">
                  <span className="text-xs font-medium text-slate-500">
                    {formatDate(ds.score_date)}
                  </span>
                  <Badge
                    variant={
                      ds.overall_score >= 75
                        ? 'success'
                        : ds.overall_score >= 50
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {ds.overall_score}/100
                  </Badge>
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  {[
                    { label: 'Clutch', value: ds.clutch_score },
                    { label: 'Brake', value: ds.braking_score },
                    { label: 'Steer', value: ds.steering_score },
                    { label: 'Speed', value: ds.speed_score },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="text-center p-2 bg-white rounded-lg border border-slate-100"
                    >
                      <div className="font-bold text-slate-900">{s.value}</div>
                      <div className="text-slate-500">{s.label}</div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-2.5">
                  Harsh brakes: {ds.harsh_braking_count ?? 0} • Sharp turns:{' '}
                  {ds.sharp_turn_count ?? 0} • Speeding: {ds.speeding_incidents ?? 0}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-6">
            No DriveSense scores recorded yet for {learner.full_name}.
          </p>
        )}
      </Card>

      {/* Lessons History, Licence & Quiz History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card id="lessons" variant="solid" className="p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-600" /> Lesson Schedule & History
          </h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No lessons recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Lesson #{b.lesson_number} • {formatDate(b.scheduled_date)} at{' '}
                      {formatTime(b.scheduled_start_time)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.instructor_name} • {b.vehicle_number}
                    </p>
                  </div>
                  <Badge className={getStatusColor(b.status, 'booking')}>{b.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card variant="solid" className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-success-600" /> Licence Info
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Status</span>
                <Badge variant={learner.has_learners_licence ? 'success' : 'warning'}>
                  {learner.has_learners_licence ? 'LL Issued' : 'Pending'}
                </Badge>
              </div>
              {learner.learners_licence_number && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Number</span>
                  <span className="font-medium text-slate-900">
                    {learner.learners_licence_number}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Expiry</span>
                <span className="font-medium text-slate-900">
                  {formatDate(learner.learners_licence_expiry_date)}
                </span>
              </div>
            </div>
          </Card>

          <Card variant="solid" className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary-600" /> Quiz History
              </h2>
              {quizReady && (
                <Badge variant="success" size="sm">
                  <Award className="w-3 h-3" /> Ready
                </Badge>
              )}
            </div>
            {quizRecords.length > 0 ? (
              <div className="space-y-2.5">
                {quizRecords.slice(0, 5).map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between text-sm p-2.5 rounded-lg bg-slate-50 border border-slate-100"
                  >
                    <div>
                      <span className="text-slate-700 font-medium">{formatDate(q.quiz_date)}</span>
                      <p className="text-[11px] text-slate-500">
                        {q.questions_correct}/{q.total_questions} correct
                      </p>
                    </div>
                    <Badge variant={q.score_percentage >= 75 ? 'success' : 'warning'}>
                      {q.score_percentage}%
                    </Badge>
                  </div>
                ))}
                <p className="text-xs text-slate-500 text-center pt-1">
                  Average: <span className="font-semibold text-slate-800">{avgQuiz}%</span>
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">No quizzes taken yet.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
