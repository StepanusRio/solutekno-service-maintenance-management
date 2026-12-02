'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, FolderKanban, KeyRound, ShieldCheck } from 'lucide-react';
import { useCurrentUser, useLoginMutation } from '@/features/auth/use-auth';
import { getApiErrorMessage } from '@/lib/api-client';
import { Button, Card, Input } from '@/components/ui/primitives';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'admin@primateknik.demo',
    roleNote: 'Full system & master data control',
  },
  {
    label: 'Service Manager (PIC)',
    email: 'pic@primateknik.demo',
    roleNote: 'Assigns work orders & manages assets',
  },
  {
    label: 'Technician',
    email: 'tech1@primateknik.demo',
    roleNote: 'Executes & resolves assigned work',
  },
  {
    label: 'Requester',
    email: 'requester@primateknik.demo',
    roleNote: 'Submits & tracks maintenance tickets',
  },
] as const;

const DEMO_PASSWORD = 'DemoPassword123!';

export default function LoginPage() {
  const router = useRouter();
  const { data: user, isLoading: isAuthLoading } = useCurrentUser();
  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (!isAuthLoading && user) {
      router.replace('/dashboard');
    }
  }, [isAuthLoading, user, router]);

  const onSubmit = async (values: LoginFormValues) => {
    await loginMutation.mutateAsync(values);
    router.replace('/dashboard');
  };

  const applyDemoAccount = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
  };

  const apiError = loginMutation.isError
    ? getApiErrorMessage(loginMutation.error, 'Invalid email or password.')
    : null;

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f8fafc] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-4xl gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
            <Building2 className="h-3.5 w-3.5 text-[#0F4C81]" aria-hidden="true" />
            <span>PT Prima Teknik · Fictional Portfolio Demo</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F4C81] text-white shadow-xs">
                <FolderKanban className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Service &amp; Maintenance Management
                </h1>
                <p className="text-sm text-slate-600">
                  Operational Work Order &amp; Asset Tracking Portal
                </p>
              </div>
            </div>
            <p className="max-w-lg text-sm leading-relaxed text-slate-600">
              Sign in to manage maintenance requests, dispatch technicians,
              inspect equipment condition, and monitor SLA overdue alerts.
            </p>
          </div>

          <Card className="border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-800 uppercase">
                <KeyRound className="h-3.5 w-3.5 text-[#0F4C81]" aria-hidden="true" />
                <span>Quick-Fill Demo Accounts</span>
              </div>
              <span className="font-mono text-xs text-slate-600">
                Password: {DEMO_PASSWORD}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => applyDemoAccount(account.email)}
                  className="flex flex-col items-start rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-[#0F4C81] hover:bg-blue-50/40 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-900">
                    {account.label}
                  </span>
                  <span className="text-xs text-slate-600">
                    {account.roleNote}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <Card className="border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">Sign In</h2>
            <p className="text-sm text-slate-600">
              Use your PT Prima Teknik credentials or select a demo role.
            </p>
          </div>

          {apiError ? (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              {apiError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-800"
              >
                Email Address
              </label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="name@primateknik.demo"
                aria-invalid={errors.email ? 'true' : 'false'}
                {...register('email')}
              />
              {errors.email ? (
                <p className="text-xs text-red-700">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-800"
              >
                Password
              </label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                aria-invalid={errors.password ? 'true' : 'false'}
                {...register('password')}
              />
              {errors.password ? (
                <p className="text-xs text-red-700">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loginMutation.isPending}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {loginMutation.isPending ? 'Signing in...' : 'Sign In to Portal'}
              </span>
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
