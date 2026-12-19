const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, 'firstgear.db');

// Produce YYYY-MM-DD relative to today so the demo calendar is always populated
const dateOffset = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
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

    -- Indexes for common queries
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_instructor ON bookings(instructor_id, scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_vehicle ON bookings(vehicle_id, scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_learners_status ON learners(status);
    CREATE INDEX IF NOT EXISTS idx_payments_learner ON payments(learner_id);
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

function initDatabase(db, { forceSeed = false } = {}) {
  createSchema(db);
  seedCourses(db);
  const learnerCount = db.prepare('SELECT COUNT(*) as count FROM learners').get().count;
  const instructorCount = db.prepare('SELECT COUNT(*) as count FROM instructors').get().count;
  if (forceSeed || (learnerCount === 0 && instructorCount === 0)) {
    seedDemoData(db);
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
