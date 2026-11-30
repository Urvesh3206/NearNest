import { UserRole } from '@/types';

const ROLE_PROFILE_ROUTES: Record<UserRole, string> = {
  RESIDENT: '/profile/resident',
  SERVICE_PROVIDER: '/profile/service-provider',
  BUSINESS: '/profile/business',
  ADMIN: '/profile/admin',
};

const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  RESIDENT: '/feed',
  SERVICE_PROVIDER: '/dashboard/service',
  BUSINESS: '/dashboard/business',
  ADMIN: '/dashboard/admin',
};

export function getRoleProfileRoute(role?: UserRole | null): string {
  return ROLE_PROFILE_ROUTES[role || 'RESIDENT'] || '/profile/resident';
}

export function getRoleHomeRoute(role?: UserRole | null): string {
  return ROLE_HOME_ROUTES[role || 'RESIDENT'] || '/feed';
}
