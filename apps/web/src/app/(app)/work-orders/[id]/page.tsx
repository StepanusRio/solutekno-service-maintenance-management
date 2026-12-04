'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRightLeft,
  Clock,
  Edit3,
  MessageSquarePlus,
  UserCheck,
} from 'lucide-react';
import {
  WorkOrderPriority,
  WorkOrderStatus,
  type WorkOrderSummary,
} from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import { getApiErrorMessage, getApiErrorStatus } from '@/lib/api-client';
import {
  ACTIVITY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatDateTime,
} from '@/lib/format';
import {
  canAssignWorkOrder,
  canEditWorkOrder,
  canReadUsers,
  getAllowedNextStatuses,
} from '@/lib/permissions';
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
import {
  WorkOrderPriorityBadge,
  WorkOrderStatusBadge,
} from '@/components/ui/status-badges';
import {
  isSupportedErrorCode,
  isValidUuid,
} from '@/components/errors/error-codes';
import { StatusFallbackView } from '@/components/errors/status-fallback-view';
import { useToast } from '@/components/providers';
import {
  useAddWorkOrderNoteMutation,
  useAssetsListQuery,
  useAssignWorkOrderMutation,
  useCategoriesListQuery,
  useTeamsListQuery,
  useTransitionWorkOrderMutation,
  useUpdateWorkOrderMutation,
  useUsersListQuery,
  useWorkOrderActivitiesQuery,
  useWorkOrderDetailQuery,
} from '@/features/work-orders/api';

const assignSchema = z.object({
  assigneeUuid: z.string().optional(),
  teamUuid: z.string().optional(),
  note: z.string().max(500).optional(),
});
type AssignFormValues = z.infer<typeof assignSchema>;

const transitionSchema = z
  .object({
    status: z.nativeEnum(WorkOrderStatus),
    resolutionSummary: z.string().optional(),
    reason: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.status === WorkOrderStatus.RESOLVED &&
      (!val.resolutionSummary || val.resolutionSummary.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['resolutionSummary'],
        message: 'Resolution summary (min 5 characters) is required when resolving.',
      });
    }
    if (
      val.status === WorkOrderStatus.CANCELLED &&
      (!val.reason || val.reason.trim().length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Please provide a cancellation reason.',
      });
    }
  });
type TransitionFormValues = z.infer<typeof transitionSchema>;

const editSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
  description: z.string().trim().min(5, 'Description must be at least 5 characters'),
  categoryUuid: z.string().min(1, 'Category is required'),
  priority: z.nativeEnum(WorkOrderPriority),
  assetUuid: z.string().optional(),
  dueDate: z.string().optional(),
});
type EditFormValues = z.infer<typeof editSchema>;

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function WorkOrderDetailContent() {
  const params = useParams<{ id: string }>();
  const uuid = params.id;
  const validUuid = isValidUuid(uuid);
  const { data: user } = useCurrentUser();
  const { notifySuccess, notifyError } = useToast();

  const detailQuery = useWorkOrderDetailQuery(validUuid ? uuid : '');
  const activitiesQuery = useWorkOrderActivitiesQuery(
    validUuid ? uuid : '',
  );

  const [assignOpen, setAssignOpen] = useState(false);
  const [transitionTarget, setTransitionTarget] =
    useState<WorkOrderStatus | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [noteText, setNoteText] = useState('');

  const addNoteMutation = useAddWorkOrderNoteMutation(uuid);

  const wo = detailQuery.data;
  const allowAssign = wo ? canAssignWorkOrder(user, wo) : false;
  const allowEdit = wo ? canEditWorkOrder(user, wo) : false;
  const nextStatuses = wo ? getAllowedNextStatuses(user, wo) : [];

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    try {
      await addNoteMutation.mutateAsync(trimmed);
      setNoteText('');
      notifySuccess('Activity note added.');
    } catch (error) {
      notifyError(getApiErrorMessage(error, 'Failed to add activity note.'));
    }
  };

  if (!validUuid) {
    notFound();
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (detailQuery.isError || !wo) {
    const statusCode = getApiErrorStatus(detailQuery.error);
    if (statusCode === 404 || statusCode === 400 || !detailQuery.isError) {
      notFound();
    }
    if (statusCode && isSupportedErrorCode(statusCode)) {
      return (
        <StatusFallbackView
          code={statusCode}
          onRetry={() => void detailQuery.refetch()}
        />
      );
    }

    return (
      <div className="space-y-4">
        <Link
          href="/work-orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C81] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Work Orders</span>
        </Link>
        <ErrorState
          statusCode={statusCode}
          message={getApiErrorMessage(
            detailQuery.error,
            'Work order not found or inaccessible.',
          )}
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            href="/work-orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C81] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Work Orders</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-[#0F4C81]">
              {wo.workOrderNumber}
            </span>
            <WorkOrderStatusBadge status={wo.status} isOverdue={wo.isOverdue} />
            <WorkOrderPriorityBadge priority={wo.priority} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {wo.subject}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowAssign ? (
            <Button variant="outline" onClick={() => setAssignOpen(true)}>
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>{wo.assignee ? 'Reassign' : 'Assign'}</span>
            </Button>
          ) : null}

          {allowEdit ? (
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>Edit</span>
            </Button>
          ) : null}

          {nextStatuses.map((targetStatus) => (
            <Button
              key={targetStatus}
              variant={
                targetStatus === WorkOrderStatus.CANCELLED
                  ? 'danger'
                  : 'primary'
              }
              onClick={() => setTransitionTarget(targetStatus)}
            >
              <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
              <span>Mark {STATUS_LABELS[targetStatus]}</span>
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold text-slate-900">
              Description
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {wo.description}
            </p>

            {wo.resolutionSummary ? (
              <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50/70 p-4">
                <h3 className="text-xs font-semibold tracking-wide text-emerald-900 uppercase">
                  Resolution Summary
                </h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-950">
                  {wo.resolutionSummary}
                </p>
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Activity Timeline
            </h2>

            <form onSubmit={handleAddNote} className="mb-6 space-y-2.5">
              <label
                htmlFor="wo-note"
                className="block text-xs font-semibold tracking-wide text-slate-600 uppercase"
              >
                Add Work Note
              </label>
              <Textarea
                id="wo-note"
                placeholder="Write a field update, inspection finding, or handoff note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="min-h-20"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!noteText.trim() || addNoteMutation.isPending}
                >
                  <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {addNoteMutation.isPending ? 'Posting...' : 'Post Note'}
                  </span>
                </Button>
              </div>
            </form>

            {activitiesQuery.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : activitiesQuery.isError ? (
              <ErrorState
                message={getApiErrorMessage(
                  activitiesQuery.error,
                  'Failed to load activity log.',
                )}
                onRetry={() => void activitiesQuery.refetch()}
              />
            ) : (activitiesQuery.data?.length ?? 0) === 0 ? (
              <EmptyState
                title="No activity recorded yet"
                description="Status updates, assignments, and notes will appear here chronologically."
              />
            ) : (
              <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
                {activitiesQuery.data?.map((item) => (
                  <li key={item.uuid} className="relative space-y-1">
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0F4C81]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        {item.actor.name}{' '}
                        <span className="font-normal text-slate-600">
                          · {ACTIVITY_LABELS[item.activityType] ?? item.activityType}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    {item.description ? (
                      <p className="text-sm text-slate-700">{item.description}</p>
                    ) : null}
                    {item.previousValue || item.newValue ? (
                      <p className="font-mono text-xs text-slate-600">
                        {item.previousValue ? `${item.previousValue} → ` : ''}
                        {item.newValue ?? ''}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <Card className="h-fit p-5">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Ticket Metadata
          </h2>
          <dl className="divide-y divide-slate-100 text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Requester</dt>
              <dd className="text-right font-medium text-slate-900">
                {wo.requester.name}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Assignee</dt>
              <dd className="text-right font-medium text-slate-900">
                {wo.assignee ? wo.assignee.name : 'Unassigned'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Assigned Team</dt>
              <dd className="text-right font-medium text-slate-900">
                {wo.team ? wo.team.name : '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Category</dt>
              <dd className="text-right font-medium text-slate-900">
                {wo.category.name}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Asset</dt>
              <dd className="text-right font-medium text-slate-900">
                {wo.asset ? (
                  <Link
                    href={`/assets/${wo.asset.uuid}`}
                    className="text-[#0F4C81] hover:underline"
                  >
                    {wo.asset.assetCode} · {wo.asset.name}
                  </Link>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Due Date</dt>
              <dd className="text-right font-medium text-slate-900 tabular-nums">
                {formatDateTime(wo.dueDate)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Created</dt>
              <dd className="text-right text-slate-700 tabular-nums">
                {formatDateTime(wo.createdAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Resolved</dt>
              <dd className="text-right text-slate-700 tabular-nums">
                {formatDateTime(wo.resolvedAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-600">Closed</dt>
              <dd className="text-right text-slate-700 tabular-nums">
                {formatDateTime(wo.closedAt)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <AssignWorkOrderModal
        wo={wo}
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        canListUsers={canReadUsers(user?.role)}
      />

      <TransitionWorkOrderModal
        wo={wo}
        targetStatus={transitionTarget}
        onClose={() => setTransitionTarget(null)}
      />

      <EditWorkOrderModal
        wo={wo}
        open={editOpen}
        onClose={() => setEditOpen(false)}
      />
    </div>
  );
}

function AssignWorkOrderModal({
  wo,
  open,
  onClose,
  canListUsers,
}: {
  wo: WorkOrderSummary;
  open: boolean;
  onClose: () => void;
  canListUsers: boolean;
}) {
  const { notifySuccess, notifyError } = useToast();
  const usersQuery = useUsersListQuery(open && canListUsers);
  const teamsQuery = useTeamsListQuery(open);
  const assignMutation = useAssignWorkOrderMutation(wo.uuid);

  const { register, handleSubmit, reset } = useForm<AssignFormValues>({
    resolver: zodResolver(assignSchema),
    defaultValues: {
      assigneeUuid: wo.assignee?.uuid ?? '',
      teamUuid: wo.team?.uuid ?? '',
      note: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        assigneeUuid: wo.assignee?.uuid ?? '',
        teamUuid: wo.team?.uuid ?? '',
        note: '',
      });
    }
  }, [open, wo, reset]);

  const activeUsers = (usersQuery.data ?? []).filter((u) => u.isActive);
  const activeTeams = (teamsQuery.data ?? []).filter((t) => t.isActive);

  const onSubmit = async (values: AssignFormValues) => {
    try {
      await assignMutation.mutateAsync({
        assigneeUuid: values.assigneeUuid || null,
        teamUuid: values.teamUuid || null,
        note: values.note?.trim() || undefined,
      });
      notifySuccess('Assignment updated.');
      onClose();
    } catch (error) {
      notifyError(getApiErrorMessage(error, 'Failed to assign work order.'));
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Assign ${wo.workOrderNumber}`}
      description="Select a technician and/or maintenance team."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="assign-user"
            className="block text-sm font-medium text-slate-800"
          >
            Assignee
          </label>
          <Select id="assign-user" {...register('assigneeUuid')}>
            <option value="">Unassigned</option>
            {activeUsers.map((u) => (
              <option key={u.uuid} value={u.uuid}>
                {u.name} ({u.role})
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="assign-team"
            className="block text-sm font-medium text-slate-800"
          >
            Team
          </label>
          <Select id="assign-team" {...register('teamUuid')}>
            <option value="">No team</option>
            {activeTeams.map((t) => (
              <option key={t.uuid} value={t.uuid}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="assign-note"
            className="block text-sm font-medium text-slate-800"
          >
            Handoff Note (Optional)
          </label>
          <Textarea
            id="assign-note"
            placeholder="Instructions for assigned technician..."
            {...register('note')}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={assignMutation.isPending}>
            {assignMutation.isPending ? 'Saving...' : 'Save Assignment'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

function TransitionWorkOrderModal({
  wo,
  targetStatus,
  onClose,
}: {
  wo: WorkOrderSummary;
  targetStatus: WorkOrderStatus | null;
  onClose: () => void;
}) {
  const { notifySuccess, notifyError } = useToast();
  const transitionMutation = useTransitionWorkOrderMutation(wo.uuid);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransitionFormValues>({
    resolver: zodResolver(transitionSchema),
    defaultValues: {
      status: targetStatus ?? WorkOrderStatus.IN_PROGRESS,
      resolutionSummary: wo.resolutionSummary ?? '',
      reason: '',
    },
  });

  useEffect(() => {
    if (targetStatus) {
      reset({
        status: targetStatus,
        resolutionSummary: wo.resolutionSummary ?? '',
        reason: '',
      });
    }
  }, [targetStatus, wo.resolutionSummary, reset]);

  const onSubmit = async (values: TransitionFormValues) => {
    try {
      await transitionMutation.mutateAsync({
        status: values.status,
        resolutionSummary: values.resolutionSummary?.trim() || undefined,
        reason: values.reason?.trim() || undefined,
      });
      notifySuccess(`Work order marked as ${STATUS_LABELS[values.status]}.`);
      onClose();
    } catch (error) {
      notifyError(getApiErrorMessage(error, 'Status transition failed.'));
    }
  };

  return (
    <ModalDialog
      open={Boolean(targetStatus)}
      onClose={onClose}
      title={
        targetStatus
          ? `Mark ${wo.workOrderNumber} as ${STATUS_LABELS[targetStatus]}`
          : 'Update Status'
      }
      description="Confirm status transition and provide required details."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <input type="hidden" {...register('status')} />

        {targetStatus === WorkOrderStatus.RESOLVED ? (
          <div className="space-y-1.5">
            <label
              htmlFor="transition-resolution"
              className="block text-sm font-medium text-slate-800"
            >
              Resolution Summary (Required)
            </label>
            <Textarea
              id="transition-resolution"
              placeholder="Summarize root cause, parts replaced, and verification test..."
              {...register('resolutionSummary')}
            />
            {errors.resolutionSummary ? (
              <p className="text-xs text-red-700">
                {errors.resolutionSummary.message}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="transition-reason"
              className="block text-sm font-medium text-slate-800"
            >
              {targetStatus === WorkOrderStatus.CANCELLED
                ? 'Cancellation Reason (Required)'
                : 'Transition Note (Optional)'}
            </label>
            <Textarea
              id="transition-reason"
              placeholder="Provide context for this status change..."
              {...register('reason')}
            />
            {errors.reason ? (
              <p className="text-xs text-red-700">{errors.reason.message}</p>
            ) : null}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={
              targetStatus === WorkOrderStatus.CANCELLED ? 'danger' : 'primary'
            }
            disabled={transitionMutation.isPending}
          >
            {transitionMutation.isPending ? 'Updating...' : 'Confirm Transition'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

function EditWorkOrderModal({
  wo,
  open,
  onClose,
}: {
  wo: WorkOrderSummary;
  open: boolean;
  onClose: () => void;
}) {
  const { notifySuccess, notifyError } = useToast();
  const categoriesQuery = useCategoriesListQuery();
  const assetsQuery = useAssetsListQuery();
  const updateMutation = useUpdateWorkOrderMutation(wo.uuid);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      subject: wo.subject,
      description: wo.description,
      categoryUuid: wo.category.uuid,
      priority: wo.priority,
      assetUuid: wo.asset?.uuid ?? '',
      dueDate: toLocalDatetimeInput(wo.dueDate),
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        subject: wo.subject,
        description: wo.description,
        categoryUuid: wo.category.uuid,
        priority: wo.priority,
        assetUuid: wo.asset?.uuid ?? '',
        dueDate: toLocalDatetimeInput(wo.dueDate),
      });
    }
  }, [open, wo, reset]);

  const onSubmit = async (values: EditFormValues) => {
    try {
      await updateMutation.mutateAsync({
        subject: values.subject,
        description: values.description,
        categoryUuid: values.categoryUuid,
        priority: values.priority,
        assetUuid: values.assetUuid || null,
        dueDate: values.dueDate
          ? new Date(values.dueDate).toISOString()
          : null,
      });
      notifySuccess('Work order updated.');
      onClose();
    } catch (error) {
      notifyError(getApiErrorMessage(error, 'Failed to update work order.'));
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Edit ${wo.workOrderNumber}`}
      description="Modify ticket details while permitted by workflow status."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="edit-subject"
            className="block text-sm font-medium text-slate-800"
          >
            Subject
          </label>
          <Input id="edit-subject" {...register('subject')} />
          {errors.subject ? (
            <p className="text-xs text-red-700">{errors.subject.message}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-category"
              className="block text-sm font-medium text-slate-800"
            >
              Category
            </label>
            <Select id="edit-category" {...register('categoryUuid')}>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.uuid} value={cat.uuid}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-priority"
              className="block text-sm font-medium text-slate-800"
            >
              Priority
            </label>
            <Select id="edit-priority" {...register('priority')}>
              {Object.values(WorkOrderPriority).map((pr) => (
                <option key={pr} value={pr}>
                  {PRIORITY_LABELS[pr]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-asset"
              className="block text-sm font-medium text-slate-800"
            >
              Asset
            </label>
            <Select id="edit-asset" {...register('assetUuid')}>
              <option value="">None</option>
              {(assetsQuery.data ?? []).map((a) => (
                <option key={a.uuid} value={a.uuid}>
                  {a.assetCode} · {a.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-due"
              className="block text-sm font-medium text-slate-800"
            >
              Due Date
            </label>
            <Input
              id="edit-due"
              type="datetime-local"
              {...register('dueDate')}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="edit-description"
            className="block text-sm font-medium text-slate-800"
          >
            Description
          </label>
          <Textarea id="edit-description" {...register('description')} />
          {errors.description ? (
            <p className="text-xs text-red-700">{errors.description.message}</p>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

export default function WorkOrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <WorkOrderDetailContent />
    </Suspense>
  );
}
