export const formatDate = (date, options = {}) => {
  if (!date) return '—';
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...options });
};

export const formatTime = (time) => {
  if (!time) return '—';
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${suffix}`;
};

export const addMinutesToTime = (time, minutesToAdd) => {
  if (!time) return '07:45';
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutesToAdd;
  const endH = Math.floor(total / 60) % 24;
  const endM = total % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
};

export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const getStatusColor = (status, type = 'booking') => {
  const colors = {
    booking: {
      scheduled: 'bg-primary-100 text-primary-700 border-primary-200',
      completed: 'bg-success-100 text-success-700 border-success-200',
      cancelled: 'bg-danger-100 text-danger-700 border-danger-200',
      rescheduled: 'bg-warning-100 text-warning-700 border-warning-200',
      no_show: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    learner: {
      enquiry: 'bg-blue-100 text-blue-700 border-blue-200',
      trial: 'bg-purple-100 text-purple-700 border-purple-200',
      enrolled: 'bg-success-100 text-success-700 border-success-200',
      completed: 'bg-primary-100 text-primary-700 border-primary-200',
      dropped: 'bg-danger-100 text-danger-700 border-danger-200',
    },
    vehicle: {
      available: 'bg-success-100 text-success-700 border-success-200',
      in_use: 'bg-primary-100 text-primary-700 border-primary-200',
      maintenance: 'bg-warning-100 text-warning-700 border-warning-200',
      broken_down: 'bg-danger-100 text-danger-700 border-danger-200',
    },
    payment: {
      pending: 'bg-slate-100 text-slate-700 border-slate-200',
      partial: 'bg-warning-100 text-warning-700 border-warning-200',
      paid: 'bg-success-100 text-success-700 border-success-200',
      overdue: 'bg-danger-100 text-danger-700 border-danger-200',
    },
    instructor: {
      active: 'bg-success-100 text-success-700 border-success-200',
      on_leave: 'bg-warning-100 text-warning-700 border-warning-200',
      inactive: 'bg-slate-100 text-slate-700 border-slate-200',
    },
  };
  return colors[type]?.[status] || 'bg-slate-100 text-slate-700 border-slate-200';
};

export const generateId = () => Math.random().toString(36).substring(2, 11);

export const validatePhone = (phone) => /^[6-9]\d{9}$/.test(phone);
export const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
