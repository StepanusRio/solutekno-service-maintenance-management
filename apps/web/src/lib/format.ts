import {
  ActivityType,
  AssetCondition,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
} from '@ssm/shared-types';

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'Administrator',
  [UserRole.SERVICE_MANAGER]: 'Service Manager / PIC',
  [UserRole.TECHNICIAN]: 'Technician',
  [UserRole.REQUESTER]: 'Requester',
};

export const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  [WorkOrderStatus.OPEN]: 'Open',
  [WorkOrderStatus.ASSIGNED]: 'Assigned',
  [WorkOrderStatus.IN_PROGRESS]: 'In Progress',
  [WorkOrderStatus.ON_HOLD]: 'On Hold',
  [WorkOrderStatus.RESOLVED]: 'Resolved',
  [WorkOrderStatus.CLOSED]: 'Closed',
  [WorkOrderStatus.CANCELLED]: 'Cancelled',
};

export const PRIORITY_LABELS: Record<WorkOrderPriority, string> = {
  [WorkOrderPriority.LOW]: 'Low',
  [WorkOrderPriority.MEDIUM]: 'Medium',
  [WorkOrderPriority.HIGH]: 'High',
  [WorkOrderPriority.CRITICAL]: 'Critical',
};

export const CONDITION_LABELS: Record<AssetCondition, string> = {
  [AssetCondition.OPERATIONAL]: 'Operational',
  [AssetCondition.NEEDS_MAINTENANCE]: 'Needs Maintenance',
  [AssetCondition.OUT_OF_SERVICE]: 'Out of Service',
  [AssetCondition.DECOMMISSIONED]: 'Decommissioned',
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  [ActivityType.CREATED]: 'Created',
  [ActivityType.ASSIGNED]: 'Assigned',
  [ActivityType.STATUS_CHANGED]: 'Status Changed',
  [ActivityType.PRIORITY_CHANGED]: 'Priority Changed',
  [ActivityType.NOTE_ADDED]: 'Note Added',
  [ActivityType.RESOLVED]: 'Resolved',
  [ActivityType.CLOSED]: 'Closed',
  [ActivityType.CANCELLED]: 'Cancelled',
};
