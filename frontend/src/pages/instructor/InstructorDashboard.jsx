import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Star, Zap, CheckCircle2, BookOpen, Award, AlertTriangle } from 'lucide-react';
import {
  instructorApi,
  progressApi,
  drivesenseApi,
  bookingApi,
  quizApi,
  finesApi,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import { formatDate, formatTime, formatCurrency, getStatusColor } from '../../utils/helpers';
import { SKILLS_LIST } from '../../utils/constants';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Loader from '../../components/ui/Loader';
import DriveSenseModal from './DriveSenseModal';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin';

  const [progressModal, setProgressModal] = useState(null);
  const [driveSenseBooking, setDriveSenseBooking] = useState(null);
  const [selectedInstructorId, setSelectedInstructorId] = useState(user?.instructorId || 'I001');
  const [selectedLearnerId, setSelectedLearnerId] = useState('');
  const [formData, setFormData] = useState({
    skills_practised: [],
    skill_ratings: {},
    instructor_notes: '',
  });
  const [driveSenseResult, setDriveSenseResult] = useState(null);

  const { data: allInstructors = [] } = useQuery({
    queryKey: ['instructors'],
    queryFn: instructorApi.getAll,
    enabled: isAdmin,
  });

  const activeInstructorId = isAdmin ? selectedInstructorId : undefined;

  const { data, isLoading, error } = useQuery({
    queryKey: ['instructorToday', activeInstructorId || 'me'],
    queryFn: () => instructorApi.getToday(activeInstructorId),
  });

  const { data: instructorFines = [] } = useQuery({
    queryKey: ['instructorFines'],
    queryFn: finesApi.getAll,
  });

  const learnerOptions = useMemo(() => {
    const bookings = data?.bookings || [];
    const seen = new Set();
    return bookings
      .filter((b) => {
        if (seen.has(b.learner_id)) return false;
        seen.add(b.learner_id);
        return true;
      })
      .map((b) => ({ value: b.learner_id, label: b.learner_name }));
  }, [data]);

  const activeLearnerId = selectedLearnerId || learnerOptions[0]?.value || '';

  const quizHistory = useQuery({
    queryKey: ['quizHistory', activeLearnerId],
    queryFn: () => quizApi.getHistory(activeLearnerId),
    enabled: !!activeLearnerId,
  });

  const createProgress = useMutation({
    mutationFn: progressApi.create,
    onSuccess: () => {
      addToast('Progress log saved!', 'success');
      queryClient.invalidateQueries({ queryKey: ['instructorToday'] });
      setProgressModal(null);
    },
    onError: (err) => {
      addToast(err.message || 'Failed to save progress', 'error');
    },
  });

  const runDriveSense = useMutation({
    mutationFn: (booking) =>
      drivesenseApi.submitScore({
        booking_id: booking.id,
        learner_id: booking.learner_id,
        events: [
          { accel_y: -6.1, gyro_gamma: 60, speed: 32 },
          { accel_y: 4.5, gyro_gamma: 165, speed: 36 },
          { accel_y: -2.0, gyro_gamma: 40, speed: 28 },
          { accel_y: -5.4, gyro_gamma: 30, speed: 34 },
        ],
      }),
    onSuccess: (score) => {
      setDriveSenseResult(score);
      addToast(`DriveSense score recorded: ${score.overall_score}/100`, 'success');
    },
    onError: (err) => {
      addToast(err.message || 'Failed to record DriveSense score', 'error');
    },
  });

  const markComplete = useMutation({
    mutationFn: (id) => bookingApi.update(id, { status: 'completed' }),
    onSuccess: () => {
      addToast('Lesson marked complete', 'success');
      queryClient.invalidateQueries({ queryKey: ['instructorToday'] });
      queryClient.invalidateQueries({ queryKey: ['officeToday'] });
      queryClient.invalidateQueries({ queryKey: ['adminDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['learnerMe'] });
      queryClient.invalidateQueries({ queryKey: ['parentChild'] });
    },
    onError: (err) => addToast(err.message || 'Failed to complete lesson', 'error'),
  });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3">
        <Loader size="lg" />
        <span className="text-slate-600 font-medium">Loading your lessons...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-danger-600 font-medium">
        Failed to load lessons: {error.message}
      </div>
    );
  }

  const { instructor, stats, bookings, upcomingBookings = [], drivesenseScores = [] } = data;
  const quizRecords = quizHistory.data || [];
  const avgQuiz =
    quizRecords.length > 0
      ? Math.round(
          quizRecords.reduce((sum, q) => sum + q.score_percentage, 0) / quizRecords.length
        )
      : 0;
  const quizReady = quizRecords.length >= 3 && avgQuiz >= 75;

  const openProgressModal = (booking) => {
    setProgressModal(booking);
    setDriveSenseResult(null);
    setFormData({ skills_practised: [], skill_ratings: {}, instructor_notes: '' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">My Lessons Today</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            {instructor?.full_name || user?.name} • Log skill progress and DriveSense scores
          </p>
        </div>
        {isAdmin && allInstructors.length > 0 && (
          <div className="w-full sm:w-64">
            <Select
              label="Viewing Instructor"
              placeholder={null}
              options={allInstructors.map((ins) => ({
                value: ins.id,
                label: `${ins.full_name} (${ins.shift})`,
              }))}
              value={selectedInstructorId}
              onChange={(e) => {
                setSelectedInstructorId(e.target.value);
                setSelectedLearnerId('');
              }}
            />
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card variant="solid" className="p-5">
          <p className="text-2xl font-bold text-slate-900">{stats.total_today}</p>
          <p className="text-slate-500 text-sm mt-1">Total Lessons</p>
        </Card>
        <Card variant="solid" className="p-5">
          <p className="text-2xl font-bold text-success-600">{stats.completed}</p>
          <p className="text-slate-500 text-sm mt-1">Completed</p>
        </Card>
        <Card variant="solid" className="p-5">
          <p className="text-2xl font-bold text-primary-600">{stats.in_progress}</p>
          <p className="text-slate-500 text-sm mt-1">Scheduled</p>
        </Card>
        <Card variant="solid" className="p-5">
          <p className="text-2xl font-bold text-purple-600">{stats.hours_today.toFixed(1)}h</p>
          <p className="text-slate-500 text-sm mt-1">Hours Today</p>
        </Card>
      </div>

      {/* Lessons List */}
      <Card variant="solid" className="p-4 sm:p-5 mb-6">
        {bookings.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No lessons scheduled for you today.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">{b.learner_name}</div>
                    <div className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                      <span>
                        {formatTime(b.scheduled_start_time)} – {formatTime(b.scheduled_end_time)}
                      </span>
                      <span>•</span>
                      <span>{b.course_name}</span>
                      <span>•</span>
                      <span>{b.vehicle_number}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  {b.drivesense_score !== null && b.drivesense_score !== undefined && (
                    <Badge
                      variant={
                        b.drivesense_score >= 75
                          ? 'success'
                          : b.drivesense_score >= 50
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      <Zap className="w-3 h-3" /> {b.drivesense_score}/100
                    </Badge>
                  )}
                  <Badge className={getStatusColor(b.status, 'booking')}>{b.status}</Badge>
                  {b.status === 'scheduled' && (
                    <>
                      <Button
                        onClick={() => setDriveSenseBooking(b)}
                        variant="primary"
                        size="sm"
                      >
                        <Zap className="w-4 h-4" /> DriveSense
                      </Button>
                      <Button onClick={() => openProgressModal(b)} variant="outline" size="sm">
                        <Star className="w-4 h-4" /> Log Progress
                      </Button>
                      <Button
                        onClick={() => markComplete.mutate(b.id)}
                        variant="success"
                        size="sm"
                        loading={markComplete.isPending && markComplete.variables === b.id}
                      >
                        <CheckCircle2 className="w-4 h-4" /> Complete
                      </Button>
                    </>
                  )}
                  {b.status !== 'scheduled' && (
                    <Button onClick={() => openProgressModal(b)} variant="outline" size="sm">
                      <Star className="w-4 h-4" /> Log Progress
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Upcoming Assigned Lessons */}
      {upcomingBookings.length > 0 && (
        <Card variant="solid" className="p-5 sm:p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" /> Upcoming Assigned Lessons
            </h2>
            <Badge variant="primary">{upcomingBookings.length} scheduled</Badge>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingBookings.map((b) => (
              <div
                key={b.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-sm text-slate-900">
                    {b.learner_name} • Lesson #{b.lesson_number}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(b.scheduled_date)} • {formatTime(b.scheduled_start_time)} –{' '}
                    {formatTime(b.scheduled_end_time)} • {b.course_name} • {b.vehicle_number}
                  </p>
                </div>
                <Badge className={getStatusColor(b.status, 'booking')}>{b.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Traffic Fines for Instructor's Learners */}
      {instructorFines.length > 0 && (
        <Card variant="solid" className="p-5 sm:p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-warning-600" /> Traffic Fine Alerts (Your Learners)
          </h2>
          <div className="space-y-2">
            {instructorFines.slice(0, 5).map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between p-3 rounded-xl bg-warning-50/70 border border-warning-200 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {f.learner_name || 'Learner'} • {f.vehicle_number}
                  </p>
                  <p className="text-xs text-slate-600">
                    {f.fine_reason} • {formatDate(f.fine_date)} at {formatTime(f.fine_time)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-danger-600">{formatCurrency(f.fine_amount)}</p>
                  <Badge variant={f.status === 'paid' ? 'success' : 'warning'} size="sm">
                    {f.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* DriveSense Score Evaluations */}
      <Card variant="solid" className="p-5 sm:p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Zap className="w-5 h-5 text-warning-500" /> Evaluated DriveSense Scores
          </h2>
          <span className="text-xs font-medium text-slate-500">
            Visible to learners &amp; parents
          </span>
        </div>
        {drivesenseScores.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            No DriveSense evaluations recorded yet. Start a lesson above to evaluate driving performance.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {drivesenseScores.map((ds) => (
              <div
                key={ds.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{ds.learner_name}</p>
                    <p className="text-xs text-slate-500">
                      {ds.course_name} • Lesson #{ds.lesson_number} • {formatDate(ds.score_date)}
                    </p>
                  </div>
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
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Learner Quiz History Card */}
      <Card variant="solid" className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary-600" /> Quiz History
            </h2>
            {quizReady && (
              <Badge variant="success" size="sm">
                <Award className="w-3 h-3" /> Test Ready
              </Badge>
            )}
          </div>
          {learnerOptions.length > 0 && (
            <div className="w-full sm:w-56">
              <Select
                options={learnerOptions}
                value={activeLearnerId}
                onChange={(e) => setSelectedLearnerId(e.target.value)}
                placeholder={null}
              />
            </div>
          )}
        </div>

        {!activeLearnerId ? (
          <p className="text-sm text-slate-500 text-center py-6">
            Schedule a lesson to review a learner&apos;s road sign quiz history.
          </p>
        ) : quizHistory.isLoading ? (
          <div className="py-6 text-center">
            <Loader size="md" />
          </div>
        ) : quizRecords.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            No quizzes recorded for this learner yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {quizRecords.slice(0, 5).map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between text-sm p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div>
                  <span className="font-medium text-slate-800">{formatDate(q.quiz_date)}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    ({q.questions_correct}/{q.total_questions} correct)
                  </span>
                </div>
                <Badge variant={q.score_percentage >= 75 ? 'success' : 'warning'}>
                  {q.score_percentage}%
                </Badge>
              </div>
            ))}
            <p className="text-xs text-slate-500 text-right pt-1">
              Average: <span className="font-semibold text-slate-900">{avgQuiz}%</span>
            </p>
          </div>
        )}
      </Card>

      {/* Progress & DriveSense Modal */}
      <Modal
        isOpen={!!progressModal}
        onClose={() => setProgressModal(null)}
        title="Log Progress & DriveSense"
        subtitle={
          progressModal
            ? `${progressModal.learner_name} • Lesson #${progressModal.lesson_number} (${progressModal.course_name})`
            : ''
        }
        size="lg"
      >
        {progressModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createProgress.mutate({
                ...formData,
                booking_id: progressModal.id,
                instructor_id: user?.instructorId || progressModal.instructor_id,
              });
            }}
            className="space-y-5"
          >
            <div className="p-4 rounded-xl bg-primary-50 border border-primary-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-primary-900 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-primary-600" /> DriveSense Score Capture
                </p>
                <p className="text-xs text-primary-700 mt-0.5">
                  {driveSenseResult
                    ? `Saved: Overall ${driveSenseResult.overall_score}/100 (Braking ${driveSenseResult.braking_score}, Clutch ${driveSenseResult.clutch_score}, Steering ${driveSenseResult.steering_score}, Speed ${driveSenseResult.speed_score})`
                    : 'Run a demo sensor scoring session and save to learner profile.'}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={driveSenseResult ? 'success' : 'primary'}
                loading={runDriveSense.isPending}
                onClick={() => runDriveSense.mutate(progressModal)}
              >
                <Zap className="w-4 h-4" />
                {driveSenseResult ? 'Score Saved' : 'Record Score'}
              </Button>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Skills Practised
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
                {SKILLS_LIST.map((skill) => {
                  const checked = formData.skills_practised.includes(skill);
                  return (
                    <label
                      key={skill}
                      className={`flex items-center gap-2 cursor-pointer p-2 rounded-lg border text-sm transition-colors ${
                        checked
                          ? 'border-primary-300 bg-primary-50 text-primary-900'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setFormData((f) => ({
                            ...f,
                            skills_practised: e.target.checked
                              ? [...f.skills_practised, skill]
                              : f.skills_practised.filter((s) => s !== skill),
                            skill_ratings: e.target.checked
                              ? { ...f.skill_ratings, [skill]: f.skill_ratings[skill] || 3 }
                              : f.skill_ratings,
                          }))
                        }
                        className="w-4 h-4 text-primary-600 rounded"
                      />
                      <span className="capitalize">{skill.replace(/_/g, ' ')}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {formData.skills_practised.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {formData.skills_practised.map((skill) => (
                  <Select
                    key={skill}
                    label={`${skill.replace(/_/g, ' ')} Rating`}
                    placeholder={null}
                    options={[
                      { value: 1, label: '1/5 - Needs work' },
                      { value: 2, label: '2/5 - Fair' },
                      { value: 3, label: '3/5 - Good' },
                      { value: 4, label: '4/5 - Very Good' },
                      { value: 5, label: '5/5 - Excellent' },
                    ]}
                    value={formData.skill_ratings[skill] || 3}
                    onChange={(e) =>
                      setFormData((f) => ({
                        ...f,
                        skill_ratings: {
                          ...f.skill_ratings,
                          [skill]: parseInt(e.target.value, 10),
                        },
                      }))
                    }
                  />
                ))}
              </div>
            )}

            <div>
              <label
                htmlFor="instructor-notes"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Instructor Notes
              </label>
              <textarea
                id="instructor-notes"
                rows={3}
                value={formData.instructor_notes}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, instructor_notes: e.target.value }))
                }
                placeholder="Notes for the learner and parents..."
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button type="button" variant="ghost" onClick={() => setProgressModal(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={createProgress.isPending}>
                Save Progress
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* DriveSense Camera + Sensors Modal */}
      {driveSenseBooking && (
        <DriveSenseModal
          bookingId={driveSenseBooking.id}
          learnerId={driveSenseBooking.learner_id}
          learnerName={driveSenseBooking.learner_name}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ['instructorToday'] })}
          onClose={() => setDriveSenseBooking(null)}
        />
      )}
    </div>
  );
}
