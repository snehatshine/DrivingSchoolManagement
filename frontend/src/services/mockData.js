// Helper to produce YYYY-MM-DD relative to today so demo calendar is always populated
const dateOffset = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const mockLearners = [
  { id: 'L001', full_name: 'Aarav Patil', phone: '9876543210', email: 'aarav@example.com', age: 18, address: '12 FC Road, Shivajinagar, Pune 411005', has_learners_licence: false, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: true, wants_woman_instructor: false, status: 'enrolled', enrolled_course_id: 1, enrolment_date: '2025-12-01', id_proof_path: null, address_proof_path: null, photo_path: null, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null },
  { id: 'L002', full_name: 'Priya Sharma', phone: '9876543211', email: 'priya@example.com', age: 26, address: '45 Koregaon Park, Pune 411001', has_learners_licence: true, learners_licence_number: 'MH1220260001234', learners_licence_issue_date: '2025-11-15', learners_licence_expiry_date: '2026-05-15', preferred_vehicle_type: 'car', wants_home_pickup: false, wants_woman_instructor: true, status: 'enrolled', enrolled_course_id: 2, enrolment_date: '2025-11-20', id_proof_path: null, address_proof_path: null, photo_path: null },
  { id: 'L003', full_name: 'Rohan Deshmukh', phone: '9876543212', email: 'rohan@example.com', age: 22, address: '8 Baner Road, Pune 411045', has_learners_licence: true, learners_licence_number: 'MH1220260002345', learners_licence_issue_date: '2025-10-01', learners_licence_expiry_date: '2026-04-01', preferred_vehicle_type: 'car', wants_home_pickup: true, wants_woman_instructor: false, status: 'enrolled', enrolled_course_id: 3, enrolment_date: '2025-10-10', id_proof_path: null, address_proof_path: null, photo_path: null },
  { id: 'L004', full_name: 'Sneha Kulkarni', phone: '9876543213', email: 'sneha@example.com', age: 19, address: '22 Kothrud, Pune 411038', has_learners_licence: false, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: false, wants_woman_instructor: true, status: 'trial', enrolled_course_id: null, enrolment_date: null, id_proof_path: null, address_proof_path: null, photo_path: null, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null },
  { id: 'L005', full_name: 'Aditya Joshi', phone: '9876543214', email: 'aditya@example.com', age: 24, address: '101 Viman Nagar, Pune 411014', has_learners_licence: true, learners_licence_number: 'MH1220260003456', learners_licence_issue_date: '2025-09-20', learners_licence_expiry_date: '2026-03-20', preferred_vehicle_type: 'car', wants_home_pickup: false, wants_woman_instructor: false, status: 'enrolled', enrolled_course_id: 2, enrolment_date: '2025-09-25', id_proof_path: null, address_proof_path: null, photo_path: null },
  { id: 'L006', full_name: 'Neha Patwardhan', phone: '9876543215', email: 'neha@example.com', age: 21, address: '55 Aundh, Pune 411007', has_learners_licence: false, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: true, wants_woman_instructor: true, status: 'enquiry', enrolled_course_id: null, enrolment_date: null, id_proof_path: null, address_proof_path: null, photo_path: null, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null },
  { id: 'L007', full_name: 'Vikram Shetty', phone: '9876543216', email: 'vikram@example.com', age: 28, address: '12 Hadapsar, Pune 411028', has_learners_licence: true, learners_licence_number: 'MH1220260004567', learners_licence_issue_date: '2025-08-10', learners_licence_expiry_date: '2026-02-10', preferred_vehicle_type: 'car', wants_home_pickup: false, wants_woman_instructor: false, status: 'completed', enrolled_course_id: 3, enrolment_date: '2025-08-15', id_proof_path: null, address_proof_path: null, photo_path: null },
  { id: 'L008', full_name: 'Anjali Rao', phone: '9876543217', email: 'anjali@example.com', age: 20, address: '88 Wakad, Pune 411057', has_learners_licence: false, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: false, wants_woman_instructor: false, status: 'dropped', enrolled_course_id: 1, enrolment_date: '2025-07-01', id_proof_path: null, address_proof_path: null, photo_path: null, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null },
  { id: 'L009', full_name: 'Karan Mehta', phone: '9876543218', email: 'karan@example.com', age: 23, address: '33 Mundhwa, Pune 411036', has_learners_licence: true, learners_licence_number: 'MH1220260005678', learners_licence_issue_date: '2025-11-01', learners_licence_expiry_date: '2026-05-01', preferred_vehicle_type: 'car', wants_home_pickup: true, wants_woman_instructor: false, status: 'enrolled', enrolled_course_id: 2, enrolment_date: '2025-11-05', id_proof_path: null, address_proof_path: null, photo_path: null },
  { id: 'L010', full_name: 'Riya Desai', phone: '9876543219', email: 'riya@example.com', age: 19, address: '17 Magarpatta, Pune 411028', has_learners_licence: false, preferred_vehicle_type: 'two_wheeler', wants_home_pickup: false, wants_woman_instructor: true, status: 'trial', enrolled_course_id: null, enrolment_date: null, id_proof_path: null, address_proof_path: null, photo_path: null, learners_licence_number: null, learners_licence_issue_date: null, learners_licence_expiry_date: null },
];

