import axios from 'axios';
import {
  mockLearners,
  mockInstructors,
  mockVehicles,
  mockBookings,
  mockPayments,
  mockRoadSigns,
  mockQuizQuestions,
} from './mockData';
import { COURSES, GST_RATE } from '../utils/constants';
import { addMinutesToTime } from '../utils/helpers';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Mock delay helper (swap individual calls to `api.get/post/...` once backend is live)
const mockDelay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

// ===== LEARNER API =====
export const learnerApi = {
  getAll: async (params = {}) => {
    await mockDelay();
    let data = [...mockLearners];
    if (params.search) {
      const s = params.search.toLowerCase();
      data = data.filter(
        (l) => l.full_name.toLowerCase().includes(s) || l.phone.includes(s)
      );
    }
    if (params.status) {
      data = data.filter((l) => l.status === params.status);
    }
    const total = data.length;
    if (params.page && params.perPage) {
      const start = (params.page - 1) * params.perPage;
      data = data.slice(start, start + params.perPage);
    }
    return { data, total };
  },
  getById: async (id) => {
    await mockDelay();
    return mockLearners.find((l) => l.id === id) || null;
  },
  create: async (payload) => {
    await mockDelay();
    const newL = {
      ...payload,
      id: `L${Date.now()}`,
      enrolment_date: payload.enrolment_date ?? new Date().toISOString().split('T')[0],
    };
    mockLearners.unshift(newL);
    return newL;
  },
  update: async (id, payload) => {
    await mockDelay();
    const i = mockLearners.findIndex((l) => l.id === id);
    if (i !== -1) {
      mockLearners[i] = { ...mockLearners[i], ...payload };
      return mockLearners[i];
    }
    throw new Error('Learner not found');
  },
  delete: async (id) => {
    await mockDelay();
    const i = mockLearners.findIndex((l) => l.id === id);
    if (i !== -1) {
      mockLearners.splice(i, 1);
      return true;
    }
    throw new Error('Learner not found');
  },
};

// ===== BOOKING API =====
export const bookingApi = {
  getAll: async (params = {}) => {
    await mockDelay();
    let data = [...mockBookings];
    if (params.date) data = data.filter((b) => b.scheduled_date === params.date);
    if (params.instructor_id) data = data.filter((b) => b.instructor_id === params.instructor_id);
    if (params.vehicle_id) data = data.filter((b) => b.vehicle_id === params.vehicle_id);
    if (params.status) data = data.filter((b) => b.status === params.status);
    return { data, total: data.length };
  },
  getCalendar: async (from, to) => {
    await mockDelay();
    return mockBookings.filter((b) => b.scheduled_date >= from && b.scheduled_date <= to);
  },
  create: async (payload) => {
    await mockDelay();
    const course = COURSES.find((c) => c.id === Number(payload.course_id));
    const endTime =
      payload.scheduled_end_time ||
      addMinutesToTime(payload.scheduled_start_time, course?.duration || 45);

    // Conflict detection: overlapping active booking for same instructor or vehicle
    const conflict = mockBookings.find(
      (b) =>
        b.scheduled_date === payload.scheduled_date &&
        b.scheduled_start_time < endTime &&
        b.scheduled_end_time > payload.scheduled_start_time &&
        (b.instructor_id === payload.instructor_id || b.vehicle_id === payload.vehicle_id) &&
        b.status === 'scheduled'
    );
    if (conflict) {
      const resource =
        conflict.instructor_id === payload.instructor_id ? 'Instructor' : 'Vehicle';
      throw new Error(
        `Conflict detected: ${resource} is already booked (${conflict.scheduled_start_time}–${conflict.scheduled_end_time}) on ${payload.scheduled_date}.`
      );
    }

    const newB = {
      ...payload,
      course_id: Number(payload.course_id),
      lesson_number: Number(payload.lesson_number) || 1,
      scheduled_end_time: endTime,
      id: `B${Date.now()}`,
      status: 'scheduled',
      cancelled_by: null,
      cancellation_reason: null,
      cancelled_within_hours: null,
      counts_as_paid: true,
    };
    mockBookings.push(newB);
    return newB;
  },
  update: async (id, payload) => {
    await mockDelay();
    const i = mockBookings.findIndex((b) => b.id === id);
    if (i === -1) throw new Error('Booking not found');

    const course = COURSES.find((c) => c.id === Number(payload.course_id || mockBookings[i].course_id));
    const startTime = payload.scheduled_start_time || mockBookings[i].scheduled_start_time;
    const endTime = payload.scheduled_end_time || addMinutesToTime(startTime, course?.duration || 45);
    const date = payload.scheduled_date || mockBookings[i].scheduled_date;
    const instructorId = payload.instructor_id || mockBookings[i].instructor_id;
    const vehicleId = payload.vehicle_id || mockBookings[i].vehicle_id;

    const conflict = mockBookings.find(
      (b) =>
        b.id !== id &&
        b.scheduled_date === date &&
        b.scheduled_start_time < endTime &&
        b.scheduled_end_time > startTime &&
        (b.instructor_id === instructorId || b.vehicle_id === vehicleId) &&
        b.status === 'scheduled'
    );
    if (conflict) {
      const resource = conflict.instructor_id === instructorId ? 'Instructor' : 'Vehicle';
      throw new Error(
        `Conflict detected: ${resource} is already booked (${conflict.scheduled_start_time}–${conflict.scheduled_end_time}) on ${date}.`
      );
    }

    mockBookings[i] = {
      ...mockBookings[i],
      ...payload,
      course_id: Number(payload.course_id || mockBookings[i].course_id),
      scheduled_end_time: endTime,
    };
    return mockBookings[i];
  },
  cancel: async (id, { cancelled_by, cancellation_reason }) => {
    await mockDelay();
    const i = mockBookings.findIndex((b) => b.id === id);
    if (i !== -1) {
      const lessonTime = new Date(
        `${mockBookings[i].scheduled_date}T${mockBookings[i].scheduled_start_time}`
      );
      const hoursBefore = (lessonTime - new Date()) / (1000 * 60 * 60);
      mockBookings[i] = {
        ...mockBookings[i],
        status: 'cancelled',
        cancelled_by,
        cancellation_reason,
        cancelled_within_hours: Number(hoursBefore.toFixed(1)),
        counts_as_paid: hoursBefore < 3,
      };
      return mockBookings[i];
    }
    throw new Error('Booking not found');
  },
};

