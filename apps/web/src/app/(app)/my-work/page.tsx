'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { UserRole, WorkOrderStatus } from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import { getApiErrorMessage } from '@/lib/api-client';
import { STATUS_LABELS, formatDateTime } from '@/lib/format';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Select,
  Skeleton,
} from '@/components/ui/primitives';
import {
  WorkOrderPriorityBadge,
  WorkOrderStatusBadge,
} from '@/components/ui/status-badges';
import { useWorkOrdersQuery } from '@/features/work-orders/api';
import { CreateWorkOrderModal } from '@/features/work-orders/create-work-order-modal';

export default function MyWorkPage() {
  const { data: user } = useCurrentUser();
  const [status, setStatus] = useState<WorkOrderStatus | ''>('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const isTechnician = user?.role === UserRole.TECHNICIAN;
  const isRequester = user?.role === UserRole.REQUESTER;

  const query = useWorkOrdersQuery({
    limit: 50,
    assigneeUuid: isRequester ? undefined : user?.uuid,
    status,
    overdue: overdueOnly,
  });

  const title = isTechnician
    ? 'My Assigned Work'
    : isRequester
      ? 'My Maintenance Requests'
      : 'My Assigned Queue';

  const subtitle = isTechnician
    ? 'Work orders assigned directly to you for execution and resolution.'
    : isRequester
      ? 'Service requests you have submitted and their current progress.'
      : 'Work orders currently assigned to your user account.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="text-sm text-slate-600">{subtitle}</p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Work Order</span>
        </Button>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Filter my work by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as WorkOrderStatus | '')}
            className="w-48"
          >
            <option value="">All Statuses</option>
            {Object.values(WorkOrderStatus).map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </Select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#0F4C81]"
            />
            <span>Overdue only</span>
          </label>
        </div>

        <Link
          href="/work-orders"
          className="text-xs font-medium text-[#0F4C81] hover:underline"
        >
          View All Work Orders →
        </Link>
      </Card>

      {query.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : query.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            query.error,
            'Failed to load your work orders.',
          )}
          onRetry={() => void query.refetch()}
        />
      ) : (query.data?.data.length ?? 0) === 0 ? (
        <EmptyState
          title="No work orders in this queue"
          description={
            isTechnician
              ? 'You currently have no matching work orders assigned.'
              : 'Submit a new maintenance request or clear your status filter.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {query.data?.data.map((wo) => (
            <Link
              key={wo.uuid}
              href={`/work-orders/${wo.uuid}`}
              className="block rounded-lg focus:outline-none"
            >
              <Card className="h-full p-4 transition-colors hover:border-[#0F4C81]">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#0F4C81]">
                    {wo.workOrderNumber}
                  </span>
                  <div className="flex items-center gap-2">
                    <WorkOrderPriorityBadge priority={wo.priority} />
                    <WorkOrderStatusBadge
                      status={wo.status}
                      isOverdue={wo.isOverdue}
                    />
                  </div>
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  {wo.subject}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {wo.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                  <span>
                    {wo.category.name}
                    {wo.asset ? ` · ${wo.asset.assetCode}` : ''}
                  </span>
                  <span className="tabular-nums">
                    Updated {formatDateTime(wo.updatedAt)}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CreateWorkOrderModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
