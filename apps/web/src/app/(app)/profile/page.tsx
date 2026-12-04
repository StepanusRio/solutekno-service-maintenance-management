'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, UserCircle2 } from 'lucide-react';
import {
  useChangePasswordMutation,
  useCurrentUser,
} from '@/features/auth/use-auth';
import { getApiErrorMessage } from '@/lib/api-client';
import {
  Button,
  Card,
  Input,
  Skeleton,
} from '@/components/ui/primitives';
import { RoleBadge } from '@/components/ui/status-badges';
import { useToast } from '@/components/providers';

export default function ProfilePage() {
  const { data: user, isLoading } = useCurrentUser();
  const changePasswordMutation = useChangePasswordMutation();
  const { notifyError, notifySuccess } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setFormError('All password fields are required.');
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setFormError('New password must be between 8 and 128 characters.');
      return;
    }

    if (newPassword === currentPassword) {
      setFormError('New password must be different from your current password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('New password and confirmation do not match.');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notifySuccess('Password updated successfully.');
    } catch (error) {
      const message = getApiErrorMessage(error, 'Failed to update password.');
      setFormError(message);
      notifyError(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Profile &amp; Security
        </h1>
        <p className="text-sm text-slate-600">
          View your account details and update your sign-in password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#0F4C81]">
              <UserCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Account Details
              </h2>
              <p className="text-xs text-slate-600">
                Signed-in identity and assigned role
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-6 w-28" />
            </div>
          ) : user ? (
            <dl className="divide-y divide-slate-200 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Full Name</dt>
                <dd className="font-medium text-slate-900">{user.name}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Email</dt>
                <dd className="font-mono text-xs text-slate-800">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Role</dt>
                <dd>
                  <RoleBadge role={user.role} />
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Status</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{user.isActive ? 'Active' : 'Inactive'}</span>
                </dd>
              </div>
            </dl>
          ) : null}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Change Password
                </h2>
                <p className="text-xs text-slate-600">
                  8–128 characters; rotates active refresh tokens across other sessions
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              {showPasswords ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Show</span>
                </>
              )}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {formError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="current-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Current Password
              </label>
              <Input
                id="current-password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                New Password
              </label>
              <Input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Confirm New Password
              </label>
              <Input
                id="confirm-password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                disabled={changePasswordMutation.isPending}
              >
                {changePasswordMutation.isPending
                  ? 'Updating...'
                  : 'Update Password'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
