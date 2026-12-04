'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderCheck,
  Gauge,
  Plus,
  Timer,
  Wrench,
} from 'lucide-react';
import {
  AssetCondition,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
  type AssetAnalyticsResponse,
  type BacklogMonitoringResponse,
  type DashboardSummary,
  type WorkOrderTrendsResponse,
} from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import {
  useTeamsListQuery,
  useUsersListQuery,
} from '@/features/work-orders/api';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import {
  CONDITION_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDateTime,
} from '@/lib/format';
import { canReadUsers } from '@/lib/permissions';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
} from '@/components/ui/primitives';
import {
  AssetConditionBadge,
  WorkOrderPriorityBadge,
  WorkOrderStatusBadge,
} from '@/components/ui/status-badges';
import {
  AgingBucketBarChart,
  DistributionDonutChart,
  HorizontalBarChart,
  TrendAreaChart,
} from '@/components/charts/operational-charts';

const STATUS_CHART_COLORS: Record<string, string> = {
  OPEN: '#0F4C81',
  IN_PROGRESS: '#D97706',
  ON_HOLD: '#4F46E5',
  RESOLVED: '#059669',
  CLOSED: '#64748B',
  CANCELLED: '#94A3B8',
};

const PRIORITY_CHART_COLORS: Record<string, string> = {
  LOW: '#64748B',
  MEDIUM: '#0F4C81',
  HIGH: '#D97706',
  CRITICAL: '#DC2626',
};

const CONDITION_CHART_COLORS: Record<string, string> = {
  GOOD: '#059669',
  FAIR: '#0F4C81',
  NEEDS_MAINTENANCE: '#D97706',
  OUT_OF_SERVICE: '#DC2626',
};

const AGING_CHART_COLORS: Record<string, string> = {
  '0-1d': '#059669',
  '2-3d': '#0F4C81',
  '4-7d': '#D97706',
  '8-14d': '#EA580C',
  '>14d': '#DC2626',
};

