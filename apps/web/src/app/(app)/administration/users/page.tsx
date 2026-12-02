'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, Plus } from 'lucide-react';
import { UserRole, type UserSummary } from '@ssm/shared-types';
import { useCurrentUser } from '@/features/auth/use-auth';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import { ROLE_LABELS, formatDateTime } from '@/lib/format';
import { canReadUsers, canWriteUsers } from '@/lib/permissions';
import { ModalDialog } from '@/components/ui/modal-dialog';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ForbiddenState,
  Input,
  Select,
  Skeleton,
} from '@/components/ui/primitives';
import { RoleBadge } from '@/components/ui/status-badges';
import { useToast } from '@/components/providers';
import {
  useTeamsListQuery,
  useUsersListQuery,
} from '@/features/work-orders/api';

const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.nativeEnum(UserRole),
  teamUuid: z.string().optional(),
  isActive: z.boolean(),
});

const editUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  password: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 8,
      'Password must be at least 8 characters if provided',
    ),
  role: z.nativeEnum(UserRole),
  teamUuid: z.string().optional(),
  isActive: z.boolean(),
});

type UserFormValues = z.infer<typeof editUserSchema>;

export default function UsersAdministrationPage() {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const { notifySuccess, notifyError } = useToast();

  const [modalUser, setModalUser] = useState<UserSummary | null | 'create'>(
    null,
  );

  const allowRead = canReadUsers(currentUser?.role);
  const allowWrite = canWriteUsers(currentUser?.role);

  const usersQuery = useUsersListQuery(allowRead);
  const teamsQuery = useTeamsListQuery(allowRead);

  const saveMutation = useMutation({
    mutationFn: async (values: UserFormValues) => {
      if (modalUser && modalUser !== 'create') {
        const payload: Record<string, unknown> = {
          name: values.name,
          email: values.email,
          role: values.role,
          teamUuid: values.teamUuid || null,
          isActive: values.isActive,
        };
        if (values.password) payload.password = values.password;
        const { data } = await apiClient.patch<UserSummary>(
          `/users/${modalUser.uuid}`,
          payload,
        );
        return data;
      }

      const { data } = await apiClient.post<UserSummary>('/users', {
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        teamUuid: values.teamUuid || undefined,
        isActive: values.isActive,
      });
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      notifySuccess(modalUser === 'create' ? 'User created.' : 'User updated.');
      setModalUser(null);
    },
    onError: (err) => {
      notifyError(getApiErrorMessage(err, 'Failed to save user.'));
    },
  });

  if (!allowRead) {
    return (
      <ForbiddenState message="Only Administrators and Service Managers can view the user directory." />
    );
  }

  const users = usersQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Users &amp; Roles
          </h1>
          <p className="text-sm text-slate-600">
            {allowWrite
              ? 'Manage user accounts, role permissions, and team assignments.'
              : 'Read-only directory of active staff and maintenance technicians.'}
          </p>
        </div>

        {allowWrite ? (
          <Button onClick={() => setModalUser('create')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add User</span>
          </Button>
        ) : null}
      </div>

      {usersQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : usersQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(usersQuery.error, 'Failed to load users.')}
          onRetry={() => void usersQuery.refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="No users found"
          description="No user records exist in the directory."
        />
      ) : (
        <Card className="overflow-hidden">
          <div
            role="region"
            aria-label="Users directory table"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr className="border-b border-slate-200">
                  <th scope="col" className="px-4 py-3">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Team
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Created
                  </th>
                  {allowWrite ? (
                    <th scope="col" className="px-4 py-3 text-right">
                      Action
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => (
                  <tr key={u.uuid} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {u.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {u.team ? u.team.name : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                            : 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {formatDateTime(u.createdAt)}
                    </td>
                    {allowWrite ? (
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setModalUser(u)}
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

      <UserFormModal
        user={modalUser}
        teams={teamsQuery.data ?? []}
        isSubmitting={saveMutation.isPending}
        onClose={() => setModalUser(null)}
        onSubmit={(values) => saveMutation.mutate(values)}
      />
    </div>
  );
}

function UserFormModal({
  user,
  teams,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  user: UserSummary | null | 'create';
  teams: { uuid: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: UserFormValues) => void;
}) {
  const isEditing = Boolean(user && user !== 'create');
  const editingUser = user && user !== 'create' ? user : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(isEditing ? editUserSchema : createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: UserRole.TECHNICIAN,
      teamUuid: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (editingUser) {
      reset({
        name: editingUser.name,
        email: editingUser.email,
        password: '',
        role: editingUser.role,
        teamUuid: editingUser.team?.uuid ?? '',
        isActive: editingUser.isActive,
      });
    } else if (user === 'create') {
      reset({
        name: '',
        email: '',
        password: '',
        role: UserRole.TECHNICIAN,
        teamUuid: '',
        isActive: true,
      });
    }
  }, [user, editingUser, reset]);

  return (
    <ModalDialog
      open={Boolean(user)}
      onClose={onClose}
      title={isEditing ? `Edit ${editingUser?.name}` : 'Add New User'}
      description="Configure account credentials, role, and team assignment."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="user-name"
            className="block text-sm font-medium text-slate-800"
          >
            Full Name
          </label>
          <Input id="user-name" {...register('name')} />
          {errors.name ? (
            <p className="text-xs text-red-700">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-email"
            className="block text-sm font-medium text-slate-800"
          >
            Email
          </label>
          <Input id="user-email" type="email" {...register('email')} />
          {errors.email ? (
            <p className="text-xs text-red-700">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="user-password"
            className="block text-sm font-medium text-slate-800"
          >
            {isEditing ? 'New Password (leave blank to keep)' : 'Password'}
          </label>
          <Input id="user-password" type="password" {...register('password')} />
          {errors.password ? (
            <p className="text-xs text-red-700">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="user-role"
              className="block text-sm font-medium text-slate-800"
            >
              Role
            </label>
            <Select id="user-role" {...register('role')}>
              {Object.values(UserRole).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="user-team"
              className="block text-sm font-medium text-slate-800"
            >
              Team
            </label>
            <Select id="user-team" {...register('teamUuid')}>
              <option value="">No team</option>
              {teams.map((t) => (
                <option key={t.uuid} value={t.uuid}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            {...register('isActive')}
            className="h-4 w-4 rounded border-slate-300 accent-[#0F4C81]"
          />
          <span>Active account</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create User'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
