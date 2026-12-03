import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { UserRole, WorkOrderStatus } from '@ssm/shared-types';
import {
  isWorkOrderOverdue,
  validateWorkOrderTransition,
} from './work-order-workflow';

describe('WorkOrderWorkflow', () => {
  it('allows valid technician progression and resolution with summary', () => {
    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.ASSIGNED,
        nextStatus: WorkOrderStatus.IN_PROGRESS,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: true,
        isRequester: false,
      }),
    ).not.toThrow();

    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.IN_PROGRESS,
        nextStatus: WorkOrderStatus.RESOLVED,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: true,
        isRequester: false,
        resolutionSummary: 'Replaced faulty capacitor.',
      }),
    ).not.toThrow();
  });

  it('rejects invalid transition (OPEN -> RESOLVED)', () => {
    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.OPEN,
        nextStatus: WorkOrderStatus.RESOLVED,
        actorRole: UserRole.ADMIN,
        isAssignee: false,
        isRequester: false,
        resolutionSummary: 'Done',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects RESOLVED without resolutionSummary', () => {
    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.IN_PROGRESS,
        nextStatus: WorkOrderStatus.RESOLVED,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: true,
        isRequester: false,
        resolutionSummary: '   ',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects CANCELLED without reason', () => {
    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.OPEN,
        nextStatus: WorkOrderStatus.CANCELLED,
        actorRole: UserRole.SERVICE_MANAGER,
        isAssignee: false,
        isRequester: false,
      }),
    ).toThrow(BadRequestException);
  });

  it('blocks technician from closing or updating unassigned work orders', () => {
    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.RESOLVED,
        nextStatus: WorkOrderStatus.CLOSED,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: true,
        isRequester: false,
      }),
    ).toThrow(ForbiddenException);

    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.ASSIGNED,
        nextStatus: WorkOrderStatus.IN_PROGRESS,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: false,
        isRequester: false,
      }),
    ).toThrow(ForbiddenException);
  });

  it('computes overdue accurately for open vs terminal statuses', () => {
    const past = new Date(Date.now() - 60_000);
    const future = new Date(Date.now() + 60_000);

    expect(isWorkOrderOverdue(WorkOrderStatus.IN_PROGRESS, past)).toBe(true);
    expect(isWorkOrderOverdue(WorkOrderStatus.IN_PROGRESS, future)).toBe(false);
    expect(isWorkOrderOverdue(WorkOrderStatus.RESOLVED, past)).toBe(false);
    expect(isWorkOrderOverdue(WorkOrderStatus.CLOSED, past)).toBe(false);
    expect(isWorkOrderOverdue(WorkOrderStatus.CANCELLED, past)).toBe(false);
    expect(isWorkOrderOverdue(WorkOrderStatus.OPEN, null)).toBe(false);

    const exactNow = new Date('2026-12-03T10:00:00.000Z');
    expect(isWorkOrderOverdue(WorkOrderStatus.OPEN, exactNow, exactNow)).toBe(false);
  });

  it('supports ON_HOLD <-> IN_PROGRESS and enforces terminal CANCELLED/CLOSED', () => {
    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.IN_PROGRESS,
        nextStatus: WorkOrderStatus.ON_HOLD,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: true,
        isRequester: false,
      }),
    ).not.toThrow();

    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.ON_HOLD,
        nextStatus: WorkOrderStatus.IN_PROGRESS,
        actorRole: UserRole.TECHNICIAN,
        isAssignee: true,
        isRequester: false,
      }),
    ).not.toThrow();

    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.CANCELLED,
        nextStatus: WorkOrderStatus.OPEN,
        actorRole: UserRole.ADMIN,
        isAssignee: false,
        isRequester: false,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      validateWorkOrderTransition({
        currentStatus: WorkOrderStatus.CLOSED,
        nextStatus: WorkOrderStatus.IN_PROGRESS,
        actorRole: UserRole.ADMIN,
        isAssignee: false,
        isRequester: false,
      }),
    ).toThrow(BadRequestException);
  });
});
