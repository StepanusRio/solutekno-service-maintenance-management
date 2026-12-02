import { AssetCondition, UserRole, WorkOrderPriority, WorkOrderStatus } from './enums';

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

export interface TeamSummary {
  uuid: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategorySummary {
  uuid: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSummary {
  uuid: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  team: { uuid: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetSummary {
  uuid: string;
  assetCode: string;
  name: string;
  location: string;
  condition: AssetCondition;
  description: string | null;
  category: { uuid: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetWorkOrderSummary {
  uuid: string;
  workOrderNumber: string;
  subject: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  createdAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
}
