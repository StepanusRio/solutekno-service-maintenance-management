import {
  ActivityType,
  AssetCondition,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
} from './enums';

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

export interface WorkOrderActorRef {
  uuid: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface WorkOrderActivityItem {
  uuid: string;
  activityType: ActivityType;
  previousValue: string | null;
  newValue: string | null;
  description: string | null;
  actor: WorkOrderActorRef;
  createdAt: string;
}

export interface WorkOrderSummary {
  uuid: string;
  workOrderNumber: string;
  subject: string;
  description: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  isOverdue: boolean;
  dueDate: string | null;
  resolutionSummary: string | null;
  requester: WorkOrderActorRef;
  assignee: WorkOrderActorRef | null;
  team: { uuid: string; name: string } | null;
  category: { uuid: string; name: string };
  asset: { uuid: string; assetCode: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
}

export interface DashboardCountItem<TKey extends string = string> {
  key: TKey;
  label: string;
  count: number;
}

export interface DashboardMeta {
  timezone: 'Asia/Jakarta';
  generatedAt: string;
  startDate: string | null;
  endDate: string | null;
  appliedFilters: {
    teamUuid: string | null;
    technicianUuid: string | null;
    priority: WorkOrderPriority | null;
    status: WorkOrderStatus | null;
  };
}

export interface DashboardCompletionRate {
  rate: number | null;
  numerator: number;
  denominator: number;
  cohortLabel: string;
}

export interface DashboardAverageDuration {
  minutes: number | null;
  sampleCount: number;
  definition: string;
}

export interface DashboardSummary {
  meta: DashboardMeta;
  kpis: {
    total: number;
    open: number;
    activeBacklog: number;
    inProgress: number;
    overdue: number;
    resolved: number;
    closed: number;
    cancelled: number;
    completionRate: DashboardCompletionRate;
    cancelledRate: DashboardCompletionRate;
    averageResponseTime: DashboardAverageDuration;
    averageResolutionTime: DashboardAverageDuration;
  };
  byStatus: DashboardCountItem<WorkOrderStatus>[];
  byPriority: DashboardCountItem<WorkOrderPriority>[];
  byCategory: Array<{ uuid: string; name: string; count: number }>;
  assetConditions: DashboardCountItem<AssetCondition>[];
  recentWorkOrders: WorkOrderSummary[];
}

export interface DistributionBucket<TKey extends string = string> {
  key: TKey;
  label: string;
  count: number;
  percentage: number;
}

export interface CategoryDistributionItem {
  uuid: string | null;
  name: string;
  count: number;
  percentage: number;
}

export interface WorkOrderDistributionResponse {
  meta: DashboardMeta;
  total: number;
  byStatus: DistributionBucket<WorkOrderStatus | 'UNKNOWN'>[];
  byPriority: DistributionBucket<WorkOrderPriority | 'UNKNOWN'>[];
  byCategory: CategoryDistributionItem[];
}

export interface WorkOrderTrendPoint {
  bucket: string;
  createdCount: number;
  resolvedCount: number;
}

export interface WorkOrderTrendsResponse {
  meta: DashboardMeta;
  interval: 'day' | 'week' | 'month';
  points: WorkOrderTrendPoint[];
}

export type AgingBucketKey = '0-1d' | '2-3d' | '4-7d' | '8-14d' | '>14d';

export interface BacklogMonitoringItem {
  uuid: string;
  workOrderNumber: string;
  subject: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  teamName: string | null;
  assigneeName: string | null;
  createdAt: string;
  dueDate: string | null;
  ageDays: number;
  agingBucket: AgingBucketKey;
  isOverdue: boolean;
  overdueHours: number | null;
}

export interface BacklogMonitoringResponse {
  asOf: string;
  timezone: 'Asia/Jakarta';
  summary: {
    totalActiveBacklog: number;
    overdueCount: number;
    byAgingBucket: Array<{ bucket: AgingBucketKey; label: string; count: number }>;
  };
  items: PaginatedResponse<BacklogMonitoringItem>;
}

export interface PerformanceRow {
  uuid: string | null;
  name: string;
  activeWorkload: number;
  overdueWorkload: number;
  resolvedCount: number;
  averageResolutionMinutes: number | null;
  resolutionSampleCount: number;
}

export interface PerformanceReportResponse {
  meta: DashboardMeta;
  attributionMode: 'resolved_snapshot' | 'current_assignment';
  legacyFallbackCount: number;
  disclaimer: string;
  rows: PerformanceRow[];
}

export interface AssetAnalyticsTopItem {
  uuid: string;
  assetCode: string;
  name: string;
  condition: AssetCondition;
  location: string;
  categoryName: string | null;
  workOrderCount: number;
  activeWorkOrderCount: number;
  overdueWorkOrderCount: number;
}

export interface AssetAnalyticsResponse {
  timezone: 'Asia/Jakarta';
  generatedAt: string;
  totalAssets: number;
  byCondition: DistributionBucket<AssetCondition>[];
  topAssets: AssetAnalyticsTopItem[];
}

export interface WorkOrderReportRow {
  uuid: string;
  workOrderNumber: string;
  subject: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  categoryName: string;
  requesterName: string;
  teamName: string | null;
  assigneeName: string | null;
  assetCode: string | null;
  assetName: string | null;
  isOverdue: boolean;
  createdAt: string;
  dueDate: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
}

export interface WorkOrderReportResponse {
  meta: DashboardMeta;
  report: PaginatedResponse<WorkOrderReportRow>;
}
