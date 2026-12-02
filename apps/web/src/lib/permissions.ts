import { AuthUser, UserRole, WorkOrderStatus, WorkOrderSummary } from '@ssm/shared-types';

export function isAdmin(role?: UserRole): boolean {
  return role === UserRole.ADMIN;
}

export function isManagerOrAdmin(role?: UserRole): boolean {
  return role === UserRole.ADMIN || role === UserRole.SERVICE_MANAGER;
}

export function canReadUsers(role?: UserRole): boolean {
  return isManagerOrAdmin(role);
}

export function canWriteUsers(role?: UserRole): boolean {
  return isAdmin(role);
}

export function canWriteTeamsOrCategories(role?: UserRole): boolean {
  return isAdmin(role);
}

export function canWriteAssets(role?: UserRole): boolean {
  return isManagerOrAdmin(role);
}

export function canAssignWorkOrder(
  user: AuthUser | null | undefined,
  wo: WorkOrderSummary,
): boolean {
  if (!user || !isManagerOrAdmin(user.role)) return false;
  return (
    wo.status !== WorkOrderStatus.RESOLVED &&
    wo.status !== WorkOrderStatus.CLOSED &&
    wo.status !== WorkOrderStatus.CANCELLED
  );
}

export function canEditWorkOrder(
  user: AuthUser | null | undefined,
  wo: WorkOrderSummary,
): boolean {
  if (!user) return false;
  if (
    wo.status === WorkOrderStatus.RESOLVED ||
    wo.status === WorkOrderStatus.CLOSED ||
    wo.status === WorkOrderStatus.CANCELLED
  ) {
    return false;
  }
  if (isManagerOrAdmin(user.role)) return true;
  return (
    user.role === UserRole.REQUESTER &&
    wo.requester.uuid === user.uuid &&
    wo.status === WorkOrderStatus.OPEN
  );
}

export function getAllowedNextStatuses(
  user: AuthUser | null | undefined,
  wo: WorkOrderSummary,
): WorkOrderStatus[] {
  if (!user) return [];

  const transitionMap: Record<WorkOrderStatus, WorkOrderStatus[]> = {
    [WorkOrderStatus.OPEN]: [WorkOrderStatus.ASSIGNED, WorkOrderStatus.CANCELLED],
    [WorkOrderStatus.ASSIGNED]: [
      WorkOrderStatus.IN_PROGRESS,
      WorkOrderStatus.ON_HOLD,
      WorkOrderStatus.CANCELLED,
    ],
    [WorkOrderStatus.IN_PROGRESS]: [
      WorkOrderStatus.ON_HOLD,
      WorkOrderStatus.RESOLVED,
      WorkOrderStatus.CANCELLED,
    ],
    [WorkOrderStatus.ON_HOLD]: [
      WorkOrderStatus.IN_PROGRESS,
      WorkOrderStatus.CANCELLED,
    ],
    [WorkOrderStatus.RESOLVED]: [WorkOrderStatus.CLOSED],
    [WorkOrderStatus.CLOSED]: [],
    [WorkOrderStatus.CANCELLED]: [],
  };

  const candidates = transitionMap[wo.status] ?? [];

  if (isManagerOrAdmin(user.role)) {
    return candidates;
  }

  if (user.role === UserRole.TECHNICIAN && wo.assignee?.uuid === user.uuid) {
    const techAllowed = new Set<WorkOrderStatus>([
      WorkOrderStatus.IN_PROGRESS,
      WorkOrderStatus.ON_HOLD,
      WorkOrderStatus.RESOLVED,
    ]);
    return candidates.filter((status) => techAllowed.has(status));
  }

  if (
    user.role === UserRole.REQUESTER &&
    wo.requester.uuid === user.uuid &&
    wo.status === WorkOrderStatus.OPEN
  ) {
    return candidates.filter((status) => status === WorkOrderStatus.CANCELLED);
  }

  return [];
}