// ===== RESCHEDULE ENGINE =====
export const rescheduleApi = {
  autoReschedule: async ({ affected_resource_type, affected_resource_id, conflict_date }) => {
    await mockDelay(500);
    const affected = mockBookings.filter(
      (b) =>
        b.scheduled_date === conflict_date &&
        b[affected_resource_type === 'instructor' ? 'instructor_id' : 'vehicle_id'] ===
          affected_resource_id &&
        b.status === 'scheduled'
    );
    const results = [];
    for (const booking of affected) {
      const newDate = new Date(conflict_date);
      newDate.setDate(newDate.getDate() + 1);
      const newDateStr = newDate.toISOString().split('T')[0];
      const newBooking = {
        ...booking,
        id: `B${Date.now()}${Math.random().toString(36).substring(2, 6)}`,
        scheduled_date: newDateStr,
        status: 'rescheduled',
      };
      mockBookings.push(newBooking);
      booking.status = 'rescheduled';
      results.push({
        original_booking_id: booking.id,
        new_booking_id: newBooking.id,
        new_date: newDateStr,
        new_time: booking.scheduled_start_time,
        notification_sent: true,
      });
    }
    return results;
  },
};

// ===== DRIVESENSE API =====
export const drivesenseApi = {
  submitEvents: async () => {
    await mockDelay(100);
    return { success: true };
  },
  calculateScore: async ({ events }) => {
    await mockDelay(300);
    let harsh_braking = 0;
    let sudden_accel = 0;
    let sharp_turn = 0;
    let speeding = 0;
    events.forEach((e) => {
      if (e.accel_y < -5) harsh_braking++;
      if (e.accel_y > 4) sudden_accel++;
      if (Math.abs(e.gyro_gamma || 0) > 150) sharp_turn++;
      if (e.speed > 40) speeding++;
    });
    const clutch = Math.max(0, 100 - sudden_accel * 5);
    const braking = Math.max(0, 100 - harsh_braking * 5);
    const steering = Math.max(0, 100 - sharp_turn * 5);
    const speed = Math.max(0, 100 - speeding * 5);
    const overall = Math.round((clutch + braking + steering + speed) / 4);
    return {
      overall_score: overall,
      clutch_score: clutch,
      braking_score: braking,
      steering_score: steering,
      speed_score: speed,
      harsh_braking_count: harsh_braking,
      sudden_acceleration_count: sudden_accel,
      sharp_turn_count: sharp_turn,
      speeding_incidents: speeding,
    };
  },
};

// ===== PROGRESS API =====
export const progressApi = {
  create: async (payload) => {
    await mockDelay();
    return { ...payload, id: `PR${Date.now()}`, created_at: new Date().toISOString() };
  },
  getByLearner: async () => {
    await mockDelay();
    return [];
  },
  getByBooking: async () => {
    await mockDelay();
    return null;
  },
};