export const mockInstructors = [
  { id: 'I001', full_name: 'Rajesh Kadam', phone: '9876543220', gender: 'male', shift: 'morning', shift_start: '06:00', shift_end: '14:00', hourly_rate: 300, status: 'active', total_hours_taught: 45.5 },
  { id: 'I002', full_name: 'Snehal Deshmukh', phone: '9876543221', gender: 'female', shift: 'evening', shift_start: '14:00', shift_end: '20:00', hourly_rate: 300, status: 'active', total_hours_taught: 38.0 },
  { id: 'I003', full_name: 'Amit Joshi', phone: '9876543222', gender: 'male', shift: 'full_day', shift_start: '06:00', shift_end: '20:00', hourly_rate: 350, status: 'on_leave', total_hours_taught: 52.5 },
  { id: 'I004', full_name: 'Kavya Iyer', phone: '9876543223', gender: 'female', shift: 'morning', shift_start: '06:00', shift_end: '14:00', hourly_rate: 320, status: 'active', total_hours_taught: 41.0 },
];

export const mockVehicles = [
  { id: 'V001', vehicle_number: 'MH-12-AB-1234', vehicle_type: 'car', is_dual_control: true, status: 'available', insurance_number: 'INS2025001', insurance_expiry_date: '2027-03-15', fitness_expiry_date: '2027-06-20', permit_expiry_date: '2027-05-10', next_service_due_date: '2026-02-15', service_cost_total: 12500, fuel_cost_total: 8200, assigned_instructor_id: 'I001' },
  { id: 'V002', vehicle_number: 'MH-12-CD-5678', vehicle_type: 'car', is_dual_control: true, status: 'available', insurance_number: 'INS2025002', insurance_expiry_date: '2027-04-20', fitness_expiry_date: '2027-07-15', permit_expiry_date: '2027-06-30', next_service_due_date: '2026-03-01', service_cost_total: 9800, fuel_cost_total: 7600, assigned_instructor_id: 'I002' },
  { id: 'V003', vehicle_number: 'MH-12-EF-9012', vehicle_type: 'car', is_dual_control: true, status: 'maintenance', insurance_number: 'INS2025003', insurance_expiry_date: '2027-02-28', fitness_expiry_date: '2027-05-10', permit_expiry_date: '2027-04-15', next_service_due_date: '2026-01-20', service_cost_total: 15200, fuel_cost_total: 9100, assigned_instructor_id: null },
  { id: 'V004', vehicle_number: 'MH-12-GH-3456', vehicle_type: 'scooter', is_dual_control: false, status: 'available', insurance_number: 'INS2025004', insurance_expiry_date: '2027-01-15', fitness_expiry_date: '2027-04-30', permit_expiry_date: '2027-03-20', next_service_due_date: '2026-02-28', service_cost_total: 3200, fuel_cost_total: 1800, assigned_instructor_id: 'I004' },
  { id: 'V005', vehicle_number: 'MH-12-IJ-7890', vehicle_type: 'scooter', is_dual_control: false, status: 'broken_down', insurance_number: 'INS2025005', insurance_expiry_date: '2026-12-30', fitness_expiry_date: '2027-03-15', permit_expiry_date: '2027-02-28', next_service_due_date: '2026-01-15', service_cost_total: 4500, fuel_cost_total: 2100, assigned_instructor_id: null },
];

