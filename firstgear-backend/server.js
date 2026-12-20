const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const Database = require('./db');
const { z } = require('zod');
const { DB_PATH, initDatabase } = require('./init-db');
const authRoutes = require('./routes/auth');
const { requireRole } = require('./middleware/auth');

const app = express();
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
app.locals.db = db;

// Ensure schema and initial seed data exist (safe for existing databases)
initDatabase(db, { forceSeed: false });

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// ===== CONSTANTS & HELPERS =====
const GST_RATE = 0.18;
const now = () => new Date().toISOString();
const todayDate = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

let lastIdTime = 0;
let idSeq = 0;
function makeId(prefix) {
  const ts = Date.now();
  if (ts === lastIdTime) {
    idSeq += 1;
    return `${prefix}${ts}${idSeq}`;
  }
  lastIdTime = ts;
  idSeq = 0;
  return `${prefix}${ts}`;
}

function toBool(val) {
  return val === null || val === undefined ? val : Boolean(val);
}

function serializeLearner(row) {
  if (!row) return null;
  return {
    ...row,
    has_learners_licence: toBool(row.has_learners_licence),
    wants_home_pickup: toBool(row.wants_home_pickup),
    wants_woman_instructor: toBool(row.wants_woman_instructor),
  };
}

function serializeVehicle(row) {
  if (!row) return null;
  return {
    ...row,
    is_dual_control: toBool(row.is_dual_control),
  };
}

function serializeCourse(row) {
  if (!row) return null;
  return {
    ...row,
    has_theory: toBool(row.has_theory),
    has_simulator: toBool(row.has_simulator),
    includes_rto: toBool(row.includes_rto),
  };
}

function serializeBooking(row) {
  if (!row) return null;
  return {
    ...row,
    counts_as_paid: toBool(row.counts_as_paid),
    is_extra_lesson: toBool(row.is_extra_lesson),
    home_pickup: toBool(row.home_pickup),
  };
}

function serializePayment(row) {
  if (!row) return null;
  return {
    ...row,
    is_half_payment: toBool(row.is_half_payment),
    balance_due_before_test: toBool(row.balance_due_before_test),
  };
}

function formatZodError(err) {
  const issues = err.issues || err.errors || [];
  const message = issues.length
    ? issues.map((i) => `${i.path?.join('.') || 'field'}: ${i.message}`).join('; ')
    : 'Validation failed';
  return { error: message, details: issues };
}

