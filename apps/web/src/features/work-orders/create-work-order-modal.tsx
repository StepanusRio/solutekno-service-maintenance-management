'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { WorkOrderPriority } from '@ssm/shared-types';
import { getApiErrorMessage } from '@/lib/api-client';
import { PRIORITY_LABELS } from '@/lib/format';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/providers';
import {
  useAssetsListQuery,
  useCategoriesListQuery,
  useCreateWorkOrderMutation,
} from './api';

const createWorkOrderSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
  description: z.string().trim().min(5, 'Description must be at least 5 characters'),
  categoryUuid: z.string().min(1, 'Category is required'),
  priority: z.nativeEnum(WorkOrderPriority),
  assetUuid: z.string().optional(),
  dueDate: z.string().optional(),
});

type CreateWorkOrderForm = z.infer<typeof createWorkOrderSchema>;

export function CreateWorkOrderModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (uuid: string) => void;
}) {
  const { notifySuccess, notifyError } = useToast();
  const categoriesQuery = useCategoriesListQuery();
  const assetsQuery = useAssetsListQuery();
  const createMutation = useCreateWorkOrderMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateWorkOrderForm>({
    resolver: zodResolver(createWorkOrderSchema),
    defaultValues: {
      subject: '',
      description: '',
      categoryUuid: '',
      priority: WorkOrderPriority.MEDIUM,
      assetUuid: '',
      dueDate: '',
    },
  });

  useEffect(() => {
    if (!open) {
      reset();
    }
  }, [open, reset]);

  const activeCategories = (categoriesQuery.data ?? []).filter((c) => c.isActive);
  const assets = assetsQuery.data ?? [];

  const onSubmit = async (values: CreateWorkOrderForm) => {
    try {
      const created = await createMutation.mutateAsync({
        subject: values.subject,
        description: values.description,
        categoryUuid: values.categoryUuid,
        priority: values.priority,
        assetUuid: values.assetUuid || undefined,
        dueDate: values.dueDate
          ? new Date(values.dueDate).toISOString()
          : undefined,
      });
      notifySuccess(`Created ${created.workOrderNumber}`);
      onClose();
      onCreated?.(created.uuid);
    } catch (error) {
      notifyError(getApiErrorMessage(error, 'Failed to create work order.'));
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Create Work Order"
      description="Submit a new service or maintenance request."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor="wo-subject"
            className="block text-sm font-medium text-slate-800"
          >
            Subject
          </label>
          <Input
            id="wo-subject"
            placeholder="e.g. Chiller compressor vibration alert"
            {...register('subject')}
          />
          {errors.subject ? (
            <p className="text-xs text-red-700">{errors.subject.message}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="wo-category"
              className="block text-sm font-medium text-slate-800"
            >
              Category
            </label>
            <Select id="wo-category" {...register('categoryUuid')}>
              <option value="">Select category</option>
              {activeCategories.map((cat) => (
                <option key={cat.uuid} value={cat.uuid}>
                  {cat.name}
                </option>
              ))}
            </Select>
            {errors.categoryUuid ? (
              <p className="text-xs text-red-700">
                {errors.categoryUuid.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="wo-priority"
              className="block text-sm font-medium text-slate-800"
            >
              Priority
            </label>
            <Select id="wo-priority" {...register('priority')}>
              {Object.values(WorkOrderPriority).map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="wo-asset"
              className="block text-sm font-medium text-slate-800"
            >
              Related Asset (Optional)
            </label>
            <Select id="wo-asset" {...register('assetUuid')}>
              <option value="">None</option>
              {assets.map((asset) => (
                <option key={asset.uuid} value={asset.uuid}>
                  {asset.assetCode} · {asset.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="wo-due"
              className="block text-sm font-medium text-slate-800"
            >
              Due Date (Optional)
            </label>
            <Input
              id="wo-due"
              type="datetime-local"
              {...register('dueDate')}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="wo-description"
            className="block text-sm font-medium text-slate-800"
          >
            Description
          </label>
          <Textarea
            id="wo-description"
            placeholder="Describe symptoms, location, safety notes, or failure details..."
            {...register('description')}
          />
          {errors.description ? (
            <p className="text-xs text-red-700">{errors.description.message}</p>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Submitting...' : 'Create Work Order'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