// ===== PAYMENT API =====
export const paymentApi = {
  getAll: async (params = {}) => {
    await mockDelay();
    let data = [...mockPayments];
    if (params.learner_id) data = data.filter((p) => p.learner_id === params.learner_id);
    return { data, total: data.length };
  },
  getDues: async () => {
    await mockDelay();
    return mockPayments
      .filter((p) => p.status !== 'paid')
      .map((p) => ({
        ...p,
        learner: mockLearners.find((l) => l.id === p.learner_id) || null,
        course: COURSES.find((c) => c.id === p.course_id) || null,
      }));
  },
  create: async (payload) => {
    await mockDelay();
    const gst = payload.amount_school_fee * GST_RATE;
    const total = payload.amount_school_fee + (payload.amount_govt_fee || 0) + gst;
    const paid = payload.is_half_payment ? Math.round(total / 2) : total;
    const newP = {
      ...payload,
      gst_amount: gst,
      total_amount: total,
      amount_paid: paid,
      amount_due: total - paid,
      id: `P${Date.now()}`,
      status: payload.is_half_payment ? 'partial' : 'paid',
      payment_date: payload.is_half_payment ? null : new Date().toISOString().split('T')[0],
    };
    mockPayments.push(newP);
    return newP;
  },
  update: async (id, payload) => {
    await mockDelay();
    const i = mockPayments.findIndex((p) => p.id === id);
    if (i !== -1) {
      const updatedPaid = payload.amount_paid ?? mockPayments[i].amount_paid;
      mockPayments[i] = {
        ...mockPayments[i],
        ...payload,
        amount_paid: updatedPaid,
        amount_due: Math.max(0, mockPayments[i].total_amount - updatedPaid),
        status:
          updatedPaid >= mockPayments[i].total_amount
            ? 'paid'
            : updatedPaid > 0
            ? 'partial'
            : 'pending',
      };
      return mockPayments[i];
    }
    throw new Error('Payment not found');
  },
};

// ===== INSTRUCTOR API =====
export const instructorApi = {
  getAll: async () => {
    await mockDelay();
    return mockInstructors;
  },
  getPayout: async (id) => {
    await mockDelay();
    const ins = mockInstructors.find((i) => i.id === id);
    if (ins) {
      return {
        total_hours_taught: ins.total_hours_taught,
        hourly_rate: ins.hourly_rate,
        payout_amount: ins.total_hours_taught * ins.hourly_rate,
      };
    }
    throw new Error('Instructor not found');
  },
};

// ===== VEHICLE API =====
export const vehicleApi = {
  getAll: async () => {
    await mockDelay();
    return mockVehicles;
  },
  breakdown: async (id) => {
    await mockDelay();
    const i = mockVehicles.findIndex((v) => v.id === id);
    if (i !== -1) {
      mockVehicles[i].status = 'broken_down';
      return mockVehicles[i];
    }
    throw new Error('Vehicle not found');
  },
};

// ===== FINE API =====
export const fineApi = {
  attribute: async ({ vehicle_id, fine_date, fine_time, fine_amount, fine_reason }) => {
    await mockDelay();
    const booking = mockBookings.find(
      (b) =>
        b.vehicle_id === vehicle_id &&
        b.scheduled_date === fine_date &&
        b.scheduled_start_time <= fine_time &&
        b.scheduled_end_time >= fine_time
    );
    return {
      vehicle_id,
      fine_date,
      fine_time,
      fine_amount,
      fine_reason,
      learner_id: booking?.learner_id || null,
      attributed: !!booking,
    };
  },
};

// ===== QUIZ API =====
export const quizApi = {
  getRoadSigns: async () => {
    await mockDelay();
    return mockRoadSigns;
  },
  getQuizQuestions: async (count = 5) => {
    await mockDelay();
    const shuffled = [...mockQuizQuestions].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  },
  submitQuiz: async ({ learner_id, questions_correct, total_questions }) => {
    await mockDelay();
    return {
      learner_id,
      questions_correct,
      total_questions,
      score_percentage: Math.round((questions_correct / total_questions) * 100),
    };
  },
};

// ===== DASHBOARD API =====
export const dashboardApi = {
  getSummary: async () => {
    await mockDelay();
    const enrolledCount = mockLearners.filter((l) => l.status === 'enrolled').length;
    return {
      total_learners: enrolledCount,
      total_revenue: mockPayments.reduce((s, p) => s + p.amount_paid, 0),
      pending_dues: mockPayments
        .filter((p) => p.status !== 'paid')
        .reduce((s, p) => s + p.amount_due, 0),
      enquiries_converted: mockLearners.length
        ? Number(((enrolledCount / mockLearners.length) * 100).toFixed(1))
        : 0,
      pass_rate: 78.5,
      conversion_rate: 65.2,
    };
  },
  getIncome: async () => {
    await mockDelay();
    return COURSES.map((c) => ({
      course_name: c.name,
      revenue: mockPayments
        .filter((p) => p.course_id === c.id)
        .reduce((s, p) => s + p.amount_paid, 0),
      lesson_count: mockBookings.filter(
        (b) => b.course_id === c.id && b.status === 'completed'
      ).length,
    }));
  },
  getVehicleCosts: async () => {
    await mockDelay();
    return mockVehicles.map((v) => ({
      vehicle_number: v.vehicle_number,
      vehicle_type: v.vehicle_type,
      service_cost: v.service_cost_total,
      fuel_cost: v.fuel_cost_total,
      total_cost: v.service_cost_total + v.fuel_cost_total,
    }));
  },
};

// Re-export constants for convenience
export {
  COURSES,
  STATUS_OPTIONS,
  VEHICLE_TYPES,
  GENDER_OPTIONS,
  SHIFT_OPTIONS,
  PAYMENT_MODES,
  SKILLS_LIST,
  GST_RATE,
} from '../utils/constants';