export default function DashboardPage() {
  const { data: user } = useCurrentUser();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [teamUuid, setTeamUuid] = useState('');
  const [technicianUuid, setTechnicianUuid] = useState('');
  const [priority, setPriority] = useState<WorkOrderPriority | ''>('');
  const [status, setStatus] = useState<WorkOrderStatus | ''>('');

  const allowUserList = canReadUsers(user?.role);
  const teamsQuery = useTeamsListQuery(true);
  const usersQuery = useUsersListQuery(allowUserList);

  const filterParams: Record<string, string> = {};
  if (startDate) filterParams.startDate = startDate;
  if (endDate) filterParams.endDate = endDate;
  if (teamUuid) filterParams.teamUuid = teamUuid;
  if (technicianUuid) filterParams.technicianUuid = technicianUuid;
  if (priority) filterParams.priority = priority;
  if (status) filterParams.status = status;

  const summaryQuery = useQuery<DashboardSummary>({
    queryKey: ['dashboard', 'summary', filterParams],
    queryFn: async () => {
      const { data } = await apiClient.get<DashboardSummary>(
        '/dashboard/summary',
        { params: filterParams },
      );
      return data;
    },
  });

  const trendsQuery = useQuery<WorkOrderTrendsResponse>({
    queryKey: ['dashboard', 'trends', filterParams],
    queryFn: async () => {
      const { data } = await apiClient.get<WorkOrderTrendsResponse>(
        '/dashboard/work-order-trends',
        { params: filterParams },
      );
      return data;
    },
  });

  const backlogQuery = useQuery<BacklogMonitoringResponse>({
    queryKey: ['dashboard', 'backlog', filterParams],
    queryFn: async () => {
      const { data } = await apiClient.get<BacklogMonitoringResponse>(
        '/dashboard/backlog',
        { params: { ...filterParams, limit: 8 } },
      );
      return data;
    },
  });

  const assetAnalyticsQuery = useQuery<AssetAnalyticsResponse>({
    queryKey: ['dashboard', 'asset-analytics', filterParams],
    queryFn: async () => {
      const { data } = await apiClient.get<AssetAnalyticsResponse>(
        '/dashboard/asset-analytics',
        { params: filterParams },
      );
      return data;
    },
  });

  const summary = summaryQuery.data;
  const trends = trendsQuery.data;
  const backlog = backlogQuery.data;
  const assetAnalytics = assetAnalyticsQuery.data;

  const roleSubtitle =
    user?.role === UserRole.TECHNICIAN
      ? 'Active assigned tasks, overdue alerts, and team maintenance status.'
      : user?.role === UserRole.REQUESTER
        ? 'Your submitted maintenance requests and resolution progress.'
        : 'Real-time work order throughput, SLA overdue watch, and asset health.';

  const hasFilters = Boolean(
    startDate || endDate || teamUuid || technicianUuid || priority || status,
  );

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setTeamUuid('');
    setTechnicianUuid('');
    setPriority('');
    setStatus('');
  };

  const kpiCards = summary
    ? [
        {
          label: 'Total Cohort',
          value: summary.kpis.total,
          href: '/work-orders',
          icon: ClipboardList,
          accent: 'text-[#0F4C81] bg-blue-50',
        },
        {
          label: 'Active Backlog',
          value: summary.kpis.activeBacklog,
          href: '/work-orders',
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

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/reports">
            <Button variant="outline" size="sm">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Reports &amp; Export</span>
            </Button>
          </Link>
          <Link href="/work-orders?create=1">
            <Button size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Work Order</span>
            </Button>
          </Link>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label
              htmlFor="dash-from"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Start Date
            </label>
            <Input
              id="dash-from"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="dash-to"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              End Date
            </label>
            <Input
              id="dash-to"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="dash-team"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Team
            </label>
            <Select
              id="dash-team"
              value={teamUuid}
              onChange={(e) => setTeamUuid(e.target.value)}
            >
              <option value="">All Teams</option>
              {(teamsQuery.data ?? []).map((t) => (
                <option key={t.uuid} value={t.uuid}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          {allowUserList ? (
            <div>
              <label
                htmlFor="dash-tech"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Technician
              </label>
              <Select
                id="dash-tech"
                value={technicianUuid}
                onChange={(e) => setTechnicianUuid(e.target.value)}
              >
                <option value="">All Technicians</option>
                {(usersQuery.data ?? [])
                  .filter((u) => u.isActive)
                  .map((u) => (
                    <option key={u.uuid} value={u.uuid}>
                      {u.name}
                    </option>
                  ))}
              </Select>
            </div>
          ) : null}
          <div>
            <label
              htmlFor="dash-priority"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Priority
            </label>
            <Select
              id="dash-priority"
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as WorkOrderPriority | '')
              }
            >
              <option value="">All Priorities</option>
              {Object.values(WorkOrderPriority).map((pr) => (
                <option key={pr} value={pr}>
                  {PRIORITY_LABELS[pr]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label
              htmlFor="dash-status"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Status
            </label>
            <Select
              id="dash-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as WorkOrderStatus | '')}
            >
              <option value="">All Statuses</option>
              {Object.values(WorkOrderStatus).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {hasFilters ? (
          <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
            <span>Timezone: Asia/Jakarta</span>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          </div>
        ) : null}
      </Card>

      {summaryQuery.isLoading ? (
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
        </div>
      ) : summaryQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            summaryQuery.error,
            'Failed to load dashboard summary.',
          )}
          onRetry={() => void summaryQuery.refetch()}
        />
      ) : summary ? (
        <>
          <section aria-label="Key Performance Indicators" className="space-y-4">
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

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-600">
                      Completion Rate
                    </p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                      {summary.kpis.completionRate.rate !== null
                        ? `${summary.kpis.completionRate.rate}%`
                        : 'N/A'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {summary.kpis.completionRate.numerator} of{' '}
                      {summary.kpis.completionRate.denominator} cohort tickets
                      currently Resolved/Closed
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800">
                    <Gauge className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-600">
                      Cancelled Rate
                    </p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                      {summary.kpis.cancelledRate.rate !== null
                        ? `${summary.kpis.cancelledRate.rate}%`
                        : 'N/A'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {summary.kpis.cancelledRate.numerator} of{' '}
                      {summary.kpis.cancelledRate.denominator} cohort tickets
                      cancelled
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-800">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-600">
                      Average Response Time
                    </p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                      {summary.kpis.averageResponseTime.minutes !== null
                        ? `${summary.kpis.averageResponseTime.minutes} min`
                        : 'N/A'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      OPEN → IN_PROGRESS ·{' '}
                      {summary.kpis.averageResponseTime.sampleCount} samples
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-600">
                      Average Resolution Time
                    </p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                      {summary.kpis.averageResolutionTime.minutes !== null
                        ? `${summary.kpis.averageResolutionTime.minutes} min`
                        : 'N/A'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      IN_PROGRESS → RESOLVED (incl. ON_HOLD) ·{' '}
                      {summary.kpis.averageResolutionTime.sampleCount} samples
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#0F4C81]">
                    <Timer className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </Card>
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

              <DistributionDonutChart
                items={summary.byStatus.map((row) => ({
                  key: row.key,
                  label: STATUS_LABELS[row.key as WorkOrderStatus] ?? row.key,
                  value: row.count,
                  color: STATUS_CHART_COLORS[row.key],
                  href: `/work-orders?status=${row.key}`,
                }))}
                total={summary.kpis.total}
                centerLabel="Total"
                ariaLabel="Work orders distribution by status donut chart"
              />
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Created vs Resolved Trend
                  </h2>
                  <p className="text-xs text-slate-600">
                    Interval: {trends?.interval ?? 'day'} (Asia/Jakarta)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#0F4C81]" />
                    Created
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                    Resolved
                  </span>
                </div>
              </div>

              {trendsQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <TrendAreaChart points={trends?.points ?? []} />
              )}
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Work Orders by Priority
                </h2>
                <p className="text-xs text-slate-600">
                  Click any bar to filter matching work orders
                </p>
              </div>
              <HorizontalBarChart
                items={summary.byPriority.map((row) => ({
                  key: row.key,
                  label: PRIORITY_LABELS[row.key as WorkOrderPriority] ?? row.key,
                  value: row.count,
                  color: PRIORITY_CHART_COLORS[row.key],
                  href: `/work-orders?priority=${row.key}`,
                }))}
                ariaLabel="Work orders by priority horizontal bar chart"
                heightClass="h-48"
              />
            </Card>

            <Card className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Top Maintenance Categories
                </h2>
                <p className="text-xs text-slate-600">
                  Highest-volume categories in current cohort
                </p>
              </div>
              <HorizontalBarChart
                items={summary.byCategory.slice(0, 6).map((row) => ({
                  key: row.uuid,
                  label: row.name,
                  value: row.count,
                  color: '#0F4C81',
                  href: `/work-orders?categoryUuid=${row.uuid}`,
                }))}
                ariaLabel="Top maintenance categories horizontal bar chart"
                heightClass="h-48"
              />
            </Card>
          </div>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Active Backlog &amp; Aging Monitor
                </h2>
                <p className="text-xs text-slate-600">
                  Current snapshot excluding RESOLVED, CLOSED, and CANCELLED
                </p>
              </div>
              {backlog ? (
                <span className="text-xs font-medium text-slate-700 tabular-nums">
                  {backlog.summary.totalActiveBacklog} active ·{' '}
                  {backlog.summary.overdueCount} overdue
                </span>
              ) : null}
            </div>

            {backlogQuery.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : backlog ? (
              <div className="space-y-4">
                <AgingBucketBarChart
                  items={backlog.summary.byAgingBucket.map((bucket) => ({
                    key: bucket.bucket,
                    label: bucket.label,
                    value: bucket.count,
                    color: AGING_CHART_COLORS[bucket.bucket],
                  }))}
                />
                <div className="grid gap-3 sm:grid-cols-5">
                  {backlog.summary.byAgingBucket.map((bucket) => (
                    <div
                      key={bucket.bucket}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center"
                    >
                      <p className="text-xs font-medium text-slate-600">
                        {bucket.label}
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                        {bucket.count}
                      </p>
                    </div>
                  ))}
                </div>

                {backlog.items.data.length === 0 ? (
                  <EmptyState
                    title="No active backlog"
                    description="All work orders in scope are resolved, closed, or cancelled."
                  />
                ) : (
                  <div
                    role="region"
                    aria-label="Backlog monitoring table"
                    tabIndex={0}
                    className="overflow-x-auto"
                  >
                    <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                        <tr className="border-b border-slate-200">
                          <th scope="col" className="px-3 py-2.5">
                            Ticket
                          </th>
                          <th scope="col" className="px-3 py-2.5">
                            Subject
                          </th>
                          <th scope="col" className="px-3 py-2.5">
                            Status
                          </th>
                          <th scope="col" className="px-3 py-2.5">
                            Priority
                          </th>
                          <th scope="col" className="px-3 py-2.5">
                            Assignee
                          </th>
                          <th scope="col" className="px-3 py-2.5">
                            Age
                          </th>
                          <th scope="col" className="px-3 py-2.5">
                            Due Date
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {backlog.items.data.map((row) => (
                          <tr key={row.uuid} className="hover:bg-slate-50/80">
                            <td className="px-3 py-2.5 font-mono text-xs font-semibold text-[#0F4C81]">
                              <Link
                                href={`/work-orders/${row.uuid}`}
                                className="hover:underline"
                              >
                                {row.workOrderNumber}
                              </Link>
                            </td>
                            <td className="px-3 py-2.5 font-medium text-slate-900">
                              <Link
                                href={`/work-orders/${row.uuid}`}
                                className="hover:text-[#0F4C81]"
                              >
                                {row.subject}
                              </Link>
                            </td>
                            <td className="px-3 py-2.5">
                              <WorkOrderStatusBadge
                                status={row.status}
                                isOverdue={row.isOverdue}
                              />
                            </td>
                            <td className="px-3 py-2.5">
                              <WorkOrderPriorityBadge priority={row.priority} />
                            </td>
                            <td className="px-3 py-2.5 text-xs text-slate-700">
                              {row.assigneeName ?? 'Unassigned'}
                            </td>
                            <td className="px-3 py-2.5 text-xs tabular-nums text-slate-700">
                              {row.ageDays}d ({row.agingBucket})
                            </td>
                            <td className="px-3 py-2.5 text-xs tabular-nums text-slate-600">
                              {formatDateTime(row.dueDate)}
                              {row.overdueHours !== null ? (
                                <span className="ml-1 font-semibold text-red-700">
                                  (+{row.overdueHours}h)
                                </span>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Asset Condition &amp; Top Maintenance Assets
                </h2>
                <p className="text-xs text-slate-600">
                  {assetAnalytics
                    ? `${assetAnalytics.totalAssets} total registered assets (including assets without work orders)`
                    : 'Equipment readiness across registered facility assets'}
                </p>
              </div>
              <Link
                href="/assets"
                className="text-xs font-medium text-[#0F4C81] hover:underline"
              >
                View All Assets →
              </Link>
            </div>
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
              <DistributionDonutChart
                items={(assetAnalytics?.byCondition ?? summary.assetConditions).map(
                  (item) => ({
                    key: item.key,
                    label:
                      CONDITION_LABELS[item.key as AssetCondition] ?? item.key,
                    value: item.count,
                    color: CONDITION_CHART_COLORS[item.key],
                    href: `/assets?condition=${item.key}`,
                  }),
                )}
                total={
                  assetAnalytics?.totalAssets ??
                  summary.assetConditions.reduce(
                    (acc, item) => acc + item.count,
                    0,
                  )
                }
                centerLabel="Assets"
                ariaLabel="Asset condition breakdown donut chart"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                {(assetAnalytics?.byCondition ?? summary.assetConditions).map((item) => (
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
            </div>

            {assetAnalytics && assetAnalytics.topAssets.length > 0 ? (
              <div
                role="region"
                aria-label="Top maintenance assets table"
                tabIndex={0}
                className="mt-4 overflow-x-auto"
              >
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr className="border-b border-slate-200">
                      <th scope="col" className="px-3 py-2">
                        Asset
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Location
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Condition
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Total WOs
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Active
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Overdue
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {assetAnalytics.topAssets.slice(0, 5).map((asset) => (
                      <tr key={asset.uuid} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2 font-medium text-slate-900">
                          <Link
                            href={`/assets/${asset.uuid}`}
                            className="text-[#0F4C81] hover:underline"
                          >
                            {asset.assetCode} · {asset.name}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {asset.location}
                        </td>
                        <td className="px-3 py-2">
                          <AssetConditionBadge condition={asset.condition} />
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {asset.workOrderCount}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {asset.activeWorkOrderCount}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-red-700">
                          {asset.overdueWorkOrderCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Card>
        </>
      ) : null}
    </div>
  );
}