function calculateEndTime(startTime, durationMinutes) {
  const [h, m] = startTime.split(':').map(Number);
  const total = h * 60 + m + durationMinutes;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function getCourseDuration(courseId) {
  const course = db.prepare('SELECT duration FROM courses WHERE id = ?').get(courseId);
  return course?.duration || 45;
}

function checkBookingConflict({
  instructor_id,
  vehicle_id,
  scheduled_date,
  scheduled_start_time,
  scheduled_end_time,
  exclude_id = null,
}) {
  let sql = `
    SELECT id, instructor_id, vehicle_id, scheduled_start_time, scheduled_end_time
    FROM bookings
    WHERE scheduled_date = ?
      AND status = 'scheduled'
      AND (instructor_id = ? OR vehicle_id = ?)
      AND scheduled_start_time < ?
      AND scheduled_end_time > ?
  `;
  const params = [scheduled_date, instructor_id, vehicle_id, scheduled_end_time, scheduled_start_time];
  if (exclude_id) {
    sql += ' AND id != ?';
    params.push(exclude_id);
  }
  return db.prepare(sql).get(...params);
}

// ===== VALIDATION SCHEMAS =====
const optionalString = z.string().nullable().optional();

const learnerFields = {
  full_name: z.string().min(2),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().email().nullable().optional().or(z.literal('')),
  age: z.coerce.number().int().min(16).max(75),
  address: z.string().min(5),
  id_proof_path: optionalString,
  address_proof_path: optionalString,
  photo_path: optionalString,
  has_learners_licence: z.boolean().default(false),
  learners_licence_number: optionalString,
  learners_licence_issue_date: optionalString,
  learners_licence_expiry_date: optionalString,
  preferred_vehicle_type: z.enum(['two_wheeler', 'car']),
  wants_home_pickup: z.boolean().default(false),
  wants_woman_instructor: z.boolean().default(false),
  course_id: z.coerce.number().int().nullable().optional(),
  enrolled_course_id: z.coerce.number().int().nullable().optional(),
  status: z.enum(['enquiry', 'trial', 'enrolled', 'completed', 'dropped']).optional(),
  enrolment_date: optionalString,
  login_password: z.string().min(4).nullable().optional().or(z.literal('')),
  parent_email: z.string().email().nullable().optional().or(z.literal('')),
  parent_password: z.string().min(4).nullable().optional().or(z.literal('')),
};

const learnerCreateSchema = z
  .object(learnerFields)
  .refine((d) => !(d.preferred_vehicle_type === 'car' && d.age < 18), {
    message: 'Must be at least 18 years old for a car course',
    path: ['age'],
  });

const learnerUpdateSchema = z.object(learnerFields).partial();

const bookingBaseSchema = z.object({
  learner_id: z.string().min(1),
  instructor_id: z.string().min(1),
  vehicle_id: z.string().min(1),
  course_id: z.coerce.number().int(),
  lesson_number: z.coerce.number().int().min(1),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  scheduled_start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM'),
  scheduled_end_time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM').optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'rescheduled', 'no_show']).optional(),
  is_extra_lesson: z.boolean().default(false),
  home_pickup: z.boolean().default(false),
  pickup_address: optionalString,
});

const bookingUpdateSchema = bookingBaseSchema.partial();

const paymentCreateSchema = z.object({
  learner_id: z.string().min(1),
  course_id: z.coerce.number().int(),
  amount_school_fee: z.coerce.number().positive(),
  amount_govt_fee: z.coerce.number().min(0).default(0),
  payment_mode: z.enum(['cash', 'card', 'upi', 'mixed']),
  is_half_payment: z.boolean().default(true),
  payment_date: optionalString,
});

const paymentUpdateSchema = z.object({
  amount_paid: z.coerce.number().min(0).optional(),
  payment_mode: z.enum(['cash', 'card', 'upi', 'mixed']).optional(),
  payment_date: optionalString,
  is_half_payment: z.boolean().optional(),
  balance_due_before_test: z.boolean().optional(),
  status: z.enum(['pending', 'partial', 'paid', 'overdue']).optional(),
});

// ===== LEARNER ENDPOINTS =====
app.get('/api/learners', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const { search, status, page = 1, perPage = 100 } = req.query;
    const limit = Math.max(1, Number(perPage) || 100);
    const offset = Math.max(0, (Number(page) || 1) - 1) * limit;

    let where = ' WHERE 1=1';
    const filterParams = [];
    if (search) {
      where += ' AND (full_name LIKE ? OR phone LIKE ?)';
      filterParams.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      where += ' AND status = ?';
      filterParams.push(status);
    }

    const rows = db
      .prepare(`SELECT * FROM learners${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...filterParams, limit, offset);
    const total = db
      .prepare(`SELECT COUNT(*) as count FROM learners${where}`)
      .get(...filterParams).count;

    res.json({ data: rows.map(serializeLearner), total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/learners/:id', requireRole('admin', 'office', 'instructor', 'learner', 'parent'), (req, res) => {
  try {
    if (
      (req.user.role === 'learner' || req.user.role === 'parent') &&
      req.user.learnerId !== req.params.id
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(req.params.id);
    if (!learner) return res.status(404).json({ error: 'Learner not found' });
    res.json(serializeLearner(learner));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/learners', requireRole('admin', 'office'), (req, res) => {
  try {
    const data = learnerCreateSchema.parse(req.body);
    const courseId = data.enrolled_course_id ?? data.course_id ?? null;

    if (courseId !== null) {
      const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
      if (!course) return res.status(400).json({ error: 'Invalid course selected' });
    }

    const id = makeId('L');
    const status = data.status || (courseId ? 'enrolled' : 'enquiry');
    const enrolmentDate =
      data.enrolment_date !== undefined
        ? data.enrolment_date || null
        : courseId
        ? todayDate()
        : null;
    const timestamp = now();

    db.prepare(`
      INSERT INTO learners (
        id, full_name, phone, email, age, address,
        id_proof_path, address_proof_path, photo_path,
        has_learners_licence, learners_licence_number, learners_licence_issue_date, learners_licence_expiry_date,
        preferred_vehicle_type, wants_home_pickup, wants_woman_instructor,
        enrolled_course_id, status, enrolment_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.full_name.trim(),
      data.phone.trim(),
      data.email || null,
      data.age,
      data.address.trim(),
      data.id_proof_path || null,
      data.address_proof_path || null,
      data.photo_path || null,
      data.has_learners_licence ? 1 : 0,
      data.learners_licence_number || null,
      data.learners_licence_issue_date || null,
      data.learners_licence_expiry_date || null,
      data.preferred_vehicle_type,
      data.wants_home_pickup ? 1 : 0,
      data.wants_woman_instructor ? 1 : 0,
      courseId,
      status,
      enrolmentDate,
      timestamp,
      timestamp
    );

    // Auto-create learner and optional parent login accounts inside `users`
    const credentials = { learner: null, parent: null };
    const last4 = data.phone.trim().slice(-4);
    const learnerEmail = data.email ? data.email.trim().toLowerCase() : null;
    const parentEmail = data.parent_email ? data.parent_email.trim().toLowerCase() : null;

    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, learner_id, instructor_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, NULL, ?)
    `);

    if (learnerEmail) {
      const existingLearnerUser = db
        .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
        .get(learnerEmail);
      if (!existingLearnerUser) {
        const plainPassword =
          data.login_password && data.login_password.trim()
            ? data.login_password.trim()
            : `firstgear@${last4}`;
        const passwordHash = bcrypt.hashSync(plainPassword, 10);
        insertUser.run(
          makeId('U'),
          data.full_name.trim(),
          learnerEmail,
          passwordHash,
          'learner',
          id,
          timestamp
        );
        credentials.learner = { email: learnerEmail, password: plainPassword };
      }
    }

    if (parentEmail && parentEmail !== learnerEmail) {
      const existingParentUser = db
        .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
        .get(parentEmail);
      if (!existingParentUser) {
        const plainParentPassword =
          data.parent_password && data.parent_password.trim()
            ? data.parent_password.trim()
            : `parent@${last4}`;
        const parentHash = bcrypt.hashSync(plainParentPassword, 10);
        insertUser.run(
          makeId('UP'),
          `${data.full_name.trim()} (Parent)`,
          parentEmail,
          parentHash,
          'parent',
          id,
          timestamp
        );
        credentials.parent = { email: parentEmail, password: plainParentPassword };
      }
    }

    const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(id);
    res.status(201).json({ ...serializeLearner(learner), credentials });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json(formatZodError(err));
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Phone number already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/learners/:id', requireRole('admin', 'office'), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM learners WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Learner not found' });

    const data = learnerUpdateSchema.parse(req.body);
    const fields = [];
    const params = [];

    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      const col = key === 'course_id' ? 'enrolled_course_id' : key;
      if (col === 'enrolled_course_id' && data.enrolled_course_id !== undefined && key === 'course_id') {
        continue;
      }
      if (col === 'enrolled_course_id' && value !== null) {
        const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(value);
        if (!course) return res.status(400).json({ error: 'Invalid course selected' });
      }
      fields.push(`${col} = ?`);
      if (typeof value === 'boolean') {
        params.push(value ? 1 : 0);
      } else if (col === 'email' && value === '') {
        params.push(null);
      } else {
        params.push(value);
      }
    }

    if (fields.length === 0) return res.json(serializeLearner(existing));

    fields.push('updated_at = ?');
    params.push(now(), req.params.id);
    db.prepare(`UPDATE learners SET ${fields.join(', ')} WHERE id = ?`).run(...params);

    const updated = db.prepare('SELECT * FROM learners WHERE id = ?').get(req.params.id);
    res.json(serializeLearner(updated));
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json(formatZodError(err));
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Phone number already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/learners/:id', requireRole('admin', 'office'), (req, res) => {
  try {
    const result = db.prepare('DELETE FROM learners WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Learner not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== BOOKING ENDPOINTS =====
app.get('/api/bookings', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const { date, instructor_id, vehicle_id, status, page = 1, perPage = 50 } = req.query;
    const limit = Math.max(1, Number(perPage) || 50);
    const offset = Math.max(0, (Number(page) || 1) - 1) * limit;

    let where = ' WHERE 1=1';
    const filterParams = [];
    if (date) {
      where += ' AND b.scheduled_date = ?';
      filterParams.push(date);
    }
    if (instructor_id) {
      where += ' AND b.instructor_id = ?';
      filterParams.push(instructor_id);
    }
    if (vehicle_id) {
      where += ' AND b.vehicle_id = ?';
      filterParams.push(vehicle_id);
    }
    if (status) {
      where += ' AND b.status = ?';
      filterParams.push(status);
    }

    const rows = db
      .prepare(`
        SELECT b.*,
               l.full_name as learner_name,
               l.phone as learner_phone,
               i.full_name as instructor_name,
               v.vehicle_number,
               v.vehicle_type,
               c.name as course_name
        FROM bookings b
        JOIN learners l ON b.learner_id = l.id
        JOIN instructors i ON b.instructor_id = i.id
        JOIN vehicles v ON b.vehicle_id = v.id
        JOIN courses c ON b.course_id = c.id
        ${where}
        ORDER BY b.scheduled_date, b.scheduled_start_time
        LIMIT ? OFFSET ?
      `)
      .all(...filterParams, limit, offset);

    const total = db
      .prepare(`SELECT COUNT(*) as count FROM bookings b${where}`)
      .get(...filterParams).count;

    res.json({ data: rows.map(serializeBooking), total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bookings/calendar', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) return res.status(400).json({ error: 'from and to query params required' });

    const rows = db
      .prepare(`
        SELECT b.*,
               l.full_name as learner_name,
               i.full_name as instructor_name,
               v.vehicle_number,
               v.vehicle_type,
               c.name as course_name
        FROM bookings b
        JOIN learners l ON b.learner_id = l.id
        JOIN instructors i ON b.instructor_id = i.id
        JOIN vehicles v ON b.vehicle_id = v.id
        JOIN courses c ON b.course_id = c.id
        WHERE b.scheduled_date BETWEEN ? AND ?
        ORDER BY b.scheduled_date, b.scheduled_start_time
      `)
      .all(from, to);

    res.json(rows.map(serializeBooking));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/bookings', requireRole('admin', 'office'), (req, res) => {
  try {
    const data = bookingBaseSchema.parse(req.body);

    // Ensure referenced entities exist
    if (!db.prepare('SELECT id FROM learners WHERE id = ?').get(data.learner_id)) {
      return res.status(404).json({ error: 'Learner not found' });
    }
    if (!db.prepare('SELECT id FROM instructors WHERE id = ?').get(data.instructor_id)) {
      return res.status(404).json({ error: 'Instructor not found' });
    }
    if (!db.prepare('SELECT id FROM vehicles WHERE id = ?').get(data.vehicle_id)) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    if (!db.prepare('SELECT id FROM courses WHERE id = ?').get(data.course_id)) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const duration = getCourseDuration(data.course_id);
    const endTime = calculateEndTime(data.scheduled_start_time, duration);

    const conflict = checkBookingConflict({
      instructor_id: data.instructor_id,
      vehicle_id: data.vehicle_id,
      scheduled_date: data.scheduled_date,
      scheduled_start_time: data.scheduled_start_time,
      scheduled_end_time: endTime,
    });
    if (conflict) {
      const resource = conflict.instructor_id === data.instructor_id ? 'Instructor' : 'Vehicle';
      return res.status(409).json({
        error: `Conflict detected: ${resource} is already booked (${conflict.scheduled_start_time}–${conflict.scheduled_end_time}) on ${data.scheduled_date}.`,
      });
    }

    const id = makeId('B');
    const timestamp = now();
    db.prepare(`
      INSERT INTO bookings (
        id, learner_id, instructor_id, vehicle_id, course_id, lesson_number,
        scheduled_date, scheduled_start_time, scheduled_end_time, status,
        is_extra_lesson, home_pickup, pickup_address, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?)
    `).run(
      id,
      data.learner_id,
      data.instructor_id,
      data.vehicle_id,
      data.course_id,
      data.lesson_number,
      data.scheduled_date,
      data.scheduled_start_time,
      endTime,
      data.is_extra_lesson ? 1 : 0,
      data.home_pickup ? 1 : 0,
      data.pickup_address || null,
      timestamp,
      timestamp
    );

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    res.status(201).json(serializeBooking(booking));
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json(formatZodError(err));
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/bookings/:id', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Booking not found' });

    const data = bookingUpdateSchema.parse(req.body);
    const nextDate = data.scheduled_date || existing.scheduled_date;
    const nextStart = data.scheduled_start_time || existing.scheduled_start_time;
    const nextCourseId = data.course_id || existing.course_id;
    const nextInstructorId = data.instructor_id || existing.instructor_id;
    const nextVehicleId = data.vehicle_id || existing.vehicle_id;
    const nextStatus = data.status || existing.status;

    if (
      data.scheduled_date ||
      data.scheduled_start_time ||
      data.course_id ||
      data.instructor_id ||
      data.vehicle_id ||
      data.status === 'scheduled'
    ) {
      const duration = getCourseDuration(nextCourseId);
      const nextEnd = calculateEndTime(nextStart, duration);

      if (nextStatus === 'scheduled') {
        const conflict = checkBookingConflict({
          instructor_id: nextInstructorId,
          vehicle_id: nextVehicleId,
          scheduled_date: nextDate,
          scheduled_start_time: nextStart,
          scheduled_end_time: nextEnd,
          exclude_id: req.params.id,
        });
        if (conflict) {
          const resource = conflict.instructor_id === nextInstructorId ? 'Instructor' : 'Vehicle';
          return res.status(409).json({
            error: `Conflict detected: ${resource} is already booked (${conflict.scheduled_start_time}–${conflict.scheduled_end_time}) on ${nextDate}.`,
          });
        }
      }
      data.scheduled_end_time = nextEnd;
    }

    const fields = [];
    const params = [];
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      fields.push(`${key} = ?`);
      if (typeof value === 'boolean') {
        params.push(value ? 1 : 0);
      } else if (key === 'pickup_address' && value === '') {
        params.push(null);
      } else {
        params.push(value);
      }
    }

    if (fields.length === 0) return res.json(serializeBooking(existing));

    fields.push('updated_at = ?');
    params.push(now(), req.params.id);
    db.prepare(`UPDATE bookings SET ${fields.join(', ')} WHERE id = ?`).run(...params);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    res.json(serializeBooking(updated));
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json(formatZodError(err));
    if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return res.status(400).json({ error: 'Referenced learner, instructor, vehicle, or course does not exist' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/bookings/:id/cancel', requireRole('admin', 'office'), (req, res) => {
  try {
    const { cancelled_by, cancellation_reason } = req.body || {};
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const lessonTime = new Date(`${booking.scheduled_date}T${booking.scheduled_start_time}`);
    const hoursBefore = Number(((lessonTime - new Date()) / (1000 * 60 * 60)).toFixed(1));
    const countsAsPaid = hoursBefore < 3 ? 1 : 0;

    db.prepare(`
      UPDATE bookings
      SET status = 'cancelled',
          cancelled_by = ?,
          cancellation_reason = ?,
          cancelled_within_hours = ?,
          counts_as_paid = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      cancelled_by || 'Office',
      cancellation_reason || 'Cancelled via dashboard',
      hoursBefore,
      countsAsPaid,
      now(),
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    res.json(serializeBooking(updated));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/bookings/:id', requireRole('admin', 'office'), (req, res) => {
  try {
    const result = db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Booking not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== INSTRUCTOR ENDPOINTS =====
app.get('/api/instructors', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const data = db.prepare('SELECT * FROM instructors ORDER BY full_name').all();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/instructors/:id/payout', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const ins = db.prepare('SELECT * FROM instructors WHERE id = ?').get(req.params.id);
    if (!ins) return res.status(404).json({ error: 'Instructor not found' });
    res.json({
      total_hours_taught: ins.total_hours_taught,
      hourly_rate: ins.hourly_rate,
      payout_amount: ins.total_hours_taught * ins.hourly_rate,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== VEHICLE ENDPOINTS =====
app.get('/api/vehicles', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM vehicles ORDER BY vehicle_number').all();
    res.json(rows.map(serializeVehicle));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/vehicles/:id/breakdown', requireRole('admin', 'office', 'instructor'), (req, res) => {
  try {
    const result = db
      .prepare("UPDATE vehicles SET status = 'broken_down', updated_at = ? WHERE id = ?")
      .run(now(), req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Vehicle not found' });
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
    res.json(serializeVehicle(vehicle));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== COURSES ENDPOINT =====
app.get('/api/courses', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM courses ORDER BY id').all();
    res.json(rows.map(serializeCourse));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== PAYMENT ENDPOINTS =====
app.get('/api/payments', requireRole('admin', 'office'), (req, res) => {
  try {
    const { learner_id } = req.query;
    let sql = 'SELECT * FROM payments WHERE 1=1';
    const params = [];
    if (learner_id) {
      sql += ' AND learner_id = ?';
      params.push(learner_id);
    }
    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    res.json({ data: rows.map(serializePayment), total: rows.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/payments/learner/:learner_id', requireRole('admin', 'office', 'learner', 'parent'), (req, res) => {
  try {
    if (
      (req.user.role === 'learner' || req.user.role === 'parent') &&
      req.user.learnerId !== req.params.learner_id
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const rows = db
      .prepare('SELECT * FROM payments WHERE learner_id = ? ORDER BY created_at DESC')
      .all(req.params.learner_id);
    res.json(rows.map(serializePayment));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/payments/dues', requireRole('admin', 'office'), (req, res) => {
  try {
    const rows = db
      .prepare(`
        SELECT p.*,
               l.full_name as learner_full_name,
               l.phone as learner_phone,
               c.name as course_name
        FROM payments p
        JOIN learners l ON p.learner_id = l.id
        JOIN courses c ON p.course_id = c.id
        WHERE p.status != 'paid'
        ORDER BY p.created_at
      `)
      .all();

    const data = rows.map(({ learner_full_name, learner_phone, course_name, ...p }) => ({
      ...serializePayment(p),
      full_name: learner_full_name,
      phone: learner_phone,
      learner: { id: p.learner_id, full_name: learner_full_name, phone: learner_phone },
      course: { id: p.course_id, name: course_name },
    }));

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payments', requireRole('admin', 'office'), (req, res) => {
  try {
    const data = paymentCreateSchema.parse(req.body);
    if (!db.prepare('SELECT id FROM learners WHERE id = ?').get(data.learner_id)) {
      return res.status(404).json({ error: 'Learner not found' });
    }
    if (!db.prepare('SELECT id FROM courses WHERE id = ?').get(data.course_id)) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const gstAmount = Math.round(data.amount_school_fee * GST_RATE);
    const totalAmount = data.amount_school_fee + data.amount_govt_fee + gstAmount;
    const amountPaid = data.is_half_payment ? Math.round(totalAmount / 2) : totalAmount;
    const amountDue = Math.max(0, totalAmount - amountPaid);
    const status = amountDue === 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'pending';
    const paymentDate =
      data.payment_date !== undefined
        ? data.payment_date || null
        : data.is_half_payment
        ? null
        : todayDate();

    const id = makeId('P');
    const timestamp = now();
    db.prepare(`
      INSERT INTO payments (
        id, learner_id, course_id, amount_school_fee, amount_govt_fee,
        gst_amount, total_amount, amount_paid, amount_due, payment_mode,
        is_half_payment, balance_due_before_test, status, payment_date,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.learner_id,
      data.course_id,
      data.amount_school_fee,
      data.amount_govt_fee,
      gstAmount,
      totalAmount,
      amountPaid,
      amountDue,
      data.payment_mode,
      data.is_half_payment ? 1 : 0,
      amountDue > 0 ? 1 : 0,
      status,
      paymentDate,
      timestamp,
      timestamp
    );

    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
    res.status(201).json(serializePayment(payment));
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json(formatZodError(err));
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/payments/:id', requireRole('admin', 'office'), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Payment not found' });

    const data = paymentUpdateSchema.parse(req.body);
    const amountPaid = data.amount_paid ?? existing.amount_paid;
    const amountDue = Math.max(0, existing.total_amount - amountPaid);
    const status =
      data.status ||
      (amountPaid >= existing.total_amount ? 'paid' : amountPaid > 0 ? 'partial' : 'pending');
    const paymentDate =
      data.payment_date !== undefined
        ? data.payment_date || null
        : status === 'paid' && !existing.payment_date
        ? todayDate()
        : existing.payment_date;

    db.prepare(`
      UPDATE payments
      SET amount_paid = ?,
          amount_due = ?,
          payment_mode = ?,
          is_half_payment = ?,
          balance_due_before_test = ?,
          status = ?,
          payment_date = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      amountPaid,
      amountDue,
      data.payment_mode ?? existing.payment_mode,
      data.is_half_payment !== undefined ? (data.is_half_payment ? 1 : 0) : existing.is_half_payment,
      data.balance_due_before_test !== undefined
        ? data.balance_due_before_test ? 1 : 0
        : amountDue > 0 ? 1 : 0,
      status,
      paymentDate,
      now(),
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
    res.json(serializePayment(updated));
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json(formatZodError(err));
    res.status(500).json({ error: err.message });
  }
});

// ===== DASHBOARD ENDPOINTS =====
app.get('/api/dashboard/summary', requireRole('admin', 'office'), (req, res) => {
  try {
    const enrolledLearners = db
      .prepare("SELECT COUNT(*) as count FROM learners WHERE status = 'enrolled'")
      .get().count;
    const totalRevenue = db
      .prepare('SELECT COALESCE(SUM(amount_paid), 0) as total FROM payments')
      .get().total;
    const pendingDues = db
      .prepare("SELECT COALESCE(SUM(amount_due), 0) as total FROM payments WHERE status != 'paid'")
      .get().total;
    const totalLearners = db.prepare('SELECT COUNT(*) as count FROM learners').get().count;
    const conversionRate = totalLearners > 0 ? (enrolledLearners / totalLearners) * 100 : 0;

    res.json({
      total_learners: enrolledLearners,
      total_revenue: totalRevenue,
      pending_dues: pendingDues,
      enquiries_converted: totalLearners,
      conversion_rate: Number(conversionRate.toFixed(1)),
      pass_rate: 78.5, // Static until licence_events module is added
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dashboard/income', requireRole('admin', 'office'), (req, res) => {
  try {
    // Scalar subqueries prevent JOIN multiplication between payments and bookings
    const data = db
      .prepare(`
        SELECT c.name as course_name,
               COALESCE((SELECT SUM(p.amount_paid) FROM payments p WHERE p.course_id = c.id), 0) as revenue,
               COALESCE((SELECT COUNT(*) FROM bookings b WHERE b.course_id = c.id AND b.status = 'completed'), 0) as lesson_count
        FROM courses c
        ORDER BY c.id
      `)
      .all();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dashboard/vehicle-costs', requireRole('admin', 'office'), (req, res) => {
  try {
    const data = db
      .prepare(`
        SELECT vehicle_number,
               vehicle_type,
               service_cost_total as service_cost,
               fuel_cost_total as fuel_cost,
               (service_cost_total + fuel_cost_total) as total_cost
        FROM vehicles
        ORDER BY vehicle_number
      `)
      .all();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== AUTH ROUTES =====
app.use('/api/auth', authRoutes);

// ===== PROGRESS & DRIVESENSE HELPERS =====
function safeJsonParse(value, fallback) {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializeProgress(row) {
  if (!row) return null;
  return {
    ...row,
    skills_practised: safeJsonParse(row.skills_practised, []),
    skill_ratings: safeJsonParse(row.skill_ratings, {}),
  };
}

// ===== PROGRESS LOG ENDPOINTS =====
app.post('/api/progress', requireRole('instructor', 'admin'), (req, res) => {
  try {
    const { booking_id, instructor_id, skills_practised, skill_ratings, instructor_notes, log_date } = req.body || {};
    if (!booking_id) return res.status(400).json({ error: 'booking_id is required' });

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking_id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const resolvedInstructorId = instructor_id || req.user.instructorId || booking.instructor_id;
    const id = makeId('PR');
    const timestamp = now();

    db.prepare(`
      INSERT INTO progress_logs (
        id, booking_id, instructor_id, skills_practised, skill_ratings,
        instructor_notes, log_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      booking_id,
      resolvedInstructorId,
      JSON.stringify(Array.isArray(skills_practised) ? skills_practised : []),
      JSON.stringify(skill_ratings && typeof skill_ratings === 'object' ? skill_ratings : {}),
      instructor_notes || '',
      log_date || todayDate(),
      timestamp
    );

    const created = db.prepare('SELECT * FROM progress_logs WHERE id = ?').get(id);
    res.status(201).json(serializeProgress(created));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/progress/learner/:learner_id', requireRole('admin', 'office', 'instructor', 'learner', 'parent'), (req, res) => {
  try {
    if (
      (req.user.role === 'learner' || req.user.role === 'parent') &&
      req.user.learnerId !== req.params.learner_id
    ) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const rows = db
      .prepare(`
        SELECT pl.*, b.scheduled_date, b.lesson_number
        FROM progress_logs pl
        JOIN bookings b ON pl.booking_id = b.id
        WHERE b.learner_id = ?
        ORDER BY b.scheduled_date DESC, pl.created_at DESC
      `)
      .all(req.params.learner_id);
    res.json(rows.map(serializeProgress));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/progress/lesson/:booking_id', requireRole('admin', 'office', 'instructor', 'learner', 'parent'), (req, res) => {
  try {
    if (req.user.role === 'learner' || req.user.role === 'parent') {
      const booking = db.prepare('SELECT learner_id FROM bookings WHERE id = ?').get(req.params.booking_id);
      if (booking && booking.learner_id !== req.user.learnerId) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }
    const row = db
      .prepare('SELECT * FROM progress_logs WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(req.params.booking_id);
    res.json(serializeProgress(row));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== DRIVESENSE SCORE ENDPOINT =====
app.post('/api/drivesense/score', requireRole('instructor', 'learner', 'admin'), (req, res) => {
  try {
    const body = req.body || {};
    const bookingId = body.bookingId || body.booking_id;
    const learnerId = body.learnerId || body.learner_id;
    const events = body.events;

    if (!bookingId) return res.status(400).json({ error: 'bookingId is required' });
    if (!Array.isArray(events) || events.length === 0) {
      return res.status(400).json({ error: 'No sensor data' });
    }

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    if (req.user.role === 'learner' && booking.learner_id !== req.user.learnerId) {
      return res.status(403).json({ error: 'Learners can only submit scores for their own bookings' });
    }

    const vehicle = db.prepare('SELECT vehicle_type FROM vehicles WHERE id = ?').get(booking.vehicle_id);
    const speedLimit = vehicle?.vehicle_type === 'scooter' ? 30 : 40;

    let harshBrake = 0;
    let suddenAccel = 0;
    let sharpTurn = 0;
    let speeding = 0;
    let maxAx = 0;
    let maxAy = 0;
    let maxGz = 0;
    let maxSpeed = 0;

    for (const e of events) {
      const ax = Number(e.ax ?? e.accel_x ?? 0);
      const ay = Number(e.ay ?? e.accel_y ?? 0);
      const gz = Number(e.gz ?? e.gyro_z ?? e.gyro_gamma ?? 0);
      const speed = Number(e.speed ?? 0);

      maxAx = Math.max(maxAx, Math.abs(ax));
      maxAy = Math.max(maxAy, Math.abs(ay));
      maxGz = Math.max(maxGz, Math.abs(gz));
      maxSpeed = Math.max(maxSpeed, speed);

      // Thresholds (m/s², deg/s, km/h)
      if (ay < -5) harshBrake += 1;
      if (ay > 4) suddenAccel += 1;
      if (Math.abs(gz) > 150) sharpTurn += 1;
      if (speed > speedLimit) speeding += 1;
    }

    // Scoring: base 100, -5 per incident, clamped to [0, 100]
    const clamp = (n) => Math.max(0, Math.min(100, n));
    const braking = clamp(100 - harshBrake * 5);
    const clutch = clamp(100 - suddenAccel * 5);
    const steering = clamp(100 - sharpTurn * 5);
    const speedScore = clamp(100 - speeding * 5);
    const overall = clamp(Math.round((braking + clutch + steering + speedScore) / 4));

    const scoreId = makeId('DS');
    const resolvedLearnerId = learnerId || booking.learner_id || req.user.learnerId;

    const saveTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO drivesense_scores (
          id, booking_id, learner_id, overall_score, clutch_score, braking_score,
          steering_score, speed_score, harsh_braking_count, sudden_acceleration_count,
          sharp_turn_count, speeding_incidents, score_date, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now'), datetime('now'))
      `).run(
        scoreId,
        bookingId,
        resolvedLearnerId,
        overall,
        clutch,
        braking,
        steering,
        speedScore,
        harshBrake,
        suddenAccel,
        sharpTurn,
        speeding
      );

      db.prepare("UPDATE bookings SET status = 'completed', updated_at = ? WHERE id = ?").run(
        now(),
        bookingId
      );
    });
    saveTx();

    const created = db.prepare('SELECT * FROM drivesense_scores WHERE id = ?').get(scoreId);
    res.status(201).json({
      ...created,
      scoreId,
      overall,
      speedLimit,
      breakdown: { clutch, braking, steering, speed: speedScore },
      incidents: { harshBrake, suddenAccel, sharpTurn, speeding },
      peaks: {
        maxAx: Number(maxAx.toFixed(2)),
        maxAy: Number(maxAy.toFixed(2)),
        maxGz: Number(maxGz.toFixed(2)),
        maxSpeed: Number(maxSpeed.toFixed(1)),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== ROLE-SPECIFIC AGGREGATE ENDPOINTS =====

// Admin Dashboard
app.get('/api/admin/dashboard', requireRole('admin'), (req, res) => {
  try {
    const enrolledLearners = db
      .prepare("SELECT COUNT(*) as c FROM learners WHERE status = 'enrolled'")
      .get().c;
    const totalLearners = db.prepare('SELECT COUNT(*) as c FROM learners').get().c;
    const conversionRate = totalLearners > 0 ? Number(((enrolledLearners / totalLearners) * 100).toFixed(1)) : 0;

    const summary = {
      total_learners: enrolledLearners,
      total_revenue: db.prepare('SELECT COALESCE(SUM(amount_paid), 0) as t FROM payments').get().t,
      pending_dues: db.prepare("SELECT COALESCE(SUM(amount_due), 0) as t FROM payments WHERE status != 'paid'").get().t,
      pass_rate: 78.5,
      conversion_rate: conversionRate,
    };

    const income = db
      .prepare(`
        SELECT c.name as course_name,
               COALESCE((SELECT SUM(p.amount_paid) FROM payments p WHERE p.course_id = c.id), 0) as revenue,
               COALESCE((SELECT COUNT(*) FROM bookings b WHERE b.course_id = c.id AND b.status = 'completed'), 0) as lesson_count
        FROM courses c
        ORDER BY c.id
      `)
      .all();

    const vehicleCosts = db
      .prepare(`
        SELECT vehicle_number,
               vehicle_type,
               service_cost_total as service_cost,
               fuel_cost_total as fuel_cost,
               (service_cost_total + fuel_cost_total) as total_cost
        FROM vehicles
        ORDER BY total_cost DESC
      `)
      .all();

    const dues = db
      .prepare(`
        SELECT p.*, l.full_name, l.phone, c.name as course_name
        FROM payments p
        JOIN learners l ON p.learner_id = l.id
        JOIN courses c ON p.course_id = c.id
        WHERE p.status != 'paid'
        ORDER BY p.amount_due DESC
        LIMIT 10
      `)
      .all()
      .map(serializePayment);

    const upcomingTests = db
      .prepare(`
        SELECT l.id, l.full_name, l.phone, le.event_date, le.notes
        FROM learners l
        JOIN licence_events le ON l.id = le.learner_id
        WHERE le.event_type = 'rto_test_booked'
          AND le.event_date >= date('now')
          AND le.event_date <= date('now', '+7 days')
        ORDER BY le.event_date
      `)
      .all();

    const expiringLicences = db
      .prepare(`
        SELECT * FROM learners
        WHERE has_learners_licence = 1
          AND learners_licence_expiry_date IS NOT NULL
          AND learners_licence_expiry_date <= date('now', '+30 days')
          AND learners_licence_expiry_date >= date('now')
        ORDER BY learners_licence_expiry_date
      `)
      .all()
      .map(serializeLearner);

    const vehicleAlerts = db
      .prepare(`
        SELECT * FROM vehicles
        WHERE (insurance_expiry_date IS NOT NULL AND insurance_expiry_date <= date('now', '+14 days'))
           OR (next_service_due_date IS NOT NULL AND next_service_due_date <= date('now', '+14 days'))
           OR status IN ('maintenance', 'broken_down')
        ORDER BY status DESC, next_service_due_date
      `)
      .all()
      .map(serializeVehicle);

    res.json({ summary, income, vehicleCosts, dues, upcomingTests, expiringLicences, vehicleAlerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Office Dashboard
app.get('/api/office/today', requireRole('office', 'admin'), (req, res) => {
  try {
    const today = todayDate();
    const bookings = db
      .prepare(`
        SELECT b.*,
               l.full_name as learner_name,
               l.phone as learner_phone,
               i.full_name as instructor_name,
               v.vehicle_number,
               v.vehicle_type,
               c.name as course_name
        FROM bookings b
        JOIN learners l ON b.learner_id = l.id
        JOIN instructors i ON b.instructor_id = i.id
        JOIN vehicles v ON b.vehicle_id = v.id
        JOIN courses c ON b.course_id = c.id
        WHERE b.scheduled_date = ?
        ORDER BY b.scheduled_start_time
      `)
      .all(today)
      .map(serializeBooking);

    const stats = {
      total_today: bookings.length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      pending: bookings.filter((b) => b.status === 'scheduled').length,
      instructors_on_duty: db
        .prepare("SELECT COUNT(*) as c FROM instructors WHERE status = 'active'")
        .get().c,
    };

    res.json({ stats, bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Instructor Dashboard
app.get('/api/instructor/today', requireRole('instructor', 'admin'), (req, res) => {
  try {
    const today = todayDate();
    const instructorId =
      req.user.role === 'admin'
        ? req.query.instructor_id || 'I001'
        : req.user.instructorId || 'I001';
    const instructor = db.prepare('SELECT * FROM instructors WHERE id = ?').get(instructorId);

    const bookings = db
      .prepare(`
        SELECT b.*,
               l.full_name as learner_name,
               l.phone as learner_phone,
               v.vehicle_number,
               v.vehicle_type,
               c.name as course_name,
               (SELECT ds.overall_score FROM drivesense_scores ds WHERE ds.booking_id = b.id ORDER BY ds.created_at DESC LIMIT 1) as drivesense_score
        FROM bookings b
        JOIN learners l ON b.learner_id = l.id
        JOIN vehicles v ON b.vehicle_id = v.id
        JOIN courses c ON b.course_id = c.id
        WHERE b.instructor_id = ? AND b.scheduled_date = ?
        ORDER BY b.scheduled_start_time
      `)
      .all(instructorId, today)
      .map(serializeBooking);

    const upcomingBookings = db
      .prepare(`
        SELECT b.*,
               l.full_name as learner_name,
               l.phone as learner_phone,
               v.vehicle_number,
               v.vehicle_type,
               c.name as course_name,
               (SELECT ds.overall_score FROM drivesense_scores ds WHERE ds.booking_id = b.id ORDER BY ds.created_at DESC LIMIT 1) as drivesense_score
        FROM bookings b
        JOIN learners l ON b.learner_id = l.id
        JOIN vehicles v ON b.vehicle_id = v.id
        JOIN courses c ON b.course_id = c.id
        WHERE b.instructor_id = ? AND b.scheduled_date > ? AND b.status IN ('scheduled', 'rescheduled')
        ORDER BY b.scheduled_date, b.scheduled_start_time
        LIMIT 20
      `)
      .all(instructorId, today)
      .map(serializeBooking);

    const drivesenseScores = db
      .prepare(`
        SELECT ds.*,
               l.full_name as learner_name,
               b.lesson_number,
               c.name as course_name
        FROM drivesense_scores ds
        JOIN bookings b ON ds.booking_id = b.id
        JOIN learners l ON ds.learner_id = l.id
        JOIN courses c ON b.course_id = c.id
        WHERE b.instructor_id = ?
        ORDER BY ds.score_date DESC, ds.created_at DESC
        LIMIT 8
      `)
      .all(instructorId);

    const hoursToday = bookings.reduce((sum, b) => {
      const [sh, sm] = b.scheduled_start_time.split(':').map(Number);
      const [eh, em] = b.scheduled_end_time.split(':').map(Number);
      return sum + (eh * 60 + em - sh * 60 - sm) / 60;
    }, 0);

    const stats = {
      total_today: bookings.length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      in_progress: bookings.filter((b) => b.status === 'scheduled').length,
      hours_today: Number(hoursToday.toFixed(1)),
      upcoming_count: upcomingBookings.length,
    };

    res.json({ instructor, stats, bookings, upcomingBookings, drivesenseScores });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper to build learner progress bundle (shared by learner & parent endpoints)
function getLearnerBundle(learnerId) {
  const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(learnerId);
  if (!learner) return null;

  const bookings = db
    .prepare(`
      SELECT b.*,
             i.full_name as instructor_name,
             v.vehicle_number,
             v.vehicle_type,
             c.name as course_name
      FROM bookings b
      JOIN instructors i ON b.instructor_id = i.id
      JOIN vehicles v ON b.vehicle_id = v.id
      JOIN courses c ON b.course_id = c.id
      WHERE b.learner_id = ?
      ORDER BY b.scheduled_date, b.scheduled_start_time
    `)
    .all(learnerId)
    .map(serializeBooking);

  const payments = db
    .prepare('SELECT * FROM payments WHERE learner_id = ? ORDER BY created_at DESC')
    .all(learnerId)
    .map(serializePayment);

  const progress = db
    .prepare(`
      SELECT pl.*, b.scheduled_date, b.lesson_number
      FROM progress_logs pl
      JOIN bookings b ON pl.booking_id = b.id
      WHERE b.learner_id = ?
      ORDER BY b.scheduled_date DESC, pl.created_at DESC
    `)
    .all(learnerId)
    .map(serializeProgress);

  const drivesense = db
    .prepare('SELECT * FROM drivesense_scores WHERE learner_id = ? ORDER BY score_date DESC, created_at DESC LIMIT 5')
    .all(learnerId);

  const quizzes = db
    .prepare('SELECT * FROM quiz_records WHERE learner_id = ? ORDER BY quiz_date DESC, created_at DESC LIMIT 5')
    .all(learnerId);

  const licenceEvents = db
    .prepare('SELECT * FROM licence_events WHERE learner_id = ? ORDER BY event_date DESC')
    .all(learnerId);

  const course = learner.enrolled_course_id
    ? serializeCourse(db.prepare('SELECT * FROM courses WHERE id = ?').get(learner.enrolled_course_id))
    : null;

  const completedLessons = bookings.filter((b) => b.status === 'completed').length;
  const progressPercent = course?.lessons
    ? Math.min(100, Math.round((completedLessons / course.lessons) * 100))
    : 0;

  const currentNow = new Date();
  const nextLesson =
    bookings.find(
      (b) => b.status === 'scheduled' && new Date(`${b.scheduled_date}T${b.scheduled_start_time}`) >= currentNow
    ) ||
    bookings.find((b) => b.status === 'scheduled') ||
    null;

  const latestLesson =
    [...bookings].reverse().find((b) => b.status === 'completed') || null;

  return {
    learner: serializeLearner(learner),
    nextLesson,
    latestLesson,
    completedLessons,
    progressPercent,
    course,
    bookings,
    payments,
    progress,
    drivesense,
    quizzes,
    licenceEvents,
  };
}

// Learner Dashboard
app.get('/api/learner/me', requireRole('learner', 'instructor', 'admin'), (req, res) => {
  try {
    const learnerId = req.user.learnerId || 'L001';
    const bundle = getLearnerBundle(learnerId);
    if (!bundle) return res.status(404).json({ error: 'Learner not found' });
    res.json(bundle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Parent Dashboard
app.get('/api/parent/:learnerId', requireRole('parent', 'admin'), (req, res) => {
  try {
    const { learnerId } = req.params;
    if (req.user.role === 'parent' && req.user.learnerId && req.user.learnerId !== learnerId) {
      return res.status(403).json({ error: 'Parents can only view their linked learner' });
    }
    const bundle = getLearnerBundle(learnerId);
    if (!bundle) return res.status(404).json({ error: 'Learner not found' });
    res.json(bundle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== QUIZ ENDPOINTS =====
app.get(
  '/api/quiz/questions',
  requireRole('learner', 'parent', 'admin', 'office', 'instructor'),
  (req, res) => {
    try {
      const count = Math.max(1, Math.min(20, parseInt(req.query.count, 10) || 5));
      const rows = db
        .prepare('SELECT * FROM quiz_questions ORDER BY RANDOM() LIMIT ?')
        .all(count);
      const questions = rows.map((q) => ({
        ...q,
        options: safeJsonParse(q.options, []),
      }));
      res.json(questions);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

app.post('/api/quiz/submit', requireRole('learner'), (req, res) => {
  try {
    const { answers } = req.body || {};
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: 'answers array is required and cannot be empty' });
    }

    const questionIds = answers.map((a) => a.questionId);
    const placeholders = questionIds.map(() => '?').join(',');
    const questions = db
      .prepare(`SELECT * FROM quiz_questions WHERE id IN (${placeholders})`)
      .all(...questionIds);

    let correct = 0;
    const results = answers.map((a) => {
      const q = questions.find((item) => item.id === Number(a.questionId));
      const isCorrect = Boolean(q && q.correct_answer === a.selectedOption);
      if (isCorrect) correct += 1;
      return {
        questionId: a.questionId,
        selected: a.selectedOption,
        correct: isCorrect,
        correctAnswer: q?.correct_answer ?? null,
      };
    });

    const learnerId = req.user.learnerId;
    const score = Math.round((correct / answers.length) * 100);
    const quizId = makeId('QZ');

    db.prepare(
      `INSERT INTO quiz_records (id, learner_id, quiz_date, questions_correct, total_questions, score_percentage, created_at)
       VALUES (?, ?, date('now'), ?, ?, ?, datetime('now'))`
    ).run(quizId, learnerId, correct, answers.length, score);

    // Check readiness: 3+ quizzes with avg >= 75%
    const recent = db
      .prepare(
        'SELECT score_percentage FROM quiz_records WHERE learner_id = ? ORDER BY quiz_date DESC, created_at DESC LIMIT 5'
      )
      .all(learnerId);
    const avg = recent.reduce((s, r) => s + r.score_percentage, 0) / (recent.length || 1);
    const ready = recent.length >= 3 && avg >= 75;

    res.json({
      quizId,
      score,
      correct,
      total: answers.length,
      results,
      readyForTest: ready,
      avgScore: Math.round(avg),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Express 5 does not allow `:learnerId?`; register both paths explicitly
app.get(
  ['/api/quiz/history', '/api/quiz/history/:learnerId'],
  requireRole('learner', 'parent', 'instructor', 'admin', 'office'),
  (req, res) => {
    try {
      const learnerId = req.params.learnerId || req.user.learnerId;
      if (!learnerId) {
        return res.status(400).json({ error: 'learnerId is required' });
      }
      if (
        (req.user.role === 'learner' || req.user.role === 'parent') &&
        req.user.learnerId &&
        req.user.learnerId !== learnerId
      ) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      const history = db
        .prepare(
          'SELECT * FROM quiz_records WHERE learner_id = ? ORDER BY quiz_date DESC, created_at DESC LIMIT 10'
        )
        .all(learnerId);
      res.json(history);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ===== TRAFFIC FINES =====
app.post('/api/fines', requireRole('admin', 'office'), (req, res) => {
  try {
    const { vehicle_id, fine_date, fine_time, fine_amount, fine_reason } = req.body || {};
    if (!vehicle_id || !fine_date || !fine_time || fine_amount === undefined || fine_amount === '') {
      return res.status(400).json({ error: 'vehicle_id, fine_date, fine_time, and fine_amount are required' });
    }
    const parsedAmount = Number(fine_amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'fine_amount must be a positive number' });
    }
    if (!db.prepare('SELECT id FROM vehicles WHERE id = ?').get(vehicle_id)) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    const booking = db
      .prepare(
        `SELECT * FROM bookings
         WHERE vehicle_id = ?
           AND scheduled_date = ?
           AND scheduled_start_time <= ?
           AND scheduled_end_time >= ?
           AND status IN ('scheduled', 'completed')
         LIMIT 1`
      )
      .get(vehicle_id, fine_date, fine_time, fine_time);

    const fineId = makeId('FN');
    const attributedAuto = booking ? 1 : 0;

    db.prepare(
      `INSERT INTO fines (id, vehicle_id, learner_id, fine_amount, fine_reason, fine_date, fine_time, status, attributed_auto, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, datetime('now'))`
    ).run(
      fineId,
      vehicle_id,
      booking?.learner_id || null,
      parsedAmount,
      fine_reason || 'Traffic violation',
      fine_date,
      fine_time,
      attributedAuto
    );

    const created = db
      .prepare(
        `SELECT f.*, v.vehicle_number, l.full_name as learner_name
         FROM fines f
         JOIN vehicles v ON f.vehicle_id = v.id
         LEFT JOIN learners l ON f.learner_id = l.id
         WHERE f.id = ?`
      )
      .get(fineId);

    res.status(201).json({ ...created, fineId, attributed: Boolean(booking), learnerId: booking?.learner_id || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/fines', requireRole('admin', 'office', 'instructor', 'learner', 'parent'), (req, res) => {
  try {
    let sql = `
      SELECT f.*, v.vehicle_number, l.full_name as learner_name
      FROM fines f
      JOIN vehicles v ON f.vehicle_id = v.id
      LEFT JOIN learners l ON f.learner_id = l.id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role === 'learner' || req.user.role === 'parent') {
      sql += ' AND f.learner_id = ?';
      params.push(req.user.learnerId || null);
    } else if (req.user.role === 'instructor') {
      sql += ' AND f.learner_id IN (SELECT learner_id FROM bookings WHERE instructor_id = ?)';
      params.push(req.user.instructorId || null);
    }
    sql += ' ORDER BY f.fine_date DESC, f.fine_time DESC';
    const data = db.prepare(sql).all(...params).map((f) => ({
      ...f,
      attributed_auto: Boolean(f.attributed_auto),
    }));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/fines/:id/pay', requireRole('admin', 'office', 'learner'), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM fines WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Fine not found' });
    if (req.user.role === 'learner' && existing.learner_id !== req.user.learnerId) {
      return res.status(403).json({ error: 'Not authorized to pay this fine' });
    }
    db.prepare("UPDATE fines SET status = 'paid', paid_date = date('now') WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: now() }));

// ===== 404 =====
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// ===== ERROR HANDLER =====
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`FirstGear Drive API running on http://0.0.0.0:${PORT}`);
  console.log(`Health check: http://0.0.0.0:${PORT}/api/health`);
});
