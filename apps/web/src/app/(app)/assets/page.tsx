'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, Plus, Search } from 'lucide-react';
import {
  AssetCondition,
  type AssetSummary,
  type PaginatedResponse,
} from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import { CONDITION_LABELS, formatDateTime } from '@/lib/format';
import { canWriteAssets } from '@/lib/permissions';
import { ModalDialog } from '@/components/ui/modal-dialog';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { AssetConditionBadge } from '@/components/ui/status-badges';
import { useToast } from '@/components/providers';
import { useCategoriesListQuery } from '@/features/work-orders/api';

const assetSchema = z.object({
  assetCode: z.string().trim().min(2, 'Asset code is required').max(50),
  name: z.string().trim().min(2, 'Name is required').max(150),
  location: z.string().trim().min(2, 'Location is required').max(150),
  categoryUuid: z.string().optional(),
  condition: z.nativeEnum(AssetCondition),
  description: z.string().optional(),
});

type AssetFormValues = z.infer<typeof assetSchema>;

function AssetsContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const { notifySuccess, notifyError } = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [condition, setCondition] = useState<AssetCondition | ''>(
    (searchParams.get('condition') as AssetCondition) ?? '',
  );
  const [categoryUuid, setCategoryUuid] = useState('');
  const [modalAsset, setModalAsset] = useState<AssetSummary | null | 'create'>(
    null,
  );

  const allowWrite = canWriteAssets(user?.role);
  const categoriesQuery = useCategoriesListQuery();

  const assetsQuery = useQuery<PaginatedResponse<AssetSummary>>({
    queryKey: ['assets', 'list', page, search, condition, categoryUuid],
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (search.trim()) params.search = search.trim();
      if (condition) params.condition = condition;
      if (categoryUuid) params.categoryUuid = categoryUuid;
      const { data } = await apiClient.get<PaginatedResponse<AssetSummary>>(
        '/assets',
        { params },
      );
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: AssetFormValues) => {
      const payload = {
        assetCode: values.assetCode,
        name: values.name,
        location: values.location,
        categoryUuid: values.categoryUuid || undefined,
        condition: values.condition,
        description: values.description?.trim() || undefined,
      };
      if (modalAsset && modalAsset !== 'create') {
        const { data } = await apiClient.patch<AssetSummary>(
          `/assets/${modalAsset.uuid}`,
          payload,
        );
        return data;
      }
      const { data } = await apiClient.post<AssetSummary>('/assets', payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notifySuccess(
        modalAsset === 'create' ? 'Asset registered.' : 'Asset updated.',
      );
      setModalAsset(null);
    },
    onError: (err) => {
      notifyError(getApiErrorMessage(err, 'Failed to save asset.'));
    },
  });

  const items = assetsQuery.data?.data ?? [];
  const meta = assetsQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Assets &amp; Equipment
          </h1>
          <p className="text-sm text-slate-600">
            Facility machinery, HVAC units, and maintenance history registry.
          </p>
        </div>

        {allowWrite ? (
          <Button onClick={() => setModalAsset('create')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Register Asset</span>
          </Button>
        ) : null}
      </div>

      <Card className="grid gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search
            className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <Input
            aria-label="Search assets"
            placeholder="Search asset code, name, or location..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <Select
          aria-label="Filter by condition"
          value={condition}
          onChange={(e) => {
            setCondition(e.target.value as AssetCondition | '');
            setPage(1);
          }}
        >
          <option value="">All Conditions</option>
          {Object.values(AssetCondition).map((cond) => (
            <option key={cond} value={cond}>
              {CONDITION_LABELS[cond]}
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
      </Card>

      {assetsQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : assetsQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            assetsQuery.error,
            'Failed to load assets.',
          )}
          onRetry={() => void assetsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No assets found"
          description="Adjust your search filters or register a new equipment asset."
        />
      ) : (
        <Card className="overflow-hidden">
          <div
            role="region"
            aria-label="Assets table"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr className="border-b border-slate-200">
                  <th scope="col" className="px-4 py-3">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Equipment Name
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Location
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Condition
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Updated
                  </th>
                  {allowWrite ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      Action
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((asset) => (
                  <tr
                    key={asset.uuid}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F4C81]">
                      <Link
                        href={`/assets/${asset.uuid}`}
                        className="hover:underline"
                      >
                        {asset.assetCode}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link
                        href={`/assets/${asset.uuid}`}
                        className="hover:text-[#0F4C81]"
                      >
                        {asset.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {asset.category ? asset.category.name : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {asset.location}
                    </td>
                    <td className="px-4 py-3">
                      <AssetConditionBadge condition={asset.condition} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {formatDateTime(asset.updatedAt)}
                    </td>
                    {allowWrite ? (
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setModalAsset(asset)}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                      </td>
                    ) : null}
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
      )}

      <AssetFormModal
        asset={modalAsset}
        categories={categoriesQuery.data ?? []}
        isSubmitting={saveMutation.isPending}
        onClose={() => setModalAsset(null)}
        onSubmit={(values) => saveMutation.mutate(values)}
      />
    </div>
  );
}

function AssetFormModal({
  asset,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  asset: AssetSummary | null | 'create';
  categories: { uuid: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: AssetFormValues) => void;
}) {
  const isEditing = Boolean(asset && asset !== 'create');
  const editingAsset = asset && asset !== 'create' ? asset : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AssetFormValues>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      assetCode: '',
      name: '',
      location: '',
      categoryUuid: '',
      condition: AssetCondition.OPERATIONAL,
      description: '',
    },
  });

  useEffect(() => {
    if (editingAsset) {
      reset({
        assetCode: editingAsset.assetCode,
        name: editingAsset.name,
        location: editingAsset.location,
        categoryUuid: editingAsset.category?.uuid ?? '',
        condition: editingAsset.condition,
        description: editingAsset.description ?? '',
      });
    } else if (asset === 'create') {
      reset({
        assetCode: '',
        name: '',
        location: '',
        categoryUuid: '',
        condition: AssetCondition.OPERATIONAL,
        description: '',
      });
    }
  }, [asset, editingAsset, reset]);

  return (
    <ModalDialog
      open={Boolean(asset)}
      onClose={onClose}
      title={isEditing ? `Edit ${editingAsset?.assetCode}` : 'Register Asset'}
      description="Maintain accurate equipment codes, location, and condition status."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="asset-code"
              className="block text-sm font-medium text-slate-800"
            >
              Asset Code
            </label>
            <Input
              id="asset-code"
              placeholder="e.g. HVAC-CH-01"
              {...register('assetCode')}
            />
            {errors.assetCode ? (
              <p className="text-xs text-red-700">{errors.assetCode.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="asset-condition"
              className="block text-sm font-medium text-slate-800"
            >
              Condition
            </label>
            <Select id="asset-condition" {...register('condition')}>
              {Object.values(AssetCondition).map((cond) => (
                <option key={cond} value={cond}>
                  {CONDITION_LABELS[cond]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="asset-name"
            className="block text-sm font-medium text-slate-800"
          >
            Asset Name
          </label>
          <Input
            id="asset-name"
            placeholder="e.g. Main Building Chiller Unit 1"
            {...register('name')}
          />
          {errors.name ? (
            <p className="text-xs text-red-700">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="asset-location"
              className="block text-sm font-medium text-slate-800"
            >
              Location
            </label>
            <Input
              id="asset-location"
              placeholder="e.g. Rooftop Plant A"
              {...register('location')}
            />
            {errors.location ? (
              <p className="text-xs text-red-700">{errors.location.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="asset-category"
              className="block text-sm font-medium text-slate-800"
            >
              Category
            </label>
            <Select id="asset-category" {...register('categoryUuid')}>
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.uuid} value={cat.uuid}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="asset-description"
            className="block text-sm font-medium text-slate-800"
          >
            Notes / Specifications (Optional)
          </label>
          <Textarea id="asset-description" {...register('description')} />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Asset'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

function AssetsRouteSync() {
  const searchParams = useSearchParams();
  return <AssetsContent key={searchParams.toString()} />;
}

export default function AssetsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-72 w-full" />}>
      <AssetsRouteSync />
    </Suspense>
  );
}
