'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderCheck,
  Plus,
  Wrench,
} from 'lucide-react';
import {
  AssetCondition,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
  type DashboardSummary,
} from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import {
  CONDITION_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDateTime,
} from '@/lib/format';
import { Button, Card, EmptyState, ErrorState, Input, Skeleton } from '@/components/ui/primitives';
import {
  AssetConditionBadge,
  WorkOrderPriorityBadge,
  WorkOrderStatusBadge,
} from '@/components/ui/status-badges';

export default function DashboardPage() {
  const { data: user } = useCurrentUser();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const {
    data: summary,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<DashboardSummary>({
    queryKey: ['dashboard', 'summary', dateFrom, dateTo],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const { data } = await apiClient.get<DashboardSummary>(
        '/dashboard/summary',
        { params },
      );
      return data;
    },
  });

  const roleSubtitle =
    user?.role === UserRole.TECHNICIAN
      ? 'Active assigned tasks, overdue alerts, and team maintenance status.'
      : user?.role === UserRole.REQUESTER
        ? 'Your submitted maintenance requests and resolution progress.'
        : 'Real-time work order throughput, SLA overdue watch, and asset health.';

  const kpiCards = summary
    ? [
        {
          label: 'Total Work Orders',
          value: summary.kpis.total,
          href: '/work-orders',
          icon: ClipboardList,
          accent: 'text-[#0F4C81] bg-blue-50',
        },
        {
          label: 'Open',
          value: summary.kpis.open,
          href: `/work-orders?status=${WorkOrderStatus.OPEN}`,
          icon: Clock,
          accent: 'text-slate-700 bg-slate-100',
        },
        {
          label: 'In Progress',
          value: summary.kpis.inProgress,
          href: `/work-orders?status=${WorkOrderStatus.IN_PROGRESS}`,
          icon: Wrench,
          accent: 'text-amber-800 bg-amber-50',
        },
        {
          label: 'Overdue',
          value: summary.kpis.overdue,
          href: '/work-orders?overdue=true',
          icon: AlertTriangle,
          accent:
            summary.kpis.overdue > 0
              ? 'text-red-700 bg-red-50'
              : 'text-slate-600 bg-slate-100',
        },
        {
          label: 'Resolved',
          value: summary.kpis.resolved,
          href: `/work-orders?status=${WorkOrderStatus.RESOLVED}`,
          icon: CheckCircle2,
          accent: 'text-emerald-800 bg-emerald-50',
        },
        {
          label: 'Closed',
          value: summary.kpis.closed,
          href: `/work-orders?status=${WorkOrderStatus.CLOSED}`,
          icon: FolderCheck,
          accent: 'text-slate-700 bg-slate-100',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operational Dashboard
          </h1>
          <p className="text-sm text-slate-600">{roleSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label
              htmlFor="dash-from"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              From
            </label>
            <Input
              id="dash-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-9 w-40"
            />
          </div>
          <div>
            <label
              htmlFor="dash-to"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              To
            </label>
            <Input
              id="dash-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-9 w-40"
            />
          </div>
          {dateFrom || dateTo ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
            >
              Clear Dates
            </Button>
          ) : null}
          <Link href="/work-orders?create=1">
            <Button size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Work Order</span>
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : isError ? (
        <ErrorState
          message={getApiErrorMessage(error, 'Failed to load dashboard summary.')}
          onRetry={() => void refetch()}
        />
      ) : summary ? (
        <>
          <section aria-label="Key Performance Indicators">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {kpiCards.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group block rounded-lg focus:outline-none"
                  >
                    <Card className="h-full p-4 transition-colors group-hover:border-[#0F4C81]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600">
                          {item.label}
                        </span>
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-md ${item.accent}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between">
                        <span className="text-2xl font-bold tabular-nums text-slate-900">
                          {item.value}
                        </span>
                        <ArrowRight
                          className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F4C81]"
                          aria-hidden="true"
                        />
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Work Orders by Status
                  </h2>
                  <p className="text-xs text-slate-600">
                    Click any status to inspect matching work orders
                  </p>
                </div>
                <CalendarRange
                  className="h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
              </div>

              {summary.byStatus.length === 0 ? (
                <p className="text-sm text-slate-600">No status data yet.</p>
              ) : (
                <div className="space-y-3">
                  {summary.byStatus.map((row) => {
                    const pct =
                      summary.kpis.total > 0
                        ? Math.round((row.count / summary.kpis.total) * 100)
                        : 0;
                    return (
                      <Link
                        key={row.key}
                        href={`/work-orders?status=${row.key}`}
                        className="block rounded-md p-1.5 transition-colors hover:bg-slate-50"
                      >
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800">
                            {STATUS_LABELS[row.key as WorkOrderStatus] ??
                              row.key}
                          </span>
                          <span className="tabular-nums text-slate-600">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0F4C81]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Priority &amp; Category Breakdown
                  </h2>
                  <p className="text-xs text-slate-600">
                    Urgency mix and top maintenance categories
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    By Priority
                  </h3>
                  {summary.byPriority.map((item) => (
                    <Link
                      key={item.key}
                      href={`/work-orders?priority=${item.key}`}
                      className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs transition-colors hover:border-[#0F4C81]"
                    >
                      <span className="font-medium text-slate-800">
                        {PRIORITY_LABELS[item.key as WorkOrderPriority] ??
                          item.key}
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {item.count}
                      </span>
                    </Link>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    By Category
                  </h3>
                  {summary.byCategory.length === 0 ? (
                    <p className="text-xs text-slate-600">
                      No category records in range.
                    </p>
                  ) : (
                    summary.byCategory.slice(0, 5).map((cat) => (
                      <Link
                        key={cat.uuid}
                        href={`/work-orders?categoryUuid=${cat.uuid}`}
                        className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs transition-colors hover:border-[#0F4C81]"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {cat.name}
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          {cat.count}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Asset Condition Overview
                </h2>
                <p className="text-xs text-slate-600">
                  Equipment readiness across registered facility assets
                </p>
              </div>
              <Link
                href="/assets"
                className="text-xs font-medium text-[#0F4C81] hover:underline"
              >
                View All Assets →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {summary.assetConditions.map((item) => (
                <Link
                  key={item.key}
                  href={`/assets?condition=${item.key}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-[#0F4C81]"
                >
                  <div className="space-y-1">
                    <AssetConditionBadge
                      condition={item.key as AssetCondition}
                    />
                    <p className="text-xs text-slate-600">
                      {CONDITION_LABELS[item.key as AssetCondition] ?? item.key}
                    </p>
                  </div>
                  <span className="text-xl font-bold tabular-nums text-slate-900">
                    {item.count}
                  </span>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Work Orders
                </h2>
                <p className="text-xs text-slate-600">
                  Latest operational tickets visible to your role
                </p>
              </div>
              <Link
                href="/work-orders"
                className="text-xs font-medium text-[#0F4C81] hover:underline"
              >
                Open Full Board →
              </Link>
            </div>

            {summary.recentWorkOrders.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No work orders found"
                  description="No maintenance work orders match the selected date range."
                />
              </div>
            ) : (
              <div
                role="region"
                aria-label="Recent work orders table"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                    <tr className="border-b border-slate-200">
                      <th scope="col" className="px-4 py-3">
                        Ticket
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Subject
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Priority
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Assignee
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Created
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {summary.recentWorkOrders.map((wo) => (
                      <tr
                        key={wo.uuid}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F4C81]">
                          <Link
                            href={`/work-orders/${wo.uuid}`}
                            className="hover:underline"
                          >
                            {wo.workOrderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/work-orders/${wo.uuid}`}
                            className="font-medium text-slate-900 hover:text-[#0F4C81]"
                          >
                            {wo.subject}
                          </Link>
                          <p className="text-xs text-slate-600">
                            {wo.category.name}
                            {wo.asset ? ` · ${wo.asset.assetCode}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <WorkOrderStatusBadge
                            status={wo.status}
                            isOverdue={wo.isOverdue}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <WorkOrderPriorityBadge priority={wo.priority} />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {wo.assignee ? wo.assignee.name : 'Unassigned'}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                          {formatDateTime(wo.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
