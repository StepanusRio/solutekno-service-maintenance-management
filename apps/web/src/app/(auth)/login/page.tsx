'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  Building2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FolderKanban,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useCurrentUser, useLoginMutation } from '@/features/auth/use-auth';
import { getApiErrorMessage } from '@/lib/api-client';
import { Button, Card, Input } from '@/components/ui/primitives';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const PORTAL_CAPABILITIES = [
  {
    title: 'Work Order Lifecycle',
    description: 'Dispatch, track, and verify maintenance requests end to end.',
    icon: ClipboardCheck,
  },
  {
    title: 'Asset Condition Tracking',
    description: 'Monitor facility equipment health and maintenance history.',
    icon: Wrench,
  },
  {
    title: 'SLA & Overdue Alerts',
    description: 'Catch aging backlog items and overdue tickets early.',
    icon: Clock,
  },
  {
    title: 'Operational Analytics',
    description: 'Real-time trends, team workload, and resolution metrics.',
    icon: Activity,
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { data: user, isLoading: isAuthLoading } = useCurrentUser();
  const loginMutation = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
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

  const apiError = loginMutation.isError
    ? getApiErrorMessage(loginMutation.error, 'Invalid email or password.')
    : null;

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f8fafc] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
            <Building2 className="h-3.5 w-3.5 text-[#0F4C81]" aria-hidden="true" />
            <span>PT Prima Teknik · Operations Portal</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F4C81] text-white shadow-xs">
                <FolderKanban className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Service &amp; Maintenance Management
                </h1>
                <p className="text-sm text-slate-600">
                  Operational Work Order &amp; Asset Tracking Portal
                </p>
              </div>
            </div>
            <p className="max-w-lg text-sm leading-relaxed text-slate-600">
              Sign in to manage maintenance requests, dispatch technicians,
              inspect equipment condition, and monitor SLA performance across
              facility teams.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {PORTAL_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-[#0F4C81]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h2 className="text-xs font-semibold text-slate-900">
                      {item.title}
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <Card className="border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">Sign In</h2>
            <p className="text-sm text-slate-600">
              Enter your organization email and password to continue.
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
                placeholder="name@company.com"
                aria-invalid={errors.email ? 'true' : 'false'}
                {...register('email')}
              />
              {errors.email ? (
                <p className="text-xs text-red-700">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-800"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  {showPassword ? (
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
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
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

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Need account access or a password reset? Contact your system
            administrator.
          </p>
        </Card>
      </div>
    </div>
  );
}
