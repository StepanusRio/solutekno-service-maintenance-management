'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import type {
  AssetSummary,
  AssetWorkOrderSummary,
  PaginatedResponse,
} from '@ssm/shared-types';
import { apiClient, getApiErrorMessage, getApiErrorStatus } from '@/lib/api-client';
import {
  isSupportedErrorCode,
  isValidUuid,
} from '@/components/errors/error-codes';
import { StatusFallbackView } from '@/components/errors/status-fallback-view';
import { formatDateTime } from '@/lib/format';
import {
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
} from '@/components/ui/primitives';
import {
  AssetConditionBadge,
  WorkOrderPriorityBadge,
  WorkOrderStatusBadge,
} from '@/components/ui/status-badges';

function AssetDetailContent() {
  const params = useParams<{ id: string }>();
  const uuid = params.id;
  const validUuid = isValidUuid(uuid);

  const assetQuery = useQuery<AssetSummary>({
    queryKey: ['asset', uuid],
    queryFn: async () => {
      const { data } = await apiClient.get<AssetSummary>(`/assets/${uuid}`);
      return data;
    },
    enabled: validUuid,
  });

  const historyQuery = useQuery<PaginatedResponse<AssetWorkOrderSummary>>({
    queryKey: ['asset-work-orders', uuid],
    queryFn: async () => {
      const { data } = await apiClient.get<
        PaginatedResponse<AssetWorkOrderSummary>
      >(`/assets/${uuid}/work-orders`, { params: { limit: 50 } });
      return data;
    },
    enabled: validUuid,
  });

  if (!validUuid) {
    notFound();
  }

  if (assetQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (assetQuery.isError || !assetQuery.data) {
    const statusCode = getApiErrorStatus(assetQuery.error);
    if (statusCode === 404 || statusCode === 400 || !assetQuery.isError) {
      notFound();
    }
    if (statusCode && isSupportedErrorCode(statusCode)) {
      return (
        <StatusFallbackView
          code={statusCode}
          onRetry={() => void assetQuery.refetch()}
        />
      );
    }

    return (
      <div className="space-y-4">
        <Link
          href="/assets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C81] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Assets</span>
        </Link>
        <ErrorState
          statusCode={statusCode}
          message={getApiErrorMessage(
            assetQuery.error,
            'Failed to load asset details.',
          )}
          onRetry={() => void assetQuery.refetch()}
        />
      </div>
    );
  }

  const asset = assetQuery.data;
  const workOrders = historyQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/assets"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C81] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Assets</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-bold text-[#0F4C81]">
            {asset.assetCode}
          </span>
          <AssetConditionBadge condition={asset.condition} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {asset.name}
        </h1>
      </div>

      <Card className="p-5">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Location
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {asset.location}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Category
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {asset.category ? asset.category.name : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Created
            </dt>
            <dd className="mt-1 text-slate-700 tabular-nums">
              {formatDateTime(asset.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Last Updated
            </dt>
            <dd className="mt-1 text-slate-700 tabular-nums">
              {formatDateTime(asset.updatedAt)}
            </dd>
          </div>
        </dl>
        {asset.description ? (
          <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-700">
            {asset.description}
          </p>
        ) : null}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Linked Work Order History
          </h2>
          <p className="text-xs text-slate-600">
            Maintenance tickets associated with {asset.assetCode}
          </p>
        </div>

        {historyQuery.isLoading ? (
          <div className="p-5">
            <Skeleton className="h-40 w-full" />
          </div>
        ) : historyQuery.isError ? (
          <div className="p-5">
            <ErrorState
              message={getApiErrorMessage(
                historyQuery.error,
                'Failed to load asset work order history.',
              )}
              onRetry={() => void historyQuery.refetch()}
            />
          </div>
        ) : workOrders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No maintenance history yet"
              description="Work orders linked to this asset will appear here."
            />
          </div>
        ) : (
          <div
            role="region"
            aria-label="Asset work order history"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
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
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {workOrders.map((wo) => (
                  <tr key={wo.uuid} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F4C81]">
                      <Link
                        href={`/work-orders/${wo.uuid}`}
                        className="hover:underline"
                      >
                        {wo.workOrderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link
                        href={`/work-orders/${wo.uuid}`}
                        className="hover:text-[#0F4C81]"
                      >
                        {wo.subject}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <WorkOrderStatusBadge status={wo.status} />
                    </td>
                    <td className="px-4 py-3">
                      <WorkOrderPriorityBadge priority={wo.priority} />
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
    </div>
  );
}

export default function AssetDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <AssetDetailContent />
    </Suspense>
  );
}
