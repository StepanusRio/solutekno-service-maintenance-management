'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, Plus } from 'lucide-react';
import type { CategorySummary } from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { canWriteTeamsOrCategories } from '@/lib/permissions';
import { ModalDialog } from '@/components/ui/modal-dialog';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { useToast } from '@/components/providers';
import { useCategoriesListQuery } from '@/features/work-orders/api';

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(120),
  description: z.string().max(500).optional(),
  isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export default function CategoriesAdministrationPage() {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const { notifySuccess, notifyError } = useToast();
  const [modalCategory, setModalCategory] = useState<
    CategorySummary | null | 'create'
  >(null);

  const allowWrite = canWriteTeamsOrCategories(currentUser?.role);
  const categoriesQuery = useCategoriesListQuery();

  const saveMutation = useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      const payload = {
        name: values.name,
        description: values.description?.trim() || undefined,
        isActive: values.isActive,
      };
      if (modalCategory && modalCategory !== 'create') {
        const { data } = await apiClient.patch<CategorySummary>(
          `/categories/${modalCategory.uuid}`,
          payload,
        );
        return data;
      }
      const { data } = await apiClient.post<CategorySummary>(
        '/categories',
        payload,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      notifySuccess(
        modalCategory === 'create' ? 'Category created.' : 'Category updated.',
      );
      setModalCategory(null);
    },
    onError: (err) => {
      notifyError(getApiErrorMessage(err, 'Failed to save category.'));
    },
  });

  const categories = categoriesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Service Categories
          </h1>
          <p className="text-sm text-slate-600">
            {allowWrite
              ? 'Define and manage work order & asset service categories.'
              : 'Read-only directory of maintenance categories.'}
          </p>
        </div>

        {allowWrite ? (
          <Button onClick={() => setModalCategory('create')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Category</span>
          </Button>
        ) : null}
      </div>

      {categoriesQuery.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : categoriesQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            categoriesQuery.error,
            'Failed to load categories.',
          )}
          onRetry={() => void categoriesQuery.refetch()}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          title="No categories found"
          description="Create a category to classify work orders and assets."
        />
      ) : (
        <Card className="overflow-hidden">
          <div
            role="region"
            aria-label="Categories table"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr className="border-b border-slate-200">
                  <th scope="col" className="px-4 py-3">
                    Category Name
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Description
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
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
                {categories.map((cat) => (
                  <tr key={cat.uuid} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {cat.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {cat.description ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                            : 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {formatDateTime(cat.updatedAt)}
                    </td>
                    {allowWrite ? (
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setModalCategory(cat)}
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
        </Card>
      )}

      <CategoryFormModal
        category={modalCategory}
        isSubmitting={saveMutation.isPending}
        onClose={() => setModalCategory(null)}
        onSubmit={(values) => saveMutation.mutate(values)}
      />
    </div>
  );
}

function CategoryFormModal({
  category,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  category: CategorySummary | null | 'create';
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: CategoryFormValues) => void;
}) {
  const isEditing = Boolean(category && category !== 'create');
  const editingCategory = category && category !== 'create' ? category : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', isActive: true },
  });

  useEffect(() => {
    if (editingCategory) {
      reset({
        name: editingCategory.name,
        description: editingCategory.description ?? '',
        isActive: editingCategory.isActive,
      });
    } else if (category === 'create') {
      reset({ name: '', description: '', isActive: true });
    }
  }, [category, editingCategory, reset]);

  return (
    <ModalDialog
      open={Boolean(category)}
      onClose={onClose}
      title={isEditing ? `Edit ${editingCategory?.name}` : 'Create Category'}
      description="Maintain category name, description, and active status."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="cat-name"
            className="block text-sm font-medium text-slate-800"
          >
            Category Name
          </label>
          <Input id="cat-name" {...register('name')} />
          {errors.name ? (
            <p className="text-xs text-red-700">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="cat-desc"
            className="block text-sm font-medium text-slate-800"
          >
            Description (Optional)
          </label>
          <Textarea id="cat-desc" {...register('description')} />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            {...register('isActive')}
            className="h-4 w-4 rounded border-slate-300 accent-[#0F4C81]"
          />
          <span>Active category</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
