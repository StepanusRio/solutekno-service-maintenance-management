'use client';

import Link from 'next/link';
import {
  Clock,
  FileQuestion,
  FolderKanban,
  Home,
  KeyRound,
  RefreshCw,
  ServerCrash,
  ShieldAlert,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { type SupportedErrorCode } from './error-codes';

export {
  SUPPORTED_ERROR_CODES,
  isSupportedErrorCode,
  type SupportedErrorCode,
} from './error-codes';

interface ErrorMetadata {
  code: SupportedErrorCode;
  label: string;
  title: string;
  description: string;
  toneClass: string;
  icon: LucideIcon;
  primaryAction: 'login' | 'dashboard' | 'retry';
}

const ERROR_METADATA: Record<SupportedErrorCode, ErrorMetadata> = {
  401: {
    code: 401,
    label: 'Unauthorized',
    title: 'Session Expired or Sign-In Required',
    description:
      'Your authentication session has expired or you are not signed in. Please sign in again to continue.',
    toneClass: 'bg-blue-50 text-[#0F4C81] border-blue-200',
    icon: KeyRound,
    primaryAction: 'login',
  },
  403: {
    code: 403,
    label: 'Forbidden',
    title: 'Access Denied',
    description:
      'You do not have permission to view this page or perform this action with your current role.',
    toneClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: ShieldAlert,
    primaryAction: 'dashboard',
  },
  404: {
    code: 404,
    label: 'Not Found',
    title: 'Page or Resource Not Found',
    description:
      'The page or maintenance record you requested could not be found or may have been moved.',
    toneClass: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: FileQuestion,
    primaryAction: 'dashboard',
  },
  429: {
    code: 429,
    label: 'Too Many Requests',
    title: 'Rate Limit Reached',
    description:
      'Too many requests were sent in a short period. Please wait a moment before trying again.',
    toneClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
    primaryAction: 'retry',
  },
  500: {
    code: 500,
    label: 'Internal Server Error',
    title: 'Something Went Wrong',
    description:
      'An unexpected error occurred while processing your request. Our team has been notified.',
    toneClass: 'bg-red-50 text-red-700 border-red-200',
    icon: ServerCrash,
    primaryAction: 'retry',
  },
  502: {
    code: 502,
    label: 'Bad Gateway',
    title: 'Service Temporarily Unavailable',
    description:
      'The upstream application server is temporarily unreachable or restarting. Please try again shortly.',
    toneClass: 'bg-red-50 text-red-700 border-red-200',
    icon: WifiOff,
    primaryAction: 'retry',
  },
};

export function StatusFallbackView({
  code,
  message,
  onRetry,
}: {
  code: SupportedErrorCode;
  message?: string;
  onRetry?: () => void;
}) {
  const meta = ERROR_METADATA[code];
  const Icon = meta.icon;

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center gap-2.5 text-slate-700">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F4C81] text-white shadow-xs">
          <FolderKanban className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-slate-900">SSM Operations</p>
          <p className="text-xs text-slate-500">PT Prima Teknik</p>
        </div>
      </div>

      <Card className="w-full max-w-lg border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border bg-slate-50">
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${meta.toneClass}`}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
        </div>

        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
          <span>HTTP {meta.code}</span>
          <span aria-hidden="true">·</span>
          <span>{meta.label}</span>
        </div>

        <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {meta.title}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          {message ?? meta.description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {meta.primaryAction === 'login' ? (
            <Link href="/login">
              <Button>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Button>
            </Link>
          ) : null}

          {meta.primaryAction === 'retry' ? (
            <Button onClick={handleRetry}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </Button>
          ) : null}

          <Link href="/dashboard">
            <Button
              variant={meta.primaryAction === 'dashboard' ? 'primary' : 'outline'}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
