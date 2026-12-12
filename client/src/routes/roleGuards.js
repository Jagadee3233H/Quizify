export const roleGuards = {
  student: ['student'],
  host: ['host'],
  admin: ['admin'],
  studentOrHost: ['student', 'host'],
  hostOrAdmin: ['host', 'admin'],
  all: ['student', 'host', 'admin'],
};

export const getDashboardRoute = (role) => {
  switch (role) {
    case 'student':
      return '/dashboard';
    case 'host':
      return '/host/dashboard';
    case 'admin':
      return '/admin';
    default:
      return '/dashboard';
  }
};

export const getRedirectAfterLogin = (role, from) => {
  if (from) return from;
  return getDashboardRoute(role);
};