export const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

export const APPROVED_API_ENDPOINTS = {
  login: `${DEFAULT_API_BASE_URL}/approved/auth/token`,
  currentUser: `${DEFAULT_API_BASE_URL}/approved/auth/me`,
  beds: `${DEFAULT_API_BASE_URL}/approved/beds`,
} as const;
