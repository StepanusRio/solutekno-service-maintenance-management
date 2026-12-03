import { describe, expect, it } from 'vitest';
import {
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
  type AuthUser,
  type WorkOrderSummary,
} from '@ssm/shared-types';
import {
  canAssignWorkOrder,
  canEditWorkOrder,
  canReadUsers,
  canWriteAssets,
  canWriteTeamsOrCategories,
  canWriteUsers,
  getAllowedNextStatuses,
} from '@/lib/permissions';

const makeUser = (role: UserRole, uuid = 'user-1'): AuthUser => ({
  id: '1',
  uuid,
  name: 'Test User',
  email: 'test@primateknik.demo',
  role,
  teamId: null,
  isActive: true,
});

const makeWorkOrder = (overrides: Partial<WorkOrderSummary> = {}): WorkOrderSummary => ({
  uuid: 'wo-1',
  workOrderNumber: 'WO-2026-000001',
  subject: 'Chiller Inspection',
  description: 'Check compressor',
  status: WorkOrderStatus.OPEN,
  priority: WorkOrderPriority.MEDIUM,
  isOverdue: false,
  dueDate: null,
  resolutionSummary: null,
  requester: {
    uuid: 'req-1',
    name: 'Requester',
    email: 'req@primateknik.demo',
    role: UserRole.REQUESTER,
  },
  assignee: null,
  team: null,
  category: { uuid: 'cat-1', name: 'HVAC' },
  asset: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  resolvedAt: null,
  closedAt: null,
  ...overrides,
});

describe('permissions helpers', () => {
  it('enforces role boundaries for master data and assets', () => {
    expect(canReadUsers(UserRole.ADMIN)).toBe(true);
    expect(canReadUsers(UserRole.SERVICE_MANAGER)).toBe(true);
    expect(canReadUsers(UserRole.TECHNICIAN)).toBe(false);
    expect(canReadUsers(UserRole.REQUESTER)).toBe(false);

    expect(canWriteUsers(UserRole.ADMIN)).toBe(true);
    expect(canWriteUsers(UserRole.SERVICE_MANAGER)).toBe(false);
    expect(canWriteTeamsOrCategories(UserRole.ADMIN)).toBe(true);
    expect(canWriteTeamsOrCategories(UserRole.SERVICE_MANAGER)).toBe(false);

    expect(canWriteAssets(UserRole.SERVICE_MANAGER)).toBe(true);
    expect(canWriteAssets(UserRole.TECHNICIAN)).toBe(false);
  });

  it('controls work order assignment and editing by role and status', () => {
    const manager = makeUser(UserRole.SERVICE_MANAGER, 'mgr-1');
    const requester = makeUser(UserRole.REQUESTER, 'req-1');
    const otherRequester = makeUser(UserRole.REQUESTER, 'req-2');

    const openWo = makeWorkOrder({ status: WorkOrderStatus.OPEN });
    const resolvedWo = makeWorkOrder({ status: WorkOrderStatus.RESOLVED });

    expect(canAssignWorkOrder(manager, openWo)).toBe(true);
    expect(canAssignWorkOrder(manager, resolvedWo)).toBe(false);
    expect(canAssignWorkOrder(requester, openWo)).toBe(false);

    expect(canEditWorkOrder(requester, openWo)).toBe(true);
    expect(canEditWorkOrder(otherRequester, openWo)).toBe(false);
    expect(canEditWorkOrder(requester, resolvedWo)).toBe(false);
  });

  it('computes allowed next statuses per role', () => {
    const tech = makeUser(UserRole.TECHNICIAN, 'tech-1');
    const assignedWo = makeWorkOrder({
      status: WorkOrderStatus.ASSIGNED,
      assignee: {
        uuid: 'tech-1',
        name: 'Tech 1',
        email: 'tech1@primateknik.demo',
        role: UserRole.TECHNICIAN,
      },
    });
    expect(getAllowedNextStatuses(tech, assignedWo)).toEqual([
      WorkOrderStatus.IN_PROGRESS,
      WorkOrderStatus.ON_HOLD,
    ]);
  });
});
