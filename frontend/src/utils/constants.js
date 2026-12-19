export const COURSES = [
  { id: 1, name: 'Two-Wheeler', price: 3500, lessons: 10, duration: 30, hasTheory: false, hasSimulator: false, extraRate: 450, govtFee: 0 },
  { id: 2, name: 'Car Learner', price: 7500, lessons: 20, duration: 45, hasTheory: true, hasSimulator: true, simulatorSessions: 4, extraRate: 450, govtFee: 0 },
  { id: 3, name: 'Car + Licence', price: 10500, lessons: 20, duration: 45, hasTheory: true, hasSimulator: true, simulatorSessions: 4, includesRTO: true, extraRate: 450, govtFee: 1500 },
  { id: 4, name: 'Refresher', price: 700, lessons: 1, duration: 60, hasTheory: false, hasSimulator: false, isPerLesson: true, extraRate: 450, govtFee: 0 },
];

export const STATUS_OPTIONS = {
  learner: ['enquiry', 'trial', 'enrolled', 'completed', 'dropped'],
  booking: ['scheduled', 'completed', 'cancelled', 'rescheduled', 'no_show'],
  vehicle: ['available', 'in_use', 'maintenance', 'broken_down'],
  payment: ['pending', 'partial', 'paid', 'overdue'],
  instructor: ['active', 'on_leave', 'inactive'],
};

export const VEHICLE_TYPES = ['car', 'scooter'];
export const GENDER_OPTIONS = ['male', 'female'];
export const SHIFT_OPTIONS = ['morning', 'evening', 'full_day'];
export const PAYMENT_MODES = ['cash', 'card', 'upi', 'mixed'];

export const SKILLS_LIST = [
  'clutch_control',
  'braking',
  'acceleration',
  'steering',
  'hill_start',
  'reverse_parking',
  'parallel_parking',
  'lane_changing',
  'roundabout',
  'traffic_signs',
  'speed_control',
  'mirror_usage',
];

export const GST_RATE = 0.18;
