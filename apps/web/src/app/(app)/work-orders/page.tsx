'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  Columns3,
  Plus,
  Search,
  TableProperties,
} from 'lucide-react';
import {
  WorkOrderPriority,
  WorkOrderStatus,
  type WorkOrderSummary,
} from '@ssm/shared-types';
import { getApiErrorMessage } from '@/lib/api-client';
import { PRIORITY_LABELS, STATUS_LABELS, formatDateTime } from '@/lib/format';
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
import {
  useCategoriesListQuery,
  useWorkOrdersQuery,
} from '@/features/work-orders/api';
import { CreateWorkOrderModal } from '@/features/work-orders/create-work-order-modal';

const columnHelper = createColumnHelper<WorkOrderSummary>();

const KANBAN_STATUSES: WorkOrderStatus[] = [
  WorkOrderStatus.OPEN,
  WorkOrderStatus.ASSIGNED,
  WorkOrderStatus.IN_PROGRESS,
  WorkOrderStatus.ON_HOLD,
  WorkOrderStatus.RESOLVED,
  WorkOrderStatus.CLOSED,
];

function WorkOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [status, setStatus] = useState<WorkOrderStatus | ''>(
    (searchParams.get('status') as WorkOrderStatus) ?? '',
  );
  const [priority, setPriority] = useState<WorkOrderPriority | ''>(
    (searchParams.get('priority') as WorkOrderPriority) ?? '',
  );
  const [categoryUuid, setCategoryUuid] = useState(
    searchParams.get('categoryUuid') ?? '',
  );
  const [overdue, setOverdue] = useState(
    searchParams.get('overdue') === 'true',
  );
  const [createOpen, setCreateOpen] = useState(
    searchParams.get('create') === '1',
  );

  const categoriesQuery = useCategoriesListQuery();
  const limit = viewMode === 'kanban' ? 50 : 20;

  const workOrdersQuery = useWorkOrdersQuery({
    page: viewMode === 'kanban' ? 1 : page,
    limit,
    search: search.trim() || undefined,
    status,
    priority,
    categoryUuid: categoryUuid || undefined,
    overdue,
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor('workOrderNumber', {
        header: 'Ticket',
        cell: (info) => (
          <Link
            href={`/work-orders/${info.row.original.uuid}`}
            className="font-mono text-xs font-semibold text-[#0F4C81] hover:underline"
          >
            {info.getValue()}
          </Link>
        ),
      }),
      columnHelper.accessor('subject', {
        header: 'Subject',
        cell: (info) => {
          const wo = info.row.original;
          return (
            <div className="min-w-[200px]">
              <Link
                href={`/work-orders/${wo.uuid}`}
                className="font-medium text-slate-900 hover:text-[#0F4C81]"
              >
                {info.getValue()}
              </Link>
              <p className="text-xs text-slate-600">
                {wo.category.name}
                {wo.asset ? ` · ${wo.asset.assetCode}` : ''}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => (
          <WorkOrderStatusBadge
            status={info.getValue()}
            isOverdue={info.row.original.isOverdue}
          />
        ),
      }),
      columnHelper.accessor('priority', {
        header: 'Priority',
        cell: (info) => <WorkOrderPriorityBadge priority={info.getValue()} />,
      }),
      columnHelper.accessor('assignee', {
        header: 'Assignee',
        cell: (info) => {
          const assignee = info.getValue();
          return (
            <span className="text-xs text-slate-700">
              {assignee ? assignee.name : 'Unassigned'}
            </span>
          );
        },
      }),
      columnHelper.accessor('dueDate', {
        header: 'Due Date',
        cell: (info) => (
          <span className="text-xs text-slate-600 tabular-nums">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('createdAt', {
        header: 'Created',
        cell: (info) => (
          <span className="text-xs text-slate-600 tabular-nums">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
    ],
    [],
  );

  const items = workOrdersQuery.data?.data ?? [];
  const meta = workOrdersQuery.data?.meta;

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPriority('');
    setCategoryUuid('');
    setOverdue(false);
    setPage(1);
    if (searchParamsKey) {
      router.replace('/work-orders');
    }
  };

  const hasFilters = Boolean(
    search || status || priority || categoryUuid || overdue,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Work Orders
          </h1>
          <p className="text-sm text-slate-600">
            Track, filter, and dispatch maintenance requests across PT Prima
            Teknik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex rounded-md border border-slate-200 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#0F4C81] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <TableProperties className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#0F4C81] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kanban</span>
            </button>
          </div>

          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Work Order</span>
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label="Search work orders"
              placeholder="Search ticket number or subject..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>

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
            aria-label="Filter by category"
            value={categoryUuid}
            onChange={(e) => {
              setCategoryUuid(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {(categoriesQuery.data ?? []).map((cat) => (
              <option key={cat.uuid} value={cat.uuid}>
                {cat.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overdue}
              onChange={(e) => {
                setOverdue(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 accent-[#0F4C81]"
            />
            <span>Overdue only</span>
          </label>

          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          ) : null}
        </div>
      </Card>

      {workOrdersQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : workOrdersQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            workOrdersQuery.error,
            'Failed to load work orders.',
          )}
          onRetry={() => void workOrdersQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No work orders found"
          description="Try clearing filters or create a new maintenance work order."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Work Order</span>
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <div
            role="region"
            aria-label="Work orders table"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className="border-b border-slate-200"
                  >
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col" className="px-4 py-3">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-top">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      ) : (
        <div
          role="region"
          aria-label="Work orders kanban board"
          className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-3"
        >
          {KANBAN_STATUSES.map((colStatus) => {
            const columnItems = items.filter((wo) => wo.status === colStatus);
            return (
              <Card key={colStatus} className="flex flex-col bg-slate-50/70 p-3">
                <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-semibold tracking-wide text-slate-800 uppercase">
                    {STATUS_LABELS[colStatus]}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums border border-slate-200">
                    {columnItems.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {columnItems.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No tickets
                    </p>
                  ) : (
                    columnItems.map((wo) => (
                      <Link
                        key={wo.uuid}
                        href={`/work-orders/${wo.uuid}`}
                        className="block rounded-lg border border-slate-200 bg-white p-3 shadow-2xs transition-colors hover:border-[#0F4C81]"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#0F4C81]">
                            {wo.workOrderNumber}
                          </span>
                          <WorkOrderPriorityBadge priority={wo.priority} />
                        </div>
                        <p className="line-clamp-2 text-sm font-medium text-slate-900">
                          {wo.subject}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                          <span>{wo.assignee ? wo.assignee.name : 'Unassigned'}</span>
                          {wo.isOverdue ? (
                            <span className="font-semibold text-red-700">
                              Overdue
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <CreateWorkOrderModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(uuid) => router.push(`/work-orders/${uuid}`)}
      />
    </div>
  );
}

function WorkOrdersRouteSync() {
  const searchParams = useSearchParams();
  return <WorkOrdersContent key={searchParams.toString()} />;
}

export default function WorkOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <WorkOrdersRouteSync />
    </Suspense>
  );
}