export const mockCourses = [
  { id: 1, name: 'Two-Wheeler', price: 3500, lessons: 10, duration: 30, has_theory: false, has_simulator: false, simulator_sessions: 0, includes_rto: false, extra_rate: 450 },
  { id: 2, name: 'Car Learner', price: 7500, lessons: 20, duration: 45, has_theory: true, has_simulator: true, simulator_sessions: 4, includes_rto: false, extra_rate: 450 },
  { id: 3, name: 'Car + Licence', price: 10500, lessons: 20, duration: 45, has_theory: true, has_simulator: true, simulator_sessions: 4, includes_rto: true, extra_rate: 450 },
  { id: 4, name: 'Refresher', price: 700, lessons: 1, duration: 60, has_theory: false, has_simulator: false, simulator_sessions: 0, includes_rto: false, extra_rate: 450, is_per_lesson: true },
];

export const mockBookings = [
  { id: 'B001', learner_id: 'L001', instructor_id: 'I004', vehicle_id: 'V004', course_id: 1, lesson_number: 3, scheduled_date: dateOffset(0), scheduled_start_time: '07:00', scheduled_end_time: '07:30', status: 'scheduled', is_extra_lesson: false, home_pickup: true, pickup_address: '12 FC Road, Shivajinagar, Pune 411005' },
  { id: 'B002', learner_id: 'L002', instructor_id: 'I002', vehicle_id: 'V002', course_id: 2, lesson_number: 7, scheduled_date: dateOffset(0), scheduled_start_time: '15:00', scheduled_end_time: '15:45', status: 'scheduled', is_extra_lesson: false, home_pickup: false, pickup_address: null },
  { id: 'B003', learner_id: 'L003', instructor_id: 'I001', vehicle_id: 'V001', course_id: 3, lesson_number: 12, scheduled_date: dateOffset(0), scheduled_start_time: '10:00', scheduled_end_time: '10:45', status: 'rescheduled', is_extra_lesson: false, home_pickup: true, pickup_address: '8 Baner Road, Pune 411045' },
  { id: 'B004', learner_id: 'L004', instructor_id: 'I004', vehicle_id: 'V004', course_id: 1, lesson_number: 1, scheduled_date: dateOffset(1), scheduled_start_time: '08:00', scheduled_end_time: '08:30', status: 'scheduled', is_extra_lesson: false, home_pickup: false, pickup_address: null },
  { id: 'B005', learner_id: 'L005', instructor_id: 'I001', vehicle_id: 'V001', course_id: 4, lesson_number: 1, scheduled_date: dateOffset(2), scheduled_start_time: '06:30', scheduled_end_time: '07:30', status: 'scheduled', is_extra_lesson: false, home_pickup: true, pickup_address: '101 Viman Nagar, Pune 411014' },
  { id: 'B006', learner_id: 'L002', instructor_id: 'I002', vehicle_id: 'V002', course_id: 2, lesson_number: 6, scheduled_date: dateOffset(-1), scheduled_start_time: '16:00', scheduled_end_time: '16:45', status: 'completed', is_extra_lesson: false, home_pickup: false, pickup_address: null },
  { id: 'B007', learner_id: 'L003', instructor_id: 'I001', vehicle_id: 'V001', course_id: 3, lesson_number: 11, scheduled_date: dateOffset(-2), scheduled_start_time: '09:00', scheduled_end_time: '09:45', status: 'completed', is_extra_lesson: false, home_pickup: true, pickup_address: '8 Baner Road, Pune 411045' },
  { id: 'B008', learner_id: 'L001', instructor_id: 'I004', vehicle_id: 'V004', course_id: 1, lesson_number: 2, scheduled_date: dateOffset(-3), scheduled_start_time: '07:00', scheduled_end_time: '07:30', status: 'completed', is_extra_lesson: false, home_pickup: true, pickup_address: '12 FC Road, Shivajinagar, Pune 411005' },
];

