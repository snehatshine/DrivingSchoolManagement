const path = require('path');
const Database = require('./db');

const DB_PATH = path.join(__dirname, 'firstgear.db');

// Produce local YYYY-MM-DD relative to today so the demo calendar matches the user's clock
const dateOffset = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function createSchema(db) {
  db.pragma('foreign_keys = ON');
  db.exec(`
    -- Learners
    CREATE TABLE IF NOT EXISTS learners (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT,
      age INTEGER NOT NULL,
      address TEXT NOT NULL,
      id_proof_path TEXT,
      address_proof_path TEXT,
      photo_path TEXT,
      has_learners_licence INTEGER DEFAULT 0,
      learners_licence_number TEXT,
      learners_licence_issue_date TEXT,
      learners_licence_expiry_date TEXT,
      preferred_vehicle_type TEXT CHECK (preferred_vehicle_type IN ('two_wheeler', 'car')) NOT NULL,
      wants_home_pickup INTEGER DEFAULT 0,
      wants_woman_instructor INTEGER DEFAULT 0,
      enrolled_course_id INTEGER,
      status TEXT CHECK (status IN ('enquiry', 'trial', 'enrolled', 'completed', 'dropped')) DEFAULT 'enquiry',
      enrolment_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (enrolled_course_id) REFERENCES courses(id)
    );

    -- Instructors
    CREATE TABLE IF NOT EXISTS instructors (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      gender TEXT CHECK (gender IN ('male', 'female')) NOT NULL,
      shift TEXT CHECK (shift IN ('morning', 'evening', 'full_day')) NOT NULL,
      shift_start TEXT NOT NULL,
      shift_end TEXT NOT NULL,
      hourly_rate INTEGER NOT NULL,
      status TEXT CHECK (status IN ('active', 'on_leave', 'inactive')) DEFAULT 'active',
      total_hours_taught REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Vehicles
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      vehicle_number TEXT NOT NULL UNIQUE,
      vehicle_type TEXT CHECK (vehicle_type IN ('car', 'scooter')) NOT NULL,
      is_dual_control INTEGER DEFAULT 0,
      status TEXT CHECK (status IN ('available', 'in_use', 'maintenance', 'broken_down')) DEFAULT 'available',
      insurance_number TEXT,
      insurance_expiry_date TEXT,
      fitness_expiry_date TEXT,
      permit_expiry_date TEXT,
      next_service_due_date TEXT,
      service_cost_total REAL DEFAULT 0,
      fuel_cost_total REAL DEFAULT 0,
      assigned_instructor_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (assigned_instructor_id) REFERENCES instructors(id) ON DELETE SET NULL
    );

    -- Courses (reference table)
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      lessons INTEGER NOT NULL,
      duration INTEGER NOT NULL,
      has_theory INTEGER DEFAULT 0,
      has_simulator INTEGER DEFAULT 0,
      simulator_sessions INTEGER DEFAULT 0,
      includes_rto INTEGER DEFAULT 0,
      extra_rate INTEGER DEFAULT 450
    );

    -- Bookings
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      learner_id TEXT NOT NULL,
      instructor_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL,
      course_id INTEGER NOT NULL,
      lesson_number INTEGER NOT NULL,
      scheduled_date TEXT NOT NULL,
      scheduled_start_time TEXT NOT NULL,
      scheduled_end_time TEXT NOT NULL,
      status TEXT CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled', 'no_show')) DEFAULT 'scheduled',
      cancelled_by TEXT,
      cancellation_reason TEXT,
      cancelled_within_hours REAL,
      counts_as_paid INTEGER DEFAULT 1,
      is_extra_lesson INTEGER DEFAULT 0,
      home_pickup INTEGER DEFAULT 0,
      pickup_address TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE,
      FOREIGN KEY (instructor_id) REFERENCES instructors(id),
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
      FOREIGN KEY (course_id) REFERENCES courses(id)
    );

    -- Payments
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      learner_id TEXT NOT NULL,
      course_id INTEGER NOT NULL,
      amount_school_fee REAL NOT NULL,
      amount_govt_fee REAL DEFAULT 0,
      gst_amount REAL NOT NULL,
      total_amount REAL NOT NULL,
      amount_paid REAL DEFAULT 0,
      amount_due REAL NOT NULL,
      payment_mode TEXT CHECK (payment_mode IN ('cash', 'card', 'upi', 'mixed')) NOT NULL,
      is_half_payment INTEGER DEFAULT 1,
      balance_due_before_test INTEGER DEFAULT 0,
      status TEXT CHECK (status IN ('pending', 'partial', 'paid', 'overdue')) DEFAULT 'pending',
      payment_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id)
    );

    -- Progress Logs
    CREATE TABLE IF NOT EXISTS progress_logs (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      instructor_id TEXT NOT NULL,
      skills_practised TEXT, -- JSON array
      skill_ratings TEXT,    -- JSON object
      instructor_notes TEXT,
      log_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (instructor_id) REFERENCES instructors(id)
    );

    -- DriveSense Scores
    CREATE TABLE IF NOT EXISTS drivesense_scores (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      learner_id TEXT NOT NULL,
      overall_score INTEGER,
      clutch_score INTEGER,
      braking_score INTEGER,
      steering_score INTEGER,
      speed_score INTEGER,
      harsh_braking_count INTEGER DEFAULT 0,
      sudden_acceleration_count INTEGER DEFAULT 0,
      sharp_turn_count INTEGER DEFAULT 0,
      speeding_incidents INTEGER DEFAULT 0,
      score_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE
    );

    -- Quiz Questions
    CREATE TABLE IF NOT EXISTS quiz_questions (
      id INTEGER PRIMARY KEY,
      question TEXT NOT NULL,
      options TEXT NOT NULL, -- JSON array of 4 strings
      correct_answer TEXT NOT NULL,
      sign_id INTEGER,
      image_path TEXT
    );

    -- Quiz Records
    CREATE TABLE IF NOT EXISTS quiz_records (
      id TEXT PRIMARY KEY,
      learner_id TEXT NOT NULL,
      quiz_date TEXT,
      questions_correct INTEGER,
      total_questions INTEGER,
      score_percentage REAL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE
    );

    -- Licence Events
    CREATE TABLE IF NOT EXISTS licence_events (
      id TEXT PRIMARY KEY,
      learner_id TEXT NOT NULL,
      event_type TEXT, -- 'learners_licence_issued', 'rto_test_booked', 'rto_test_passed', 'rto_test_failed', 're_test_booked'
      event_date TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE
    );

    -- Traffic Fines
    CREATE TABLE IF NOT EXISTS fines (
      id TEXT PRIMARY KEY,
      vehicle_id TEXT NOT NULL,
      learner_id TEXT,
      fine_amount REAL NOT NULL,
      fine_reason TEXT,
      fine_date TEXT NOT NULL,
      fine_time TEXT NOT NULL,
      status TEXT DEFAULT 'pending', -- 'pending', 'paid'
      attributed_auto INTEGER DEFAULT 0,
      paid_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE SET NULL
    );

    -- Users (Auth accounts for all roles including auto-created learners & parents)
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT CHECK (role IN ('admin', 'office', 'instructor', 'learner', 'parent')) NOT NULL,
      learner_id TEXT,
      instructor_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE,
      FOREIGN KEY (instructor_id) REFERENCES instructors(id) ON DELETE SET NULL
    );

    -- Indexes for common queries
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_instructor ON bookings(instructor_id, scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_vehicle ON bookings(vehicle_id, scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_learners_status ON learners(status);
    CREATE INDEX IF NOT EXISTS idx_payments_learner ON payments(learner_id);
    CREATE INDEX IF NOT EXISTS idx_progress_booking ON progress_logs(booking_id);
    CREATE INDEX IF NOT EXISTS idx_drivesense_learner ON drivesense_scores(learner_id);
    CREATE INDEX IF NOT EXISTS idx_quizzes_learner ON quiz_records(learner_id);
    CREATE INDEX IF NOT EXISTS idx_licence_events_learner ON licence_events(learner_id);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);
}

function seedCourses(db) {
  const courses = [
    { id: 1, name: 'Two-Wheeler', price: 3500, lessons: 10, duration: 30, has_theory: 0, has_simulator: 0, simulator_sessions: 0, includes_rto: 0, extra_rate: 450 },
    { id: 2, name: 'Car Learner', price: 7500, lessons: 20, duration: 45, has_theory: 1, has_simulator: 1, simulator_sessions: 4, includes_rto: 0, extra_rate: 450 },
    { id: 3, name: 'Car + Licence', price: 10500, lessons: 20, duration: 45, has_theory: 1, has_simulator: 1, simulator_sessions: 4, includes_rto: 1, extra_rate: 450 },
    { id: 4, name: 'Refresher', price: 700, lessons: 1, duration: 60, has_theory: 0, has_simulator: 0, simulator_sessions: 0, includes_rto: 0, extra_rate: 450 },
  ];

  const insertCourse = db.prepare(
    'INSERT OR IGNORE INTO courses (id, name, price, lessons, duration, has_theory, has_simulator, simulator_sessions, includes_rto, extra_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const c of courses) {
    insertCourse.run(
      c.id,
      c.name,
      c.price,
      c.lessons,
      c.duration,
      c.has_theory,
      c.has_simulator,
      c.simulator_sessions,
      c.includes_rto,
      c.extra_rate
    );
  }
}

function seedDemoData(db) {
  const now = new Date().toISOString();

  // Matches frontend/src/services/mockData.js exactly
  const learners = [
    { id: 'L001', full_name: 'Aarav Patil', phone: '9876543210', email: 'aarav@example.com', age: 18, address: '12 FC Road, Shivajinagar, Pune', has_learners_licence: 0, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: 1, wants_woman_instructor: 0, status: 'enrolled', enrolled_course_id: 1, enrolment_date: dateOffset(-18), created_at: now, updated_at: now },
    { id: 'L002', full_name: 'Priya Sharma', phone: '9876543211', email: 'priya@example.com', age: 26, address: '45 Koregaon Park, Pune', has_learners_licence: 1, learners_licence_number: 'MH1220260001234', learners_licence_issue_date: dateOffset(-35), learners_licence_expiry_date: dateOffset(145), preferred_vehicle_type: 'car', wants_home_pickup: 0, wants_woman_instructor: 1, status: 'enrolled', enrolled_course_id: 2, enrolment_date: dateOffset(-29), created_at: now, updated_at: now },
    { id: 'L003', full_name: 'Rohan Deshmukh', phone: '9876543212', email: 'rohan@example.com', age: 22, address: '8 Baner Road, Pune', has_learners_licence: 1, learners_licence_number: 'MH1220260002345', learners_licence_issue_date: dateOffset(-60), learners_licence_expiry_date: dateOffset(120), preferred_vehicle_type: 'car', wants_home_pickup: 1, wants_woman_instructor: 0, status: 'enrolled', enrolled_course_id: 3, enrolment_date: dateOffset(-50), created_at: now, updated_at: now },
    { id: 'L004', full_name: 'Sneha Kulkarni', phone: '9876543213', email: 'sneha@example.com', age: 19, address: '22 Kothrud, Pune', has_learners_licence: 0, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: 0, wants_woman_instructor: 1, status: 'trial', enrolled_course_id: null, enrolment_date: null, created_at: now, updated_at: now },
    { id: 'L005', full_name: 'Siddharth Joshi', phone: '9876543214', email: 'siddharth@example.com', age: 31, address: '14 Aundh, Pune', has_learners_licence: 1, learners_licence_number: 'MH1220250008912', learners_licence_issue_date: dateOffset(-155), learners_licence_expiry_date: dateOffset(25), preferred_vehicle_type: 'car', wants_home_pickup: 1, wants_woman_instructor: 0, status: 'enrolled', enrolled_course_id: 4, enrolment_date: dateOffset(-5), created_at: now, updated_at: now },
    { id: 'L006', full_name: 'Meera Nair', phone: '9876543215', email: 'meera@example.com', age: 24, address: '7 Viman Nagar, Pune', has_learners_licence: 0, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null, preferred_vehicle_type: 'car', wants_home_pickup: 1, wants_woman_instructor: 1, status: 'enquiry', enrolled_course_id: null, enrolment_date: null, created_at: now, updated_at: now },
  ];

  const instructors = [
    { id: 'I001', full_name: 'Rajesh Kadam', phone: '9876543220', gender: 'male', shift: 'morning', shift_start: '06:00', shift_end: '14:00', hourly_rate: 300, status: 'active', total_hours_taught: 45.5, created_at: now, updated_at: now },
    { id: 'I002', full_name: 'Snehal Deshmukh', phone: '9876543221', gender: 'female', shift: 'evening', shift_start: '14:00', shift_end: '20:00', hourly_rate: 300, status: 'active', total_hours_taught: 38.0, created_at: now, updated_at: now },
    { id: 'I003', full_name: 'Amit Joshi', phone: '9876543222', gender: 'male', shift: 'full_day', shift_start: '06:00', shift_end: '20:00', hourly_rate: 350, status: 'on_leave', total_hours_taught: 52.5, created_at: now, updated_at: now },
    { id: 'I004', full_name: 'Kavya Iyer', phone: '9876543223', gender: 'female', shift: 'morning', shift_start: '06:00', shift_end: '14:00', hourly_rate: 320, status: 'active', total_hours_taught: 41.0, created_at: now, updated_at: now },
  ];

  const vehicles = [
    { id: 'V001', vehicle_number: 'MH-12-AB-1234', vehicle_type: 'car', is_dual_control: 1, status: 'available', insurance_number: 'INS2025001', insurance_expiry_date: '2027-03-15', fitness_expiry_date: '2027-06-20', permit_expiry_date: '2027-05-10', next_service_due_date: '2027-02-15', service_cost_total: 12500, fuel_cost_total: 8200, assigned_instructor_id: 'I001', created_at: now, updated_at: now },
    { id: 'V002', vehicle_number: 'MH-12-CD-5678', vehicle_type: 'car', is_dual_control: 1, status: 'available', insurance_number: 'INS2025002', insurance_expiry_date: '2027-04-20', fitness_expiry_date: '2027-07-15', permit_expiry_date: '2027-06-30', next_service_due_date: '2027-03-01', service_cost_total: 9800, fuel_cost_total: 7600, assigned_instructor_id: 'I002', created_at: now, updated_at: now },
    { id: 'V003', vehicle_number: 'MH-12-EF-9012', vehicle_type: 'car', is_dual_control: 1, status: 'maintenance', insurance_number: 'INS2025003', insurance_expiry_date: '2027-02-28', fitness_expiry_date: '2027-05-10', permit_expiry_date: '2027-04-15', next_service_due_date: '2027-01-20', service_cost_total: 15200, fuel_cost_total: 9100, assigned_instructor_id: null, created_at: now, updated_at: now },
    { id: 'V004', vehicle_number: 'MH-12-GH-3456', vehicle_type: 'scooter', is_dual_control: 0, status: 'available', insurance_number: 'INS2025004', insurance_expiry_date: '2027-01-15', fitness_expiry_date: '2027-04-30', permit_expiry_date: '2027-03-20', next_service_due_date: '2027-02-28', service_cost_total: 3200, fuel_cost_total: 1800, assigned_instructor_id: 'I004', created_at: now, updated_at: now },
    { id: 'V005', vehicle_number: 'MH-12-IJ-7890', vehicle_type: 'scooter', is_dual_control: 0, status: 'broken_down', insurance_number: 'INS2025005', insurance_expiry_date: '2026-12-30', fitness_expiry_date: '2027-03-15', permit_expiry_date: '2027-02-28', next_service_due_date: '2027-01-15', service_cost_total: 4500, fuel_cost_total: 2100, assigned_instructor_id: null, created_at: now, updated_at: now },
  ];

  const bookings = [
    { id: 'B001', learner_id: 'L001', instructor_id: 'I004', vehicle_id: 'V004', course_id: 1, lesson_number: 3, scheduled_date: dateOffset(0), scheduled_start_time: '07:00', scheduled_end_time: '07:30', status: 'scheduled', is_extra_lesson: 0, home_pickup: 1, pickup_address: '12 FC Road, Shivajinagar, Pune', created_at: now, updated_at: now },
    { id: 'B002', learner_id: 'L002', instructor_id: 'I002', vehicle_id: 'V002', course_id: 2, lesson_number: 7, scheduled_date: dateOffset(0), scheduled_start_time: '15:00', scheduled_end_time: '15:45', status: 'scheduled', is_extra_lesson: 0, home_pickup: 0, pickup_address: null, created_at: now, updated_at: now },
    { id: 'B003', learner_id: 'L003', instructor_id: 'I001', vehicle_id: 'V001', course_id: 3, lesson_number: 12, scheduled_date: dateOffset(0), scheduled_start_time: '10:00', scheduled_end_time: '10:45', status: 'rescheduled', is_extra_lesson: 0, home_pickup: 1, pickup_address: '8 Baner Road, Pune', created_at: now, updated_at: now },
    { id: 'B004', learner_id: 'L004', instructor_id: 'I004', vehicle_id: 'V004', course_id: 1, lesson_number: 1, scheduled_date: dateOffset(1), scheduled_start_time: '08:00', scheduled_end_time: '08:30', status: 'scheduled', is_extra_lesson: 0, home_pickup: 0, pickup_address: null, created_at: now, updated_at: now },
    { id: 'B005', learner_id: 'L005', instructor_id: 'I001', vehicle_id: 'V001', course_id: 4, lesson_number: 1, scheduled_date: dateOffset(2), scheduled_start_time: '06:30', scheduled_end_time: '07:30', status: 'scheduled', is_extra_lesson: 0, home_pickup: 1, pickup_address: '14 Aundh, Pune', created_at: now, updated_at: now },
    { id: 'B006', learner_id: 'L002', instructor_id: 'I002', vehicle_id: 'V002', course_id: 2, lesson_number: 6, scheduled_date: dateOffset(-1), scheduled_start_time: '16:00', scheduled_end_time: '16:45', status: 'completed', is_extra_lesson: 0, home_pickup: 0, pickup_address: null, created_at: now, updated_at: now },
    { id: 'B007', learner_id: 'L003', instructor_id: 'I001', vehicle_id: 'V001', course_id: 3, lesson_number: 11, scheduled_date: dateOffset(-2), scheduled_start_time: '09:00', scheduled_end_time: '09:45', status: 'completed', is_extra_lesson: 0, home_pickup: 1, pickup_address: '8 Baner Road, Pune', created_at: now, updated_at: now },
    { id: 'B008', learner_id: 'L001', instructor_id: 'I004', vehicle_id: 'V004', course_id: 1, lesson_number: 2, scheduled_date: dateOffset(-3), scheduled_start_time: '07:00', scheduled_end_time: '07:30', status: 'completed', is_extra_lesson: 0, home_pickup: 1, pickup_address: '12 FC Road, Shivajinagar, Pune', created_at: now, updated_at: now },
    { id: 'B009', learner_id: 'L003', instructor_id: 'I001', vehicle_id: 'V001', course_id: 3, lesson_number: 13, scheduled_date: dateOffset(0), scheduled_start_time: '11:00', scheduled_end_time: '11:45', status: 'scheduled', is_extra_lesson: 0, home_pickup: 1, pickup_address: '8 Baner Road, Pune', created_at: now, updated_at: now },
  ];

  const payments = [
    { id: 'P001', learner_id: 'L001', course_id: 1, amount_school_fee: 3500, amount_govt_fee: 0, gst_amount: 630, total_amount: 4130, amount_paid: 2065, amount_due: 2065, payment_mode: 'upi', is_half_payment: 1, balance_due_before_test: 1, status: 'partial', payment_date: null, created_at: now, updated_at: now },
    { id: 'P002', learner_id: 'L002', course_id: 2, amount_school_fee: 7500, amount_govt_fee: 0, gst_amount: 1350, total_amount: 8850, amount_paid: 4425, amount_due: 4425, payment_mode: 'card', is_half_payment: 1, balance_due_before_test: 1, status: 'partial', payment_date: null, created_at: now, updated_at: now },
    { id: 'P003', learner_id: 'L003', course_id: 3, amount_school_fee: 10500, amount_govt_fee: 1500, gst_amount: 1890, total_amount: 13890, amount_paid: 13890, amount_due: 0, payment_mode: 'cash', is_half_payment: 0, balance_due_before_test: 0, status: 'paid', payment_date: dateOffset(-48), created_at: now, updated_at: now },
    { id: 'P004', learner_id: 'L005', course_id: 4, amount_school_fee: 700, amount_govt_fee: 0, gst_amount: 126, total_amount: 826, amount_paid: 826, amount_due: 0, payment_mode: 'upi', is_half_payment: 0, balance_due_before_test: 0, status: 'paid', payment_date: dateOffset(-5), created_at: now, updated_at: now },
  ];

  const insertLearner = db.prepare(`
    INSERT OR IGNORE INTO learners (
      id, full_name, phone, email, age, address, has_learners_licence,
      learners_licence_number, learners_licence_issue_date, learners_licence_expiry_date,
      preferred_vehicle_type, wants_home_pickup, wants_woman_instructor, status,
      enrolled_course_id, enrolment_date, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertInstructor = db.prepare(`
    INSERT OR IGNORE INTO instructors (
      id, full_name, phone, gender, shift, shift_start, shift_end,
      hourly_rate, status, total_hours_taught, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVehicle = db.prepare(`
    INSERT OR IGNORE INTO vehicles (
      id, vehicle_number, vehicle_type, is_dual_control, status,
      insurance_number, insurance_expiry_date, fitness_expiry_date, permit_expiry_date,
      next_service_due_date, service_cost_total, fuel_cost_total, assigned_instructor_id,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertBooking = db.prepare(`
    INSERT OR IGNORE INTO bookings (
      id, learner_id, instructor_id, vehicle_id, course_id, lesson_number,
      scheduled_date, scheduled_start_time, scheduled_end_time, status,
      is_extra_lesson, home_pickup, pickup_address, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPayment = db.prepare(`
    INSERT OR IGNORE INTO payments (
      id, learner_id, course_id, amount_school_fee, amount_govt_fee, gst_amount,
      total_amount, amount_paid, amount_due, payment_mode, is_half_payment,
      balance_due_before_test, status, payment_date, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedTx = db.transaction(() => {
    for (const l of learners) {
      insertLearner.run(
        l.id, l.full_name, l.phone, l.email, l.age, l.address, l.has_learners_licence,
        l.learners_licence_number, l.learners_licence_issue_date, l.learners_licence_expiry_date,
        l.preferred_vehicle_type, l.wants_home_pickup, l.wants_woman_instructor, l.status,
        l.enrolled_course_id, l.enrolment_date, l.created_at, l.updated_at
      );
    }
    for (const i of instructors) {
      insertInstructor.run(
        i.id, i.full_name, i.phone, i.gender, i.shift, i.shift_start, i.shift_end,
        i.hourly_rate, i.status, i.total_hours_taught, i.created_at, i.updated_at
      );
    }
    for (const v of vehicles) {
      insertVehicle.run(
        v.id, v.vehicle_number, v.vehicle_type, v.is_dual_control, v.status,
        v.insurance_number, v.insurance_expiry_date, v.fitness_expiry_date, v.permit_expiry_date,
        v.next_service_due_date, v.service_cost_total, v.fuel_cost_total, v.assigned_instructor_id,
        v.created_at, v.updated_at
      );
    }
    for (const b of bookings) {
      insertBooking.run(
        b.id, b.learner_id, b.instructor_id, b.vehicle_id, b.course_id, b.lesson_number,
        b.scheduled_date, b.scheduled_start_time, b.scheduled_end_time, b.status,
        b.is_extra_lesson, b.home_pickup, b.pickup_address, b.created_at, b.updated_at
      );
    }
    for (const p of payments) {
      insertPayment.run(
        p.id, p.learner_id, p.course_id, p.amount_school_fee, p.amount_govt_fee, p.gst_amount,
        p.total_amount, p.amount_paid, p.amount_due, p.payment_mode, p.is_half_payment,
        p.balance_due_before_test, p.status, p.payment_date, p.created_at, p.updated_at
      );
    }
  });

  seedTx();
}

function seedRoleFeatureData(db) {
  const now = new Date().toISOString();

  const progressLogs = [
    {
      id: 'PR001',
      booking_id: 'B008',
      instructor_id: 'I004',
      skills_practised: JSON.stringify(['braking', 'steering', 'traffic_signs']),
      skill_ratings: JSON.stringify({ braking: 4, steering: 4, traffic_signs: 5 }),
      instructor_notes: 'Great balance and confident braking in FC Road traffic. Ready for roundabout drills next.',
      log_date: dateOffset(-3),
      created_at: now,
    },
    {
      id: 'PR002',
      booking_id: 'B006',
      instructor_id: 'I002',
      skills_practised: JSON.stringify(['clutch_control', 'hill_start', 'reverse_parking']),
      skill_ratings: JSON.stringify({ clutch_control: 4, hill_start: 3, reverse_parking: 4 }),
      instructor_notes: 'Smooth clutch release. Practise hill start bite-point hold for 2 more sessions.',
      log_date: dateOffset(-1),
      created_at: now,
    },
    {
      id: 'PR003',
      booking_id: 'B007',
      instructor_id: 'I001',
      skills_practised: JSON.stringify(['lane_changing', 'mirror_usage', 'parallel_parking']),
      skill_ratings: JSON.stringify({ lane_changing: 5, mirror_usage: 4, parallel_parking: 4 }),
      instructor_notes: 'Consistent mirror checks and calm lane discipline. Strong RTO test readiness.',
      log_date: dateOffset(-2),
      created_at: now,
    },
  ];

  const driveSenseScores = [
    {
      id: 'DS001',
      booking_id: 'B008',
      learner_id: 'L001',
      overall_score: 84,
      clutch_score: 85,
      braking_score: 80,
      steering_score: 90,
      speed_score: 80,
      harsh_braking_count: 4,
      sudden_acceleration_count: 3,
      sharp_turn_count: 2,
      speeding_incidents: 4,
      score_date: dateOffset(-3),
      created_at: now,
    },
    {
      id: 'DS002',
      booking_id: 'B006',
      learner_id: 'L002',
      overall_score: 79,
      clutch_score: 75,
      braking_score: 80,
      steering_score: 85,
      speed_score: 75,
      harsh_braking_count: 4,
      sudden_acceleration_count: 5,
      sharp_turn_count: 3,
      speeding_incidents: 5,
      score_date: dateOffset(-1),
      created_at: now,
    },
    {
      id: 'DS003',
      booking_id: 'B007',
      learner_id: 'L003',
      overall_score: 89,
      clutch_score: 90,
      braking_score: 85,
      steering_score: 90,
      speed_score: 90,
      harsh_braking_count: 3,
      sudden_acceleration_count: 2,
      sharp_turn_count: 2,
      speeding_incidents: 2,
      score_date: dateOffset(-2),
      created_at: now,
    },
  ];

  const quizRecords = [
    { id: 'Q001', learner_id: 'L001', quiz_date: dateOffset(-6), questions_correct: 8, total_questions: 10, score_percentage: 80, created_at: now },
    { id: 'Q002', learner_id: 'L001', quiz_date: dateOffset(-3), questions_correct: 9, total_questions: 10, score_percentage: 90, created_at: now },
    { id: 'Q003', learner_id: 'L001', quiz_date: dateOffset(-1), questions_correct: 7, total_questions: 10, score_percentage: 70, created_at: now },
    { id: 'Q004', learner_id: 'L002', quiz_date: dateOffset(-4), questions_correct: 8, total_questions: 10, score_percentage: 80, created_at: now },
  ];

  const licenceEvents = [
    { id: 'LE001', learner_id: 'L002', event_type: 'learners_licence_issued', event_date: dateOffset(-35), notes: 'LL issued at Pune RTO (MH12)', created_at: now },
    { id: 'LE002', learner_id: 'L002', event_type: 'rto_test_booked', event_date: dateOffset(5), notes: 'Track slot 10:30 AM at Alandi Road RTO', created_at: now },
    { id: 'LE003', learner_id: 'L003', event_type: 'learners_licence_issued', event_date: dateOffset(-60), notes: 'LL issued at Pune RTO (MH12)', created_at: now },
    { id: 'LE004', learner_id: 'L003', event_type: 'rto_test_booked', event_date: dateOffset(3), notes: 'School car MH-12-AB-1234 reserved for test', created_at: now },
    { id: 'LE005', learner_id: 'L005', event_type: 'learners_licence_issued', event_date: dateOffset(-155), notes: 'Expiring within 30 days — renewal reminder sent', created_at: now },
  ];

  const insertProgress = db.prepare(`
    INSERT OR IGNORE INTO progress_logs (
      id, booking_id, instructor_id, skills_practised, skill_ratings, instructor_notes, log_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertDriveSense = db.prepare(`
    INSERT OR IGNORE INTO drivesense_scores (
      id, booking_id, learner_id, overall_score, clutch_score, braking_score, steering_score,
      speed_score, harsh_braking_count, sudden_acceleration_count, sharp_turn_count,
      speeding_incidents, score_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertQuiz = db.prepare(`
    INSERT OR IGNORE INTO quiz_records (
      id, learner_id, quiz_date, questions_correct, total_questions, score_percentage, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertLicenceEvent = db.prepare(`
    INSERT OR IGNORE INTO licence_events (
      id, learner_id, event_type, event_date, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const p of progressLogs) {
      insertProgress.run(p.id, p.booking_id, p.instructor_id, p.skills_practised, p.skill_ratings, p.instructor_notes, p.log_date, p.created_at);
    }
    for (const ds of driveSenseScores) {
      insertDriveSense.run(
        ds.id, ds.booking_id, ds.learner_id, ds.overall_score, ds.clutch_score, ds.braking_score,
        ds.steering_score, ds.speed_score, ds.harsh_braking_count, ds.sudden_acceleration_count,
        ds.sharp_turn_count, ds.speeding_incidents, ds.score_date, ds.created_at
      );
    }
    for (const q of quizRecords) {
      insertQuiz.run(q.id, q.learner_id, q.quiz_date, q.questions_correct, q.total_questions, q.score_percentage, q.created_at);
    }
    for (const le of licenceEvents) {
      insertLicenceEvent.run(le.id, le.learner_id, le.event_type, le.event_date, le.notes, le.created_at);
    }
  });
  tx();
}

function seedQuizQuestions(db) {
  const questions = [
    {
      id: 1,
      question: 'What does a red circular sign with a white horizontal bar mean?',
      options: ['Stop', 'No Entry', 'Give Way', 'Speed Limit'],
      correct_answer: 'No Entry',
      sign_id: 1,
      image_path: '/signs/no_entry.svg',
    },
    {
      id: 2,
      question: 'What is the minimum age to learn riding a two-wheeler without gear?',
      options: ['14 years', '16 years', '18 years', '20 years'],
      correct_answer: '16 years',
      sign_id: null,
      image_path: null,
    },
    {
      id: 3,
      question: 'What does a blue circular sign with a white arrow pointing right indicate?',
      options: ['Turn right only', 'Keep right', 'One way', 'No left turn'],
      correct_answer: 'Keep right',
      sign_id: null,
      image_path: null,
    },
    {
      id: 4,
      question: 'What does a triangular sign with a red border and black exclamation mark mean?',
      options: ['Danger', 'Caution', 'Stop', 'No entry'],
      correct_answer: 'Caution',
      sign_id: null,
      image_path: null,
    },
    {
      id: 5,
      question: 'What is the maximum speed limit in a school zone?',
      options: ['20 km/h', '25 km/h', '30 km/h', '40 km/h'],
      correct_answer: '25 km/h',
      sign_id: 7,
      image_path: '/signs/school.svg',
    },
    {
      id: 6,
      question: 'What must you do at an octagonal red STOP sign?',
      options: ['Slow down and honk', 'Come to a complete stop', 'Accelerate through', 'Turn left only'],
      correct_answer: 'Come to a complete stop',
      sign_id: 3,
      image_path: '/signs/stop.svg',
    },
    {
      id: 7,
      question: 'What does an inverted red-bordered white triangle road sign mean?',
      options: ['No Parking', 'Give Way', 'One Way', 'Roundabout'],
      correct_answer: 'Give Way',
      sign_id: 4,
      image_path: '/signs/give_way.svg',
    },
    {
      id: 8,
      question: 'What does a red circular sign showing "40" mean?',
      options: ['Minimum speed 40 km/h', 'Recommended speed 40 km/h', 'Maximum speed 40 km/h', 'Route number 40'],
      correct_answer: 'Maximum speed 40 km/h',
      sign_id: 2,
      image_path: '/signs/speed_40.svg',
    },
    {
      id: 9,
      question: 'At a roundabout, which traffic has the right of way?',
      options: ['Traffic approaching from the left', 'Traffic already in the roundabout from the right', 'Two-wheelers only', 'Whichever vehicle honks first'],
      correct_answer: 'Traffic already in the roundabout from the right',
      sign_id: 8,
      image_path: '/signs/roundabout.svg',
    },
    {
      id: 10,
      question: 'What should you do when approaching a zebra / pedestrian crossing?',
      options: ['Speed up to pass quickly', 'Honk continuously', 'Slow down and let pedestrians cross', 'Stop on top of the stripes'],
      correct_answer: 'Slow down and let pedestrians cross',
      sign_id: 6,
      image_path: '/signs/pedestrian.svg',
    },
  ];

  const insertQuestion = db.prepare(`
    INSERT OR IGNORE INTO quiz_questions (id, question, options, correct_answer, sign_id, image_path)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const q of questions) {
      insertQuestion.run(q.id, q.question, JSON.stringify(q.options), q.correct_answer, q.sign_id, q.image_path);
    }
  });
  tx();
}

function seedUsers(db) {
  const bcrypt = require('bcryptjs');
  const hash = bcrypt.hashSync('demo123', 10);
  const now = new Date().toISOString();
  const demoUsers = [
    { id: 'U001', name: 'Owner', email: 'owner@firstgear.com', password_hash: hash, role: 'admin', learner_id: null, instructor_id: null },
    { id: 'U002', name: 'Office Staff', email: 'office@firstgear.com', password_hash: hash, role: 'office', learner_id: null, instructor_id: null },
    { id: 'I001', name: 'Rajesh Kadam', email: 'rajesh@firstgear.com', password_hash: hash, role: 'instructor', learner_id: null, instructor_id: 'I001' },
    { id: 'L001', name: 'Aarav Patil', email: 'aarav@example.com', password_hash: hash, role: 'learner', learner_id: 'L001', instructor_id: null },
    { id: 'P_L001', name: 'Aarav Patil (Parent)', email: 'parent@example.com', password_hash: hash, role: 'parent', learner_id: 'L001', instructor_id: null },
  ];
  const insert = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, role, learner_id, instructor_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const u of demoUsers) {
      insert.run(u.id, u.name, u.email, u.password_hash, u.role, u.learner_id, u.instructor_id, now);
    }
  });
  tx();
}

function initDatabase(db, { forceSeed = false } = {}) {
  createSchema(db);
  seedCourses(db);
  const questionCount = db.prepare('SELECT COUNT(*) as count FROM quiz_questions').get().count;
  if (forceSeed || questionCount === 0) {
    seedQuizQuestions(db);
  }
  const learnerCount = db.prepare('SELECT COUNT(*) as count FROM learners').get().count;
  const instructorCount = db.prepare('SELECT COUNT(*) as count FROM instructors').get().count;
  if (forceSeed || (learnerCount === 0 && instructorCount === 0)) {
    seedDemoData(db);
  }
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (forceSeed || userCount === 0) {
    seedUsers(db);
  }
  const progressCount = db.prepare('SELECT COUNT(*) as count FROM progress_logs').get().count;
  const dsCount = db.prepare('SELECT COUNT(*) as count FROM drivesense_scores').get().count;
  const quizCount = db.prepare('SELECT COUNT(*) as count FROM quiz_records').get().count;
  const leCount = db.prepare('SELECT COUNT(*) as count FROM licence_events').get().count;
  if (forceSeed || (progressCount === 0 && dsCount === 0 && quizCount === 0 && leCount === 0)) {
    seedRoleFeatureData(db);
  }
}

if (require.main === module) {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  initDatabase(db, { forceSeed: true });
  db.close();
  console.log(`Database initialized with seed data at ${DB_PATH}`);
}

module.exports = { DB_PATH, initDatabase };
