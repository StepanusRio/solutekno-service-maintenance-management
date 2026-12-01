import { UserRole } from './enums';

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
  database?: 'connected' | 'disconnected';
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorResponse {
  statusCode: number;
  code: string;
  message: string | string[];
  details?: unknown;
  timestamp: string;
  path: string;
  correlationId?: string;
}

export interface AuthUser {
  id: string;
  uuid: string;
  name: string;
  email: string;
  role: UserRole;
  teamId: string | null;
  isActive: boolean;
}

export interface AuthLoginResponse {
  user: AuthUser;
  accessToken: string;
}
