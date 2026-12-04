'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Download, Info, Search } from 'lucide-react';
import {
  WorkOrderPriority,
  WorkOrderStatus,
  type PerformanceReportResponse,
  type WorkOrderReportResponse,
} from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import {
  useCategoriesListQuery,
  useTeamsListQuery,
  useUsersListQuery,
} from '@/features/work-orders/api';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import { PRIORITY_LABELS, STATUS_LABELS, formatDateTime } from '@/lib/format';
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
  WorkOrderPriorityBadge,
  WorkOrderStatusBadge,
} from '@/components/ui/status-badges';
import { PerformanceComparisonChart } from '@/components/charts/operational-charts';
import { useToast } from '@/components/providers';

export default function ReportsPage() {
  const { data: user } = useCurrentUser();
  const { notifyError, notifySuccess } = useToast();

  const [tab, setTab] = useState<'work-orders' | 'performance'>('work-orders');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<WorkOrderStatus | ''>('');
  const [priority, setPriority] = useState<WorkOrderPriority | ''>('');
  const [teamUuid, setTeamUuid] = useState('');
  const [technicianUuid, setTechnicianUuid] = useState('');
  const [categoryUuid, setCategoryUuid] = useState('');
  const [exporting, setExporting] = useState(false);

  const allowUserList = canReadUsers(user?.role);
  const teamsQuery = useTeamsListQuery(true);
  const categoriesQuery = useCategoriesListQuery();
  const usersQuery = useUsersListQuery(allowUserList);

  const baseParams: Record<string, string | number> = {};
  if (search.trim()) baseParams.search = search.trim();
  if (startDate) baseParams.startDate = startDate;
  if (endDate) baseParams.endDate = endDate;
  if (status) baseParams.status = status;
  if (priority) baseParams.priority = priority;
  if (teamUuid) baseParams.teamUuid = teamUuid;
  if (technicianUuid) baseParams.technicianUuid = technicianUuid;
  if (categoryUuid) baseParams.categoryUuid = categoryUuid;

  const reportQuery = useQuery<WorkOrderReportResponse>({
    queryKey: ['reports', 'work-orders', baseParams, page],
    queryFn: async () => {
      const { data } = await apiClient.get<WorkOrderReportResponse>(
        '/reports/work-orders',
        { params: { ...baseParams, page, limit: 20 } },
      );
      return data;
    },
    enabled: tab === 'work-orders',
  });

  const teamPerfQuery = useQuery<PerformanceReportResponse>({
    queryKey: ['dashboard', 'team-performance', baseParams],
    queryFn: async () => {
      const { data } = await apiClient.get<PerformanceReportResponse>(
        '/dashboard/team-performance',
        { params: baseParams },
      );
      return data;
    },
    enabled: tab === 'performance',
  });

  const techPerfQuery = useQuery<PerformanceReportResponse>({
    queryKey: ['dashboard', 'technician-performance', baseParams],
    queryFn: async () => {
      const { data } = await apiClient.get<PerformanceReportResponse>(
        '/dashboard/technician-performance',
        { params: baseParams },
      );
      return data;
    },
    enabled: tab === 'performance',
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const response = await apiClient.get<Blob>('/reports/work-orders/export', {
        params: { ...baseParams, format: 'csv' },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `work-orders-${startDate || 'all'}-to-${endDate || 'now'}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      notifySuccess('CSV export downloaded.');
    } catch (error) {
      notifyError(getApiErrorMessage(error, 'Failed to export CSV.'));
    } finally {
      setExporting(false);
    }
  };

  const reportMeta = reportQuery.data?.report.meta;
  const rows = reportQuery.data?.report.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-600">
            Filtered work order reporting, CSV export, and team/technician
            workload metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Report views"
            className="inline-flex rounded-md border border-slate-200 bg-white p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'work-orders'}
              onClick={() => setTab('work-orders')}
              className={`min-h-10 sm:min-h-0 sm:h-8 rounded-sm px-3 text-xs font-medium cursor-pointer ${
                tab === 'work-orders'
                  ? 'bg-[#0F4C81] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Work Order Report
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'performance'}
              onClick={() => setTab('performance')}
              className={`min-h-10 sm:min-h-0 sm:h-8 rounded-sm px-3 text-xs font-medium cursor-pointer ${
                tab === 'performance'
                  ? 'bg-[#0F4C81] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Team &amp; Technician
            </button>
          </div>

          <Button onClick={handleExportCsv} disabled={exporting}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label="Search report"
              placeholder="Search ticket number or subject..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <Input
            aria-label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
          />
          <Input
            aria-label="End date"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as WorkOrderStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            {Object.values(WorkOrderStatus).map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value as WorkOrderPriority | '');
              setPage(1);
            }}
          >
            <option value="">All Priorities</option>
            {Object.values(WorkOrderPriority).map((pr) => (
              <option key={pr} value={pr}>
                {PRIORITY_LABELS[pr]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by team"
            value={teamUuid}
            onChange={(e) => {
              setTeamUuid(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Teams</option>
            {(teamsQuery.data ?? []).map((t) => (
              <option key={t.uuid} value={t.uuid}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by category"
            value={categoryUuid}
            onChange={(e) => {
              setCategoryUuid(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {(categoriesQuery.data ?? []).map((c) => (
              <option key={c.uuid} value={c.uuid}>
                {c.name}
              </option>
            ))}
          </Select>
          {allowUserList ? (
            <Select
              aria-label="Filter by technician"
              value={technicianUuid}
              onChange={(e) => {
                setTechnicianUuid(e.target.value);
                setPage(1);
              }}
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
          ) : null}
        </div>
      </Card>

      {tab === 'work-orders' ? (
        reportQuery.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : reportQuery.isError ? (
          <ErrorState
            message={getApiErrorMessage(
              reportQuery.error,
              'Failed to load work order report.',
            )}
            onRetry={() => void reportQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No matching records"
            description="Adjust filters to inspect or export work order records."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Showing {rows.length} of {reportMeta?.total ?? rows.length} records
                (CSV export includes all filtered rows)
              </span>
              <span>Timezone: Asia/Jakarta</span>
            </div>
            <div
              role="region"
              aria-label="Work order report table"
              tabIndex={0}
              className="overflow-x-auto"
            >
              <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                <thead className="bg-slate-50 font-semibold text-slate-600 uppercase">
                  <tr className="border-b border-slate-200">
                    <th scope="col" className="px-3 py-3">
                      Ticket
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Subject
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Priority
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Category
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Team / Assignee
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Asset
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Created
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Resolved
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((row) => (
                    <tr key={row.uuid} className="hover:bg-slate-50/80">
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#0F4C81]">
                        <Link
                          href={`/work-orders/${row.uuid}`}
                          className="hover:underline"
                        >
                          {row.workOrderNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {row.subject}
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
                      <td className="px-3 py-2.5 text-slate-700">
                        {row.categoryName}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {row.teamName ?? '—'} · {row.assigneeName ?? 'Unassigned'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {row.assetCode ?? '—'}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-slate-600">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-slate-600">
                        {formatDateTime(row.resolvedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {reportMeta && reportMeta.totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
                <span>
                  Page {reportMeta.page} of {reportMeta.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={reportMeta.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={reportMeta.page >= reportMeta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>
        )
      ) : (
        <div className="space-y-6">
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C81]" aria-hidden="true" />
            <div className="space-y-1">
              <p>
                {teamPerfQuery.data?.disclaimer ??
                  'Active workload uses current assignment; resolved metrics use the assignment snapshot captured at RESOLVED transition.'}
              </p>
              {teamPerfQuery.data && teamPerfQuery.data.legacyFallbackCount > 0 ? (
                <p className="font-medium text-amber-900">
                  Legacy fallback active on {teamPerfQuery.data.legacyFallbackCount}{' '}
                  record(s) without captured snapshot.
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Team Workload vs Resolved
                </h2>
                <p className="text-xs text-slate-600">
                  Top teams by active, overdue, and resolved count
                </p>
              </div>
              {teamPerfQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <PerformanceComparisonChart
                  rows={teamPerfQuery.data?.rows ?? []}
                  ariaLabel="Team workload versus resolved comparison chart"
                />
              )}
            </Card>
            <Card className="p-5">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Technician Workload vs Resolved
                </h2>
                <p className="text-xs text-slate-600">
                  Top technicians by active, overdue, and resolved count
                </p>
              </div>
              {techPerfQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <PerformanceComparisonChart
                  rows={techPerfQuery.data?.rows ?? []}
                  ariaLabel="Technician workload versus resolved comparison chart"
                />
              )}
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <PerformanceTableCard
              title="Team Workload & Resolution"
              query={teamPerfQuery}
            />
            <PerformanceTableCard
              title="Technician Workload & Resolution"
              query={techPerfQuery}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function PerformanceTableCard({
  title,
  query,
}: {
  title: string;
  query: ReturnType<typeof useQuery<PerformanceReportResponse>>;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      </div>
      {query.isLoading ? (
        <div className="p-4">
          <Skeleton className="h-44 w-full" />
        </div>
      ) : query.isError ? (
        <div className="p-4">
          <ErrorState
            message={getApiErrorMessage(query.error, `Failed to load ${title}.`)}
            onRetry={() => void query.refetch()}
          />
        </div>
      ) : (query.data?.rows.length ?? 0) === 0 ? (
        <div className="p-4">
          <EmptyState
            title="No records"
            description="No work orders match the active filters."
          />
        </div>
      ) : (
        <div
          role="region"
          aria-label={title}
          tabIndex={0}
          className="overflow-x-auto"
        >
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600 uppercase">
              <tr className="border-b border-slate-200">
                <th scope="col" className="px-3 py-2.5">
                  Name
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Active
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Overdue
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Resolved
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Avg Min (Samples)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {query.data?.rows.map((row) => (
                <tr key={row.uuid ?? row.name} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {row.name}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.activeWorkload}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-red-700">
                    {row.overdueWorkload}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.resolvedCount}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.averageResolutionMinutes !== null
                      ? `${row.averageResolutionMinutes} (${row.resolutionSampleCount})`
                      : `N/A (${row.resolutionSampleCount})`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
