import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Car,
  User,
  Clock,
  AlertCircle,
  XCircle,
  Edit3,
  MapPin,
} from 'lucide-react';
import {
  bookingApi,
  vehicleApi,
  instructorApi,
  learnerApi,
  COURSES,
} from '../services/api';
import { formatTime, getStatusColor, addMinutesToTime } from '../utils/helpers';
import { useToast } from '../hooks/useToast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Loader from '../components/ui/Loader';

const initialForm = (dateStr) => ({
  learner_id: '',
  instructor_id: '',
  vehicle_id: '',
  course_id: '2',
  lesson_number: 1,
  scheduled_date: dateStr,
  scheduled_start_time: '07:00',
  is_extra_lesson: false,
  home_pickup: false,
  pickup_address: '',
});

export default function Bookings() {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [formData, setFormData] = useState(() =>
    initialForm(format(new Date(), 'yyyy-MM-dd'))
  );
  const [conflictError, setConflictError] = useState('');
  const [learners, setLearners] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchMonthBookings = useCallback(async () => {
    setLoading(true);
    try {
      const from = format(startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const to = format(endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }), 'yyyy-MM-dd');
      const res = await bookingApi.getCalendar(from, to);
      setBookings(res);
    } catch {
      addToast('Failed to load bookings', 'error');
    } finally {
      setLoading(false);
    }
  }, [currentMonth, addToast]);

  const fetchDropdowns = useCallback(async () => {
    try {
      const [l, i, v] = await Promise.all([
        learnerApi.getAll(),
        instructorApi.getAll(),
        vehicleApi.getAll(),
      ]);
      setLearners(l.data);
      setInstructors(i);
      setVehicles(v);
    } catch {
      addToast('Failed to load dropdown data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    fetchMonthBookings();
  }, [fetchMonthBookings]);

  useEffect(() => {
    fetchDropdowns();
  }, [fetchDropdowns]);

  const openModal = (booking = null, defaultDate = selectedDate) => {
    setConflictError('');
    setEditingBooking(booking);
    if (booking) {
      setFormData({
        learner_id: booking.learner_id,
        instructor_id: booking.instructor_id,
        vehicle_id: booking.vehicle_id,
        course_id: String(booking.course_id),
        lesson_number: booking.lesson_number,
        scheduled_date: booking.scheduled_date,
        scheduled_start_time: booking.scheduled_start_time,
        is_extra_lesson: !!booking.is_extra_lesson,
        home_pickup: !!booking.home_pickup,
        pickup_address: booking.pickup_address || '',
      });
    } else {
      setFormData(initialForm(format(defaultDate, 'yyyy-MM-dd')));
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setConflictError('');
    setSubmitting(true);
    try {
      const course = COURSES.find((c) => c.id === Number(formData.course_id));
      const payload = {
        ...formData,
        course_id: Number(formData.course_id),
        lesson_number: Number(formData.lesson_number) || 1,
        scheduled_end_time: addMinutesToTime(
          formData.scheduled_start_time,
          course?.duration || 45
        ),
      };

      if (editingBooking) {
        await bookingApi.update(editingBooking.id, payload);
        addToast('Booking updated successfully', 'success');
      } else {
        await bookingApi.create(payload);
        addToast('Lesson booked successfully', 'success');
      }
      setModalOpen(false);
      fetchMonthBookings();
      queryClient.invalidateQueries({ queryKey: ['instructorToday'] });
      queryClient.invalidateQueries({ queryKey: ['officeToday'] });
      queryClient.invalidateQueries({ queryKey: ['adminDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['learnerMe'] });
      queryClient.invalidateQueries({ queryKey: ['parentChild'] });
    } catch (err) {
      const msg = err.message || 'Failed to save booking';
      setConflictError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (booking) => {
    if (!window.confirm('Cancel this lesson?')) return;
    try {
      const updated = await bookingApi.cancel(booking.id, {
        cancelled_by: 'Office',
        cancellation_reason: 'Cancelled via schedule',
      });
      addToast(
        updated.counts_as_paid
          ? 'Lesson cancelled (< 3 hrs notice: counts as paid).'
          : 'Lesson cancelled (no charge).',
        'warning'
      );
      fetchMonthBookings();
      queryClient.invalidateQueries({ queryKey: ['instructorToday'] });
      queryClient.invalidateQueries({ queryKey: ['officeToday'] });
      queryClient.invalidateQueries({ queryKey: ['adminDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['learnerMe'] });
      queryClient.invalidateQueries({ queryKey: ['parentChild'] });
    } catch {
      addToast('Failed to cancel booking', 'error');
    }
  };

  // Calendar grid generation
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = [];
  let day = calendarStart;
  while (day <= calendarEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  const dayBookings = (date) =>
    bookings
      .filter((b) => isSameDay(parseISO(b.scheduled_date), date))
      .sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time));

  const selectedDayBookings = dayBookings(selectedDate);
  const selectedCourse = COURSES.find((c) => c.id === Number(formData.course_id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Lesson Schedule</h1>
          <p className="text-slate-500 text-sm sm:text-base">
            Manage bookings, avoid instructor/vehicle conflicts, view calendar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setCurrentMonth((d) => subMonths(d, 1))}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm sm:text-base font-semibold text-slate-900 w-36 sm:w-40 text-center">
              {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setCurrentMonth((d) => addMonths(d, 1))}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              const now = new Date();
              setCurrentMonth(now);
              setSelectedDate(now);
            }}
          >
            Today
          </Button>
          <Button onClick={() => openModal(null, selectedDate)}>
            <Plus className="w-4 h-4" /> Book Lesson
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Calendar Grid */}
        <Card variant="solid" className="xl:col-span-3 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div
                key={d}
                className="py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                {d}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="p-16 text-center">
              <Loader size="lg" />
              <p className="mt-3 text-sm text-slate-500">Loading schedule...</p>
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {days.map((date, idx) => {
                const list = dayBookings(date);
                const inMonth = isSameMonth(date, currentMonth);
                const isTodayDate = isToday(date);
                const isSelected = isSameDay(date, selectedDate);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    className={`text-left relative border-r border-b border-slate-100 min-h-[84px] sm:min-h-[108px] p-1.5 sm:p-2 transition-colors focus:outline-none ${
                      !inMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white hover:bg-primary-50/30'
                    } ${isSelected ? 'ring-2 ring-inset ring-primary-500 bg-primary-50/40' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs sm:text-sm font-semibold w-6 h-6 rounded-full flex items-center justify-center ${
                          isTodayDate
                            ? 'bg-primary-600 text-white'
                            : inMonth
                            ? 'text-slate-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {format(date, 'd')}
                      </span>
                      {list.length > 0 && (
                        <Badge variant="primary" className="text-[10px] px-1.5 py-0">
                          {list.length}
                        </Badge>
                      )}
                    </div>
                    <div className="space-y-1 hidden sm:block">
                      {list.slice(0, 2).map((b) => {
                        const learner = learners.find((l) => l.id === b.learner_id);
                        return (
                          <div
                            key={b.id}
                            className={`text-[10px] px-1.5 py-1 rounded-md border truncate ${getStatusColor(
                              b.status,
                              'booking'
                            )}`}
                          >
                            <span className="font-semibold">
                              {formatTime(b.scheduled_start_time)}
                            </span>{' '}
                            {learner?.full_name?.split(' ')[0] || 'Learner'}
                          </div>
                        );
                      })}
                      {list.length > 2 && (
                        <p className="text-[10px] text-slate-500 font-medium pl-1">
                          +{list.length - 2} more
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Selected Day Details Panel */}
        <Card variant="solid" className="p-5 flex flex-col max-h-[680px]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
                {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE')}
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {format(selectedDate, 'dd MMM yyyy')}
              </h2>
            </div>
            <Badge variant="default">{selectedDayBookings.length} lessons</Badge>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3">
            {selectedDayBookings.length === 0 ? (
              <div className="text-center py-10">
                <Clock className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-600">No lessons scheduled</p>
                <p className="text-xs text-slate-400 mt-1">Click below to add a booking.</p>
              </div>
            ) : (
              selectedDayBookings.map((b) => {
                const learner = learners.find((l) => l.id === b.learner_id);
                const instructor = instructors.find((i) => i.id === b.instructor_id);
                const vehicle = vehicles.find((v) => v.id === b.vehicle_id);
                return (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-900">
                        {formatTime(b.scheduled_start_time)} – {formatTime(b.scheduled_end_time)}
                      </span>
                      <Badge className={getStatusColor(b.status, 'booking')}>
                        {b.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-primary-600" />
                      {learner?.full_name || 'Unknown Learner'}
                      <span className="text-xs font-normal text-slate-500">
                        (Lesson #{b.lesson_number})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-slate-400" />
                      {instructor?.full_name || '—'} • {vehicle?.vehicle_number || '—'}
                    </p>
                    {b.home_pickup && b.pickup_address && (
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        {b.pickup_address}
                      </p>
                    )}
                    {b.status === 'scheduled' && (
                      <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => openModal(b)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(b)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-danger-600 hover:text-danger-700 ml-auto"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <Button
            className="w-full"
            onClick={() => openModal(null, selectedDate)}
          >
            <Plus className="w-4 h-4" /> Book for {format(selectedDate, 'dd MMM')}
          </Button>
        </Card>
      </div>

      {/* Booking Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBooking ? 'Reschedule Lesson' : 'Book New Lesson'}
        subtitle="Automatic conflict detection checks instructor & vehicle availability"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {conflictError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-danger-50 border border-danger-200 text-danger-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span>{conflictError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Learner *"
              options={learners.map((l) => ({
                value: l.id,
                label: `${l.full_name} (${l.phone})`,
              }))}
              value={formData.learner_id}
              onChange={(e) => setFormData((f) => ({ ...f, learner_id: e.target.value }))}
              placeholder="Select learner"
              required
            />
            <Select
              label="Instructor *"
              options={instructors.map((i) => ({
                value: i.id,
                label: `${i.full_name} (${i.shift}, ${i.status.replace('_', ' ')})`,
              }))}
              value={formData.instructor_id}
              onChange={(e) => setFormData((f) => ({ ...f, instructor_id: e.target.value }))}
              placeholder="Select instructor"
              required
            />
            <Select
              label="Vehicle *"
              options={vehicles.map((v) => ({
                value: v.id,
                label: `${v.vehicle_number} (${v.vehicle_type} • ${v.status.replace('_', ' ')})`,
              }))}
              value={formData.vehicle_id}
              onChange={(e) => setFormData((f) => ({ ...f, vehicle_id: e.target.value }))}
              placeholder="Select vehicle"
              required
            />
            <Select
              label="Course *"
              options={COURSES.map((c) => ({
                value: String(c.id),
                label: `${c.name} (${c.duration} min)`,
              }))}
              value={formData.course_id}
              onChange={(e) => setFormData((f) => ({ ...f, course_id: e.target.value }))}
              placeholder="Select course"
              required
            />
            <Input
              label="Lesson #"
              type="number"
              value={formData.lesson_number}
              onChange={(e) =>
                setFormData((f) => ({ ...f, lesson_number: e.target.value }))
              }
              min="1"
              required
            />
            <Input
              label="Date *"
              type="date"
              value={formData.scheduled_date}
              onChange={(e) =>
                setFormData((f) => ({ ...f, scheduled_date: e.target.value }))
              }
              required
            />
            <Input
              label="Start Time *"
              type="time"
              min="06:00"
              max="20:00"
              value={formData.scheduled_start_time}
              onChange={(e) =>
                setFormData((f) => ({ ...f, scheduled_start_time: e.target.value }))
              }
              helperText={`Ends at ${formatTime(
                addMinutesToTime(formData.scheduled_start_time, selectedCourse?.duration || 45)
              )} (${selectedCourse?.duration || 45} min)`}
              required
            />
            <Input
              label="Pickup Address"
              value={formData.pickup_address}
              onChange={(e) =>
                setFormData((f) => ({ ...f, pickup_address: e.target.value }))
              }
              placeholder="Enter if home pickup"
              disabled={!formData.home_pickup}
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formData.is_extra_lesson}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, is_extra_lesson: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-slate-700">Extra Lesson (₹450)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formData.home_pickup}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, home_pickup: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-slate-700">Home Pick-up</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {submitting
                ? 'Saving...'
                : editingBooking
                ? 'Update Booking'
                : 'Confirm Booking'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