export const mockPayments = [
  { id: 'P001', learner_id: 'L001', course_id: 1, amount_school_fee: 3500, amount_govt_fee: 0, gst_amount: 630, total_amount: 4130, amount_paid: 2065, amount_due: 2065, payment_mode: 'upi', is_half_payment: true, balance_due_before_test: true, status: 'partial', payment_date: null },
  { id: 'P002', learner_id: 'L002', course_id: 2, amount_school_fee: 7500, amount_govt_fee: 0, gst_amount: 1350, total_amount: 8850, amount_paid: 4425, amount_due: 4425, payment_mode: 'card', is_half_payment: true, balance_due_before_test: true, status: 'partial', payment_date: null },
  { id: 'P003', learner_id: 'L003', course_id: 3, amount_school_fee: 10500, amount_govt_fee: 1500, gst_amount: 1890, total_amount: 13890, amount_paid: 13890, amount_due: 0, payment_mode: 'cash', is_half_payment: false, balance_due_before_test: false, status: 'paid', payment_date: dateOffset(-48) },
  { id: 'P004', learner_id: 'L005', course_id: 4, amount_school_fee: 700, amount_govt_fee: 0, gst_amount: 126, total_amount: 826, amount_paid: 826, amount_due: 0, payment_mode: 'upi', is_half_payment: false, balance_due_before_test: false, status: 'paid', payment_date: dateOffset(-5) },
];

export const mockRoadSigns = [
  { sign_id: 1, sign_name: 'No Entry', image_path: '/signs/no_entry.svg', description: 'Vehicles are not allowed to enter this road.', rule: 'Rule 119 of Motor Vehicles Act' },
  { sign_id: 2, sign_name: 'Speed Limit 40', image_path: '/signs/speed_40.svg', description: 'Maximum speed is 40 km/h in this zone.', rule: 'Rule 125 of Motor Vehicles Act' },
  { sign_id: 3, sign_name: 'Stop', image_path: '/signs/stop.svg', description: 'Come to a complete stop before proceeding.', rule: 'Rule 118 of Motor Vehicles Act' },
  { sign_id: 4, sign_name: 'Give Way', image_path: '/signs/give_way.svg', description: 'Give way to traffic on the intersecting road.', rule: 'Rule 120 of Motor Vehicles Act' },
  { sign_id: 5, sign_name: 'No Parking', image_path: '/signs/no_parking.svg', description: 'Parking is prohibited in this area.', rule: 'Rule 122 of Motor Vehicles Act' },
  { sign_id: 6, sign_name: 'Pedestrian Crossing', image_path: '/signs/pedestrian.svg', description: 'Pedestrian crossing ahead. Slow down.', rule: 'Rule 123 of Motor Vehicles Act' },
  { sign_id: 7, sign_name: 'School Zone', image_path: '/signs/school.svg', description: 'School zone ahead. Drive carefully.', rule: 'Rule 124 of Motor Vehicles Act' },
  { sign_id: 8, sign_name: 'Roundabout', image_path: '/signs/roundabout.svg', description: 'Roundabout ahead. Give way to traffic from right.', rule: 'Rule 121 of Motor Vehicles Act' },
];

export const mockQuizQuestions = [
  { question: 'What does a red circular sign with a white horizontal bar mean?', options: ['Stop', 'No Entry', 'Give Way', 'Speed Limit'], correct_answer: 'No Entry', sign_id: 1 },
  { question: 'What is the minimum age to learn riding a two-wheeler without gear?', options: ['14 years', '16 years', '18 years', '20 years'], correct_answer: '16 years', sign_id: null },
  { question: 'What does a blue circular sign with a white arrow pointing right indicate?', options: ['Turn right only', 'Keep right', 'One way', 'No left turn'], correct_answer: 'Keep right', sign_id: null },
  { question: 'What does a triangular sign with red border and black exclamation mark mean?', options: ['Danger', 'Caution', 'Stop', 'No entry'], correct_answer: 'Caution', sign_id: null },
  { question: 'What is the speed limit in a school zone?', options: ['20 km/h', '25 km/h', '30 km/h', '40 km/h'], correct_answer: '25 km/h', sign_id: null },
];
