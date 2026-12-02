'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, Plus } from 'lucide-react';
import type { TeamSummary } from '@ssm/shared-types';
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
import { useTeamsListQuery } from '@/features/work-orders/api';

const teamSchema = z.object({
  name: z.string().trim().min(2, 'Team name is required').max(120),
  description: z.string().max(500).optional(),
  isActive: z.boolean(),
});

type TeamFormValues = z.infer<typeof teamSchema>;

export default function TeamsAdministrationPage() {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const { notifySuccess, notifyError } = useToast();
  const [modalTeam, setModalTeam] = useState<TeamSummary | null | 'create'>(
    null,
  );

  const allowWrite = canWriteTeamsOrCategories(currentUser?.role);
  const teamsQuery = useTeamsListQuery(true);

  const saveMutation = useMutation({
    mutationFn: async (values: TeamFormValues) => {
      const payload = {
        name: values.name,
        description: values.description?.trim() || undefined,
        isActive: values.isActive,
      };
      if (modalTeam && modalTeam !== 'create') {
        const { data } = await apiClient.patch<TeamSummary>(
          `/teams/${modalTeam.uuid}`,
          payload,
        );
        return data;
      }
      const { data } = await apiClient.post<TeamSummary>('/teams', payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teams'] });
      notifySuccess(modalTeam === 'create' ? 'Team created.' : 'Team updated.');
      setModalTeam(null);
    },
    onError: (err) => {
      notifyError(getApiErrorMessage(err, 'Failed to save team.'));
    },
  });

  const teams = teamsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Maintenance Teams
          </h1>
          <p className="text-sm text-slate-600">
            {allowWrite
              ? 'Create and manage operational maintenance teams.'
              : 'Read-only directory of PT Prima Teknik maintenance teams.'}
          </p>
        </div>

        {allowWrite ? (
          <Button onClick={() => setModalTeam('create')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Team</span>
          </Button>
        ) : null}
      </div>

      {teamsQuery.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : teamsQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(teamsQuery.error, 'Failed to load teams.')}
          onRetry={() => void teamsQuery.refetch()}
        />
      ) : teams.length === 0 ? (
        <EmptyState
          title="No teams found"
          description="Create a maintenance team to organize technicians."
        />
      ) : (
        <Card className="overflow-hidden">
          <div
            role="region"
            aria-label="Teams table"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr className="border-b border-slate-200">
                  <th scope="col" className="px-4 py-3">
                    Team Name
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
                {teams.map((team) => (
                  <tr key={team.uuid} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {team.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {team.description ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          team.isActive
                            ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                            : 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {team.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {formatDateTime(team.updatedAt)}
                    </td>
                    {allowWrite ? (
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setModalTeam(team)}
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

      <TeamFormModal
        team={modalTeam}
        isSubmitting={saveMutation.isPending}
        onClose={() => setModalTeam(null)}
        onSubmit={(values) => saveMutation.mutate(values)}
      />
    </div>
  );
}

function TeamFormModal({
  team,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  team: TeamSummary | null | 'create';
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: TeamFormValues) => void;
}) {
  const isEditing = Boolean(team && team !== 'create');
  const editingTeam = team && team !== 'create' ? team : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: '', description: '', isActive: true },
  });

  useEffect(() => {
    if (editingTeam) {
      reset({
        name: editingTeam.name,
        description: editingTeam.description ?? '',
        isActive: editingTeam.isActive,
      });
    } else if (team === 'create') {
      reset({ name: '', description: '', isActive: true });
    }
  }, [team, editingTeam, reset]);

  return (
    <ModalDialog
      open={Boolean(team)}
      onClose={onClose}
      title={isEditing ? `Edit ${editingTeam?.name}` : 'Create Team'}
      description="Maintain team name, scope, and active status."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="team-name"
            className="block text-sm font-medium text-slate-800"
          >
            Team Name
          </label>
          <Input id="team-name" {...register('name')} />
          {errors.name ? (
            <p className="text-xs text-red-700">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="team-desc"
            className="block text-sm font-medium text-slate-800"
          >
            Description (Optional)
          </label>
          <Textarea id="team-desc" {...register('description')} />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            {...register('isActive')}
            className="h-4 w-4 rounded border-slate-300 accent-[#0F4C81]"
          />
          <span>Active team</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Team'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
