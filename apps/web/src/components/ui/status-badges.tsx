import {
  AssetCondition,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
} from '@ssm/shared-types';
import {
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Clock,
  PauseCircle,
  Shield,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  CONDITION_LABELS,
  PRIORITY_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
} from '@/lib/format';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<
  WorkOrderStatus,
  { cls: string; Icon: typeof CircleDot }
> = {
  [WorkOrderStatus.OPEN]: {
    cls: 'border-sky-200 bg-sky-50 text-sky-900',
    Icon: CircleDot,
  },
  [WorkOrderStatus.ASSIGNED]: {
    cls: 'border-indigo-200 bg-indigo-50 text-indigo-900',
    Icon: UserCheck,
  },
  [WorkOrderStatus.IN_PROGRESS]: {
    cls: 'border-amber-200 bg-amber-50 text-amber-950',
    Icon: Wrench,
  },
  [WorkOrderStatus.ON_HOLD]: {
    cls: 'border-orange-200 bg-orange-50 text-orange-950',
    Icon: PauseCircle,
  },
  [WorkOrderStatus.RESOLVED]: {
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    Icon: CheckCircle2,
  },
  [WorkOrderStatus.CLOSED]: {
    cls: 'border-slate-300 bg-slate-100 text-slate-800',
    Icon: CheckCircle2,
  },
  [WorkOrderStatus.CANCELLED]: {
    cls: 'border-red-200 bg-red-50 text-red-900',
    Icon: XCircle,
  },
};

export function WorkOrderStatusBadge({
  status,
  isOverdue,
}: {
  status: WorkOrderStatus;
  isOverdue?: boolean;
}) {
  const { cls, Icon } = STATUS_STYLES[status];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium',
          cls,
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{STATUS_LABELS[status]}</span>
      </span>
      {isOverdue ? (
        <span className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-900">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Overdue</span>
        </span>
      ) : null}
    </span>
  );
}

const PRIORITY_STYLES: Record<WorkOrderPriority, string> = {
  [WorkOrderPriority.LOW]: 'border-slate-200 bg-slate-50 text-slate-700',
  [WorkOrderPriority.MEDIUM]: 'border-sky-200 bg-sky-50 text-sky-900',
  [WorkOrderPriority.HIGH]: 'border-orange-200 bg-orange-50 text-orange-950',
  [WorkOrderPriority.CRITICAL]: 'border-red-300 bg-red-50 text-red-900 font-semibold',
};

export function WorkOrderPriorityBadge({
  priority,
}: {
  priority: WorkOrderPriority;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
        PRIORITY_STYLES[priority],
      )}
    >
      {priority === WorkOrderPriority.CRITICAL ||
      priority === WorkOrderPriority.HIGH ? (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

const CONDITION_STYLES: Record<AssetCondition, string> = {
  [AssetCondition.OPERATIONAL]:
    'border-emerald-200 bg-emerald-50 text-emerald-950',
  [AssetCondition.NEEDS_MAINTENANCE]:
    'border-amber-200 bg-amber-50 text-amber-950',
  [AssetCondition.OUT_OF_SERVICE]: 'border-red-200 bg-red-50 text-red-900',
  [AssetCondition.DECOMMISSIONED]:
    'border-slate-300 bg-slate-100 text-slate-700',
};

export function AssetConditionBadge({
  condition,
}: {
  condition: AssetCondition;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        CONDITION_STYLES[condition],
      )}
    >
      {CONDITION_LABELS[condition]}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
      <Shield className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />
      <span>{ROLE_LABELS[role]}</span>
    </span>
  );
}
