export function getAuthToken() {
  return localStorage.getItem('fg_token');
}

export function getAuthUser() {
  const raw = localStorage.getItem('fg_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function hasRole(...roles) {
  const user = getAuthUser();
  return Boolean(user && roles.includes(user.role));
}

export function getDashboardRoute(role, user = null) {
  const effectiveUser = user || getAuthUser();
  const routes = {
    admin: '/admin/dashboard',
    office: '/office/bookings',
    instructor: '/instructor/today',
    learner: '/learner/me',
    parent: `/parent/${effectiveUser?.learnerId || 'L001'}`,
  };
  return routes[role] || '/';
}
