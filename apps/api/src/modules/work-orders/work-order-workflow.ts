import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { UserRole, WorkOrderStatus } from '@ssm/shared-types';

export const ALLOWED_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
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

export const TERMINAL_STATUSES = new Set<WorkOrderStatus>([
  WorkOrderStatus.RESOLVED,
  WorkOrderStatus.CLOSED,
  WorkOrderStatus.CANCELLED,
]);

const TECHNICIAN_ALLOWED_TARGETS = new Set<WorkOrderStatus>([
  WorkOrderStatus.IN_PROGRESS,
  WorkOrderStatus.ON_HOLD,
  WorkOrderStatus.RESOLVED,
]);

export interface TransitionValidationInput {
  currentStatus: WorkOrderStatus;
  nextStatus: WorkOrderStatus;
  actorRole: UserRole;
  isAssignee: boolean;
  isRequester: boolean;
  resolutionSummary?: string;
  reason?: string;
}

export function validateWorkOrderTransition(
  input: TransitionValidationInput,
): void {
  const {
    currentStatus,
    nextStatus,
    actorRole,
    isAssignee,
    isRequester,
    resolutionSummary,
    reason,
  } = input;

  if (currentStatus === nextStatus) {
    throw new BadRequestException(
      `Work order is already in status ${currentStatus}`,
    );
  }

  const allowedTargets = ALLOWED_TRANSITIONS[currentStatus] ?? [];
  if (!allowedTargets.includes(nextStatus)) {
    throw new BadRequestException(
      `Invalid status transition from ${currentStatus} to ${nextStatus}`,
    );
  }

  if (
    actorRole === UserRole.ADMIN ||
    actorRole === UserRole.SERVICE_MANAGER
  ) {
    // Managers and admins can perform any valid workflow transition.
  } else if (actorRole === UserRole.TECHNICIAN) {
    if (!isAssignee || !TECHNICIAN_ALLOWED_TARGETS.has(nextStatus)) {
      throw new ForbiddenException(
        'Technicians may only update progress or resolve work orders assigned to them',
      );
    }
  } else if (actorRole === UserRole.REQUESTER) {
    const canCancelOwnOpen =
      isRequester &&
      currentStatus === WorkOrderStatus.OPEN &&
      nextStatus === WorkOrderStatus.CANCELLED;
    if (!canCancelOwnOpen) {
      throw new ForbiddenException(
        'Requesters may only cancel their own OPEN work orders',
      );
    }
  } else {
    throw new ForbiddenException('Insufficient permissions for transition');
  }

  if (
    nextStatus === WorkOrderStatus.RESOLVED &&
    !resolutionSummary?.trim()
  ) {
    throw new BadRequestException(
      'Resolution summary is required when resolving a work order',
    );
  }

  if (nextStatus === WorkOrderStatus.CANCELLED && !reason?.trim()) {
    throw new BadRequestException(
      'Cancellation reason is required when cancelling a work order',
    );
  }
}

export function isWorkOrderOverdue(
  status: WorkOrderStatus,
  dueDate: Date | null,
  now: Date = new Date(),
): boolean {
  if (!dueDate || TERMINAL_STATUSES.has(status)) {
    return false;
  }
  return dueDate.getTime() < now.getTime();
}
